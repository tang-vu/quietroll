import {isValidPayAddress,decodePayAddress,encodePayAddress} from '@anomaorg/anoma-app-sdk'
import {demo} from './fixtures.js'
export const example=demo.map((address,i)=>({ref:['Kite','Dune','Fern','Iris','Wave','Lynx'][i],amount:['1200','750','400','300','200','150'][i],address}))
export const money=c=>String(c/100n)+'.'+String(c%100n).padStart(2,'0')
export function cents(s){
 if(typeof s!=='string'||! /^(0|[1-9]\d{0,8})(\.\d{1,2})?$/.test(s))return null
 const [a,b='']=s.split('.')
 return BigInt(a)*100n+BigInt(b.padEnd(2,'0'))||null
}
export function valid(a){
 return typeof a==='string' && a.length<=190 && isValidPayAddress(a) && encodePayAddress(decodePayAddress(a))===a
}
export function parse(s){
 if(s.length>150000)throw Error('File exceeds 150 KB.')
 const lines=s.trim().split(/\r?\n/)
 if(lines.shift()!=='ref,amount,address'||!lines.length||lines.length>500)throw Error('Use the exact header ref,amount,address and 1–500 data rows.')
 return lines.map((line,i)=>{
  const fields=line.split(',').map(x=>x.trim())
  if(fields.length!==3||!/^[-_A-Za-z0-9]{1,24}$/.test(fields[0]))throw Error('Check the three columns and short alias on line '+(i+2)+'.')
  return {ref:fields[0],amount:fields[1],address:fields[2]}
 })
}
export function audit(rows,budget,live=false){
 let total=0n,issues=rows.map(()=>[]),seen=new Map(),flags=[]
 const note=(i,text)=>{if(!issues[i].includes(text))issues[i].push(text)}
 function unique(key,i,reason){
  if(seen.has(key)){note(seen.get(key),reason);note(i,reason)}else seen.set(key,i)
 }
 rows.forEach(({ref,amount,address},i)=>{
  unique('ref:'+ref.toLowerCase(),i,'Alias repeated')
  const cost=cents(amount)
  if(!cost)note(i,'Check amount')
  else total+=cost
  if(!valid(address))note(i,/^0x/i.test(address)?'EVM address':'Invalid Pay Address')
  else {
   unique('address:'+address,i,'Duplicate address')
   if(live&&demo.includes(address))note(i,'Sample address')
  }
 })
 const cap=cents(budget)
 if(!cap)flags.push('Set an approved budget.')
 else if(total>cap)flags.push('Over budget by '+money(total-cap)+' USDC.')
 if(!rows.length||rows.length>500)flags.push('Load 1–500 rows.')
 const blocked=issues.filter(x=>x.length).length
 return {ok:!blocked&&!flags.length,issues,total,blocked,flags}
}
// Positive allowlist for public output. Never spread an input row.
export function summary(rows,budget,live){
 const check=audit(rows,budget,live)
 if(!check.ok||rows.length<5)return null
 return {document:live?'Proposed allocation':'Demo allocation',network:'BNB Smart Chain',asset:'USDC',route:'AnomaPay',awards:rows.length,planned:money(check.total),status:'Planning only. No settlement verified.'}
}
