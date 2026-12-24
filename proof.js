// A private inclusion ticket binds a Pay Address and cents to one published
// roster root. It cannot prove the hidden sum, identity or settlement.
import {valid,cents,audit,money} from './audit.js'
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const digest=async fields=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(fields)))))
const leaf=(address,amount,salt)=>digest(['quietroll/1','BNB Smart Chain','USDC',address,amount,salt])
const parent=(l,r)=>digest(['quietroll/1/node',l,r])
const hash=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)
export async function seal(rows,cap,live){
 if(!audit(rows,cap,live).ok||rows.length<5)throw Error('Roster not ready')
 const tickets=rows.map(r=>({version:1,amount:money(cents(r.amount)),salt:hex(crypto.getRandomValues(new Uint8Array(32))),path:[]}))
 let level=await Promise.all(rows.map((r,i)=>leaf(r.address,tickets[i].amount,tickets[i].salt)))
 let step=1
 while(level.length>1){
  tickets.forEach((t,i)=>{let j=Math.floor(i/step);t.path.push([j%2?'L':'R',level[j^1]??level[j]])})
  const pairs=[]
  for(let j=0;j<level.length;j+=2)pairs.push(parent(level[j],level[j+1]??level[j]))
  level=await Promise.all(pairs);step*=2
 }
 return {root:level[0],tickets}
}
export async function verify(ticket,address,root){
 if(!hash(root)||!valid(address)||ticket?.version!==1||!cents(ticket.amount)||!hash(ticket.salt)||!Array.isArray(ticket.path)||ticket.path.length<3||ticket.path.length>9)return false
 let node=await leaf(address,ticket.amount,ticket.salt)
 for(const pair of ticket.path){
  if(!Array.isArray(pair)||pair.length!==2||!['L','R'].includes(pair[0])||!hash(pair[1]))return false
  node=pair[0]==='L'?await parent(pair[1],node):await parent(node,pair[1])
 }
 return node===root
}
