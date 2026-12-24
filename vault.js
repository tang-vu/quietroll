// Portable, opt-in encrypted files. No browser storage. Never put a backup in the public summary.
import {audit,money,cents,example} from './audit.js'
import {verify} from './proof.js'
const enc=new TextEncoder()
const context='QuietRoll/backup/1'
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
function bytes(s,length){
 if(typeof s!=='string'||s.length!==length*2||!/^[a-f0-9]+$/.test(s))throw Error('Invalid file')
 return Uint8Array.from(s.match(/../g),v=>parseInt(v,16))
}
function ensure(ok){if(!ok)throw Error('Invalid workspace')}
async function derive(pass,salt){
 ensure(typeof pass==='string'&&pass.trim().length>=12&&pass.length<=256)
 const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,
   {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
const config=iv=>({name:'AES-GCM',iv,additionalData:enc.encode(context),tagLength:128})
function exact(obj,names){
 ensure(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).sort().join(' ' )===names&&Object.keys(obj).every(k=>!k.includes(' ')))
}
export async function validate(state){
 exact(state,'budget checked live rows sealed')
 const {rows,budget,checked,live,sealed}=state
 ensure(typeof live==='boolean'&&Array.isArray(rows)&&rows.length>=1&&rows.length<=500)
 for(const row of rows){
  exact(row,'address amount ref')
  ensure(typeof row.ref==='string'&&/^[-_A-Za-z0-9]{1,24}$/.test(row.ref))
 }
 ensure(audit(rows,budget,live).ok)
 if(!live)ensure(rows.length===example.length&&rows.every((r,i)=>Object.keys(r).every(k=>r[k]===example[i][k])))
 ensure(Array.isArray(checked)&&checked.length<=rows.length&&new Set(checked).size===checked.length&&
  checked.every(i=>Number.isInteger(i)&&i>=0&&i<rows.length))
 if(sealed!==null){
  exact(sealed,'root tickets')
  const {root,tickets}=sealed
  ensure(rows.length>=5&&Array.isArray(tickets)&&tickets.length===rows.length)
  const depth=Math.ceil(Math.log2(rows.length))
  const verified=await Promise.all(rows.map((row,i)=>{
    const t=tickets[i]
    exact(t,'amount path salt version')
    ensure(t.amount===money(cents(row.amount))&&Array.isArray(t.path)&&t.path.length===depth&&
      t.path.every((pair,j)=>pair[0]===(((i>>j)&1)?'L':'R')))
    return verify(t,row.address,root)
  }))
  ensure(verified.every(Boolean))
 }
 return state
}
export async function lock(state,pass){
 const snapshot=structuredClone(state)
 await validate(snapshot)
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const body=await crypto.subtle.encrypt(config(iv),await derive(pass,salt),enc.encode(JSON.stringify(snapshot)))
 return JSON.stringify({format:context,salt:hex(salt),iv:hex(iv),data:hex(new Uint8Array(body))})
}
export async function unlock(file,pass){
 ensure(typeof file==='string'&&file.length<=1600000)
 const obj=JSON.parse(file)
 exact(obj,'data format iv salt')
 ensure(obj.format===context&&typeof obj.data==='string'&&obj.data.length>32&&obj.data.length%2===0)
 const iv=bytes(obj.iv,12),salt=bytes(obj.salt,16),body=bytes(obj.data,obj.data.length/2)
 const plain=await crypto.subtle.decrypt(config(iv),await derive(pass,salt),body)
 return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain)))
}
