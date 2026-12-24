import test from 'node:test'
import assert from 'node:assert/strict'
import {example,parse,audit,money,cents,summary,valid} from './audit.js'
import {isValidPayAddress,getPayAddressFromKeyring,createUserKeyring} from '@anomaorg/anoma-app-sdk'
const cap='3000', copy=()=>structuredClone(example)
test('six SDK addresses, exact budget',()=>{assert.equal(audit(example,cap).total,300000n);assert.ok(audit(example,cap).ok)})
test('ambiguous amounts rejected',()=>{for(let s of ['.01','01','-1','0','0.00','1e3','+7','1.009','1234567890','1,000'])assert.equal(cents(s),null)})
test('integer cents',()=>assert.equal(money(cents('0.10')+cents('0.20')),'0.30'))
test('one cent over budget',()=>assert.equal(summary(example,'2999.99',false),null))
test('no sample address in a real handoff',()=>assert.equal(audit(example,cap,true).blocked,6))
test('both sides of a repeated destination',()=>{let a=copy();a[2].address=a[1].address;assert.equal(audit(a,cap).blocked,2)})
test('case-insensitive aliases',()=>{let a=copy();a[1].ref='kite';assert.equal(audit(a,cap).blocked,2)})
test('mistyped Pay Address and EVM address',()=>{const a=copy();a[0].address=a[0].address.slice(0,-1)+'0';a[2].address='0x1234';assert.equal(audit(a,cap).blocked,2)})
test('redaction is an allowlist',()=>{const doc=summary(example,cap,false);assert.deepEqual(Object.keys(doc),['document','network','asset','route','awards','planned','status']);for(let r of example)for(let v of Object.values(r))assert.equal(Object.values(doc).includes(v),false)})
test('small groups suppressed',()=>assert.equal(summary(copy().slice(0,4),cap,false),null))
test('bounded import',()=>{for(let s of ['ref,amount,address\n=1,1,w','ref,amount,address\nA,2,m,x','a,b,c','ref,amount,address\n'+'a,1,a\n'.repeat(501)])assert.throws(()=>parse(s))})
test('windows CSV',()=>assert.deepEqual(parse('ref,amount,address\r\nKite,1200,'+example[0].address),[example[0]]))
test('generated address round trip and 500-row cap',()=>{let rows=Array.from({length:500},(_,i)=>({ref:'team'+i,amount:'0.01',address:getPayAddressFromKeyring(createUserKeyring())}));assert.ok(rows.every(r=>valid(r.address)&&isValidPayAddress(r.address)));assert.ok(audit(rows,'5',true).ok);assert.equal(summary(rows,'5',true).planned,'5.00')})
import {seal,verify} from './proof.js'
test('even and odd trees, every recipient, private ticket excludes identifiers',async()=>{
 for(let n of [5,6]){
 const rows=example.slice(0,n),{root,tickets}=await seal(rows,cap,false)
 for(let i=0;i<n;i++){
  assert.ok(await verify(tickets[i],rows[i].address,root))
  assert.ok(!JSON.stringify(tickets[i]).includes(rows[i].address))
  assert.ok(!await verify(tickets[i],rows[(i+1)%n].address,root))
 }
 }})
test('changed award, salt, root or sibling fails',async()=>{
 const {root,tickets:[t]}=await seal(example,cap,false),a=example[0].address
 assert.ok(!await verify({...t,amount:'100.00'},a,root))
 assert.ok(!await verify({...t,salt:'0'.repeat(64)},a,root))
 assert.ok(!await verify(t,a,(await seal(example,cap,false)).root))
 t.path[1][1]='a'.repeat(64)
 assert.ok(!await verify(t,a,root))
})
test('a blocked file cannot be sealed',async()=>assert.rejects(()=>seal(example,'1',false)))

import {lock,unlock,validate} from './vault.js'
const pass='test only passphrase 123'
const snapshot=async()=>({rows:copy(),budget:cap,checked:[0,2,4],live:false,sealed:await seal(example,cap,false)})
test('resume with identical proofs and progress, unique file each time',async()=>{
 const state=await snapshot(),first=await lock(state,pass),again=await lock(state,pass)
 assert.notEqual(first,again)
 for(const value of [state.sealed.root,pass,state.rows[0].ref,state.rows[1].address])assert.ok(!first.includes(value))
 assert.deepEqual(await unlock(first,pass),state)
})
test('reject wrong passphrase, modified file, unknown format and oversized input',async()=>{
 const file=await lock(await snapshot(),pass),obj=JSON.parse(file)
 await assert.rejects(()=>unlock(file,pass+'!'))
 obj.data=(obj.data[0]==='a'?'b':'a')+obj.data.slice(1)
 await assert.rejects(()=>unlock(JSON.stringify(obj),pass))
 for(const f of ['{}','a'.repeat(1600001),JSON.stringify({...obj,format:'other'})])await assert.rejects(()=>unlock(f,pass))
})
test('verify roster and proof bindings before replacing the workspace',async()=>{
 const base=await snapshot()
 for(const change of [s=>s.checked.push(0),s=>s.checked.push(-1),s=>s.rows[0].ref='bad input',
   s=>s.sealed.tickets.reverse(),s=>s.sealed.tickets[0].amount='123.00',s=>s.live=true,
   s=>s.sealed.tickets[1].salt='a'.repeat(64),s=>s.budget='1',s=>s.rows.push(s.rows[1])]){
  const s=structuredClone(base);change(s)
  await assert.rejects(()=>validate(s))
 }
 await assert.rejects(()=>lock(base,'1234'))
})
test('500 real SDK fixtures retain all 500 private tickets across file recovery',async()=>{
 const rows=Array.from({length:500},(_,i)=>({ref:'R'+i,amount:'0.01',address:getPayAddressFromKeyring(createUserKeyring())}))
 const sealed=await seal(rows,'5',true)
 const state={rows,budget:'5',live:true,sealed,checked:[0,499]}
 const file=await lock(state,pass)
 assert.ok(file.length<1600000)
 const resumed=await unlock(file,pass)
 assert.deepEqual(resumed,state)
 console.log('500 awards · encrypted bytes',file.length)
})
