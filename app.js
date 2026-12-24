import {example,parse,audit,money,cents,summary} from './audit.js'
const $=id=>document.getElementById(id)
function el(tag,text='',className=''){let n=document.createElement(tag);n.textContent=text;n.className=className;return n}
function button(label,callback,cls=''){const b=el('button',label,cls);b.onclick=callback;return b}
let sealed=null,revision=0
function invalidate(){sealed=null;revision++}
let rows=[],live=false,masked=false,checked=new Set()
function close(){ $('inspect').replaceChildren();$('who').textContent='';$('review').hidden=true }
function reset(batch,mode,budget){
 invalidate();rows=structuredClone(batch);live=mode;masked=false;checked.clear();$('cap').value=budget;render()
}
function demo(){
 reset(example.map((r,i)=>i===3?{...r,address:example[0].address}:i===4?{...r,address:'0x0123456789012345678901234567890123456789'}:r),false,'3000')
}
function render(){
 close()
 const budget=$('cap').value, a=audit(rows,budget,live)
 $('intro').textContent=!live?'Practice run · Catch two mistakes before sending six awards.':'Private workspace · Check your roster before opening AnomaPay.'
 $('title').textContent=(live?'Private':'Sample')+' roster · '+rows.length
 $('hide').textContent=masked?'Reveal roster':'Mask roster'
 const result=$('status'),desc=el('div')
 result.className=a.ok?'':'bad'
 desc.append(el('strong',a.ok?'Ready for individual review':a.blocked?a.blocked+' rows need attention':'Review required'))
 desc.append(el('span',a.flags.join(' ')||(a.ok?checked.size+' of '+rows.length+' addresses cross-checked · No payments sent':live?'Resolve every flag before handoff.':'One reused destination and one public wallet.')))
 result.replaceChildren(desc)
 if(!live&&a.blocked)result.append(button('Fix sample data →',()=>{rows=structuredClone(example);render()}))
 else if(a.ok&&!masked&&checked.size<rows.length)result.append(button('Review next →',()=>inspect(rows.findIndex((_,i)=>!checked.has(i)))))
 $('list').replaceChildren()
 if(!masked)rows.forEach((r,i)=>{
   const line=el('div','','row'),bad=a.issues[i].length>0
   line.append(el('b',r.ref),el('span',r.address.slice(0,6)+'…'+r.address.slice(-5),'addr'),el('span',cents(r.amount)?money(cents(r.amount)):'—','amt'),
   el('span',bad?a.issues[i].join(' · '):checked.has(i)?'Matched':'Format OK',bad?'chip bad':'chip'))
   const b=button(bad?'Inspect':'Review',()=>inspect(i));b.setAttribute('aria-label',b.textContent+' '+r.ref);line.append(b);$('list').append(line)
 })
 $('hint').textContent=masked?'Roster hidden on screen. Clear the session to discard it.':'USDC amounts exclude fees. An address checksum cannot establish who controls the account.'
 const doc=summary(rows,budget,live), receipt=$('receipt')
 receipt.replaceChildren(el('div',doc?doc.planned+' USDC':'Withheld','sum'),el('div','','rule'))
 if(doc)for(const [key,v] of [['Awards',doc.awards],['Network',doc.network],['Route',doc.route],['Type',doc.document]]){
  const p=el('div','','pair');p.append(el('span',key),el('b',v));receipt.append(p)
 }
 $('why').textContent=doc?doc.status+' No aliases or addresses in the file.':!a.ok?'Resolve roster and budget issues to unlock the summary.':'At least five awards are required for this summary.'
 $('seal').disabled=!doc||!!sealed
 $('seal').textContent=sealed?'Tickets ready':'Create private tickets'
 $('root').textContent=sealed?'Roster root · '+sealed.root:''
 if(sealed&&doc)doc.rosterRoot=sealed.root
 $('save').disabled=!doc
 $('save').onclick=doc?()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));const link=el('a');link.href=url;link.download='quietroll-summary.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}:null
}
function inspect(i){
 close(); const row=rows[i],a=audit(rows,$('cap').value,live),box=$('inspect')
 $('review').hidden=false;$('who').textContent=row.ref+' · '+(cents(row.amount)?money(cents(row.amount)):'Check amount')+' USDC'
 if(!a.ok){
  box.append(el('p',a.issues[i].join('. ')||'Batch on hold. Correct other rows or the budget first.'))
  if(live){
   const amount=el('input'),address=el('input')
   for(const [n,v,name] of [[amount,row.amount,'Amount'],[address,row.address,'Pay Address']]){n.value=v;n.setAttribute('aria-label',name);n.autocomplete='off';n.spellcheck=false;box.append(el('label',name),n)}
   box.append(button('Apply correction',()=>{invalidate();rows[i]={...row,amount:amount.value.trim(),address:address.value.trim()};checked.clear();render()}))
  }else box.append(el('p','Ask for a unique AnomaPay Pay Address instead of a public 0x address. Use Fix sample data to try the corrected roster.'))
 }else{
  const compare=el('textarea'),feedback=el('p'),group=el('div','','actions'),next=el('div')
  compare.placeholder='Paste the independently confirmed Pay Address'; compare.setAttribute('aria-label','Second source');compare.spellcheck=false;compare.autocomplete='off';compare.maxLength=220
  feedback.setAttribute('role','status')
  const compareNow=()=>{
   const equal=compare.value.trim()===row.address
   feedback.textContent=equal?'Full address matches. Check the person and amount separately.':'Mismatch. Handoff paused. Confirm with the recipient.'
   next.replaceChildren()
   if(!equal)return
   next.append(el('code',row.address))
   if(live){
    const open=el('a','Open AnomaPay ↗','link');open.href='https://anomapay.app/';open.rel='noreferrer noopener';open.target='_blank'
    next.append(el('p','Use a shielded transfer on BNB Smart Chain. Check the full destination, USDC amount and fees in the official app. Clipboard history can retain the address.'))
    const actions=el('div','','actions')
    actions.append(button('Copy Pay Address',async()=>{try{await navigator.clipboard.writeText(row.address);feedback.textContent='Copied. Clear clipboard history after use.'}catch{feedback.textContent='Clipboard unavailable. Select the address above.'}}),open);next.append(actions)
   }else next.append(el('p','Practice only. In a live roster, copy one verified address and open AnomaPay separately. Never send funds to these samples.'))
   if(sealed){
    const ticket=sealed.tickets[i]
    next.append(el('p','Share this ticket privately. It reveals the amount. Keep the summary with its matching root. Clearing or editing the roster discards tickets.'))
    next.append(button('Download private ticket',()=>downloadTicket(ticket)))
    if(!live)next.append(button('Test inclusion',()=>openVerifier(sealed.root,row.address,JSON.stringify(ticket))))
   }
   next.append(button('Mark address checked' ,()=>{checked.add(i);render();$('status').scrollIntoView({block:'center'})},'dark'))
  }
  compare.oninput=()=>{next.replaceChildren();feedback.textContent='';checked.delete(i)}
  if(!live)for(const [label,addr] of [['Try wrong contact',example[(i+1)%example.length].address],['Try correct contact',row.address]])group.append(button(label,()=>{compare.value=addr;compareNow()}))
  else group.append(button('Compare full address',compareNow))
  box.append(el('p','Ask the recipient to confirm their Pay Address through a trusted second channel.'),compare,group,feedback,next)
 }
 $('review').scrollIntoView({block:'center'})
}
$('reset').onclick=demo;$('clear').onclick=()=>{clearFile();reset([],true,'')}
$('hide').onclick=()=>{masked=!masked;render()};$('close').onclick=close
$('cap').oninput=()=>{invalidate();checked.clear();render()}
const dialog=$('import')
function clearFile(){$('csv').value='';$('file').value='';$('error').textContent=''}
$('load').onclick=()=>dialog.showModal()
$('cancel').onclick=()=>dialog.close();dialog.onclose=clearFile
$('go').onclick=()=>{try{const batch=parse($('csv').value);dialog.close();reset(batch,true,'')}catch(err){$('error').textContent=err.message}}
$('file').onchange=async()=>{const file=$('file').files[0];$('csv').value='';$('error').textContent='';if(!file)return
 if(file.size>150000){$('error').textContent='File exceeds 150 KB.';return}
 try{const raw=await file.text();if(dialog.open&&file===$('file').files[0])$('csv').value=raw}catch{$('error').textContent='Could not read file.'}}
demo()
import {seal,verify} from './proof.js'
function downloadTicket(ticket){
 const url=URL.createObjectURL(new Blob([JSON.stringify(ticket)],{type:'application/json'})),a=el('a')
 a.href=url;a.download='private-ticket.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
}
$('seal').onclick=async()=>{
 const version=revision;$('seal').disabled=true
 try{const batch=await seal(rows,$('cap').value,live)
 if(version===revision){sealed=batch;render();$('why').textContent='Publish this root with the summary. Review a row to issue its private ticket. Edits discard tickets. Inclusion does not prove the total or payment.'}}
 catch{if(version===revision){$('why').textContent='Ticket creation requires a secure browser context.';$('seal').disabled=false}}
}
const vd=$('verifyDialog')
function openVerifier(root='',address='',ticket=''){
 $('expected').value=root;$('destination').value=address;$('ticket').value=ticket;$('ticketResult').textContent='';vd.showModal()
}
let attempts=0
$('verifyBtn').onclick=()=>openVerifier()
$('exitVerify').onclick=()=>vd.close()
vd.onclose=()=>{attempts++;for(let id of ['expected','destination','ticket'])$(id).value='';$('ticketResult').textContent=''}
vd.oninput=()=>{attempts++;$('ticketResult').textContent=''}
$('testTicket').onclick=async()=>{
 const id=++attempts
 let result='No match. Check the ticket, Pay Address and published root.'
 try{const ticket=JSON.parse($('ticket').value)
 if(await verify(ticket,$('destination').value.trim(),$('expected').value.trim()))result='Included · '+ticket.amount+' USDC · Allocation only. No payment verified.'}catch{}
 if(attempts===id)$('ticketResult').textContent=result
}
