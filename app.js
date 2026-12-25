import {example,parse,audit,money,cents,summary} from './audit.js'
const $=id=>document.getElementById(id)
function el(tag,text='',className=''){let n=document.createElement(tag);n.textContent=text;n.className=className;return n}
function button(label,callback,cls=''){const b=el('button',label,cls);b.onclick=callback;return b}
import {lock,unlock} from './vault.js'
let page=0,sealing=false,revision=0,sealed=null
const pageSize=20
function filters(){page=0;$('search').value='';$('scope').value='all'}
function allowReplace(){return !sealed&&!checked.size||window.confirm('Replace this session? Unsaved tickets and checks will be lost.')}
function invalidate(){
 sealed=null;revision++;sealing=false
 $('backupStatus').textContent='Closing this tab clears the roster. Save a private file to keep tickets and review progress.'
}
let rows=[],live=false,masked=false,checked=new Set()
function close(){ if($('review').open)$('review').close();$('inspect').replaceChildren();$('who').textContent='' }
$('review').oncancel=()=>close()
const svg='http://www.w3.org/2000/svg'
function draw(id,tag,attributes){
 const n=document.createElementNS(svg,tag)
 for(const [name,v] of Object.entries(attributes))n.setAttribute(name,v)
 $(id).append(n)
}
// Engraved curves on the local ticket. These carry no roster data.
for(let i=0;i<40;i++){
 const y=24+i*2.75
 draw('waves','path',{d:'M-18 '+y+' C80 '+(y+120-i*5.7)+' 117 '+(y-118+i*6)+' 180 78 S275 '+(y+119-i*6)+' 384 '+y,opacity:'.68'})
 draw('flower','ellipse',{rx:67,ry:31,transform:'rotate('+i*4.5+')',opacity:'.81'})
}
const mini=document.querySelector('.print svg').cloneNode(true)
mini.setAttribute('viewBox','93 0 174 156')
for(const part of mini.querySelectorAll('[id]'))part.id='mini'+part.id
for(const part of mini.querySelectorAll('[stroke="url(#w)"]'))part.setAttribute('stroke','url(#miniw)')
document.querySelector('.sealArt').append(mini)
function pretty(amount){return amount.replace(/\B(?=(\d{3})+(?!\d))/g,',')}
function mark(alias,i){
 const node=el('i',alias.charAt(0).toUpperCase(),'avatar a'+i%6)
 node.setAttribute('aria-hidden','true')
 return node
}
function reset(batch,mode,budget){
 invalidate();filters();rows=structuredClone(batch);live=mode;masked=false;checked.clear();$('cap').value=budget;render()
}
function demo(){
 reset(example.map((r,i)=>i===3?{...r,address:example[0].address}:i===4?{...r,address:'0x0123456789012345678901234567890123456789'}:r),false,'3000')
}
function render(keep=false){
 if(!keep)close()
 const budget=$('cap').value, a=audit(rows,budget,live)
 $('intro').textContent=!live?'Sample round · Check six awards before sharing the budget.':'Private round · Check every destination before opening AnomaPay.'
 $('title').textContent='Private roster'
 $('title').append(el('small',rows.length))
 $('cols').hidden=masked||!rows.length
 $('hide').textContent=masked?'Reveal roster':'Mask roster'
 $('tools').hidden=masked||!rows.length
 $('backup').disabled=!a.ok||masked||sealing
 $('link').hidden=!sealed
 const result=$('status'),desc=el('div')
 result.className=a.ok?'':'bad'
 desc.append(el('strong',a.ok?(checked.size===rows.length?'All addresses checked':'Ready for individual review'):a.blocked?a.blocked+' rows need attention':'Review required'))
 desc.append(el('span',a.flags.join(' ')||(a.ok?checked.size+' of '+rows.length+' addresses cross-checked · No payments sent':live?'Resolve every flag before handoff.':'One reused destination and one public wallet.')))
 result.replaceChildren(el('i',a.ok?'✓':'!','state'),desc)
 if(live&&a.blocked&&!masked&&$('scope').value!=='issues')result.append(button('Find issues',()=>{$('scope').value='issues';$('search').value='';page=0;render()}))
 if(!masked&&!live&&a.blocked)result.append(button('Fix sample data →',()=>{filters();rows=structuredClone(example);render()}))
 else if(a.ok&&!masked&&checked.size<rows.length){
   result.append(button('Review next →',()=>inspect(rows.findIndex((_,i)=>!checked.has(i)))))
   if(!sealed&&rows.length>=5&&!sealing){
    const create=button('Create tickets',()=>{$('seal').click();create.disabled=true},'shortcut')
    result.append(create)
   }
 }
 $('list').replaceChildren()
 const scope=$('scope').value,q=$('search').value.toLowerCase().trim()
 const visible=rows.map((_,i)=>i).filter(i=>rows[i].ref.toLowerCase().includes(q)&&
  (scope==='all'||scope==='issues'&&a.issues[i].length||scope==='todo'&&!checked.has(i)||scope==='done'&&checked.has(i)))
 page=Math.max(0,Math.min(page,Math.ceil(visible.length/pageSize)-1))
 const offset=page*pageSize
 $('pager').hidden=masked||visible.length<=pageSize
 $('prev').disabled=page===0
 $('next').disabled=offset+pageSize>=visible.length
 $('range').textContent=(offset+1)+'–'+Math.min(visible.length,offset+pageSize)+' of '+visible.length
 if(!masked&&rows.length&&!visible.length)$('list').append(el('p','No matching awards. Change the search or filter.'))
 if(!masked)visible.slice(offset,offset+pageSize).forEach(i=>{
   const r=rows[i]
   const line=el('div','','row'),bad=a.issues[i].length>0
   const alias=el('b',r.ref);alias.prepend(mark(r.ref,i))
   line.append(alias,el('span',r.address.slice(0,6)+'…'+r.address.slice(-5),'addr'),el('span',cents(r.amount)?pretty(money(cents(r.amount))):'—','amt'),
   el('span',bad?a.issues[i].join(' · '):checked.has(i)?'Matched':'Format OK',bad?'chip bad':'chip'))
   const b=button(bad?'Inspect':'Review',()=>inspect(i));b.setAttribute('aria-label',b.textContent+' '+r.ref);line.append(b);$('list').append(line)
 })
 $('hint').textContent=masked?'Roster hidden on screen. Clear the session to discard it.':'USDC amounts exclude fees. An address checksum cannot establish who controls the account.'
 const doc=summary(rows,budget,live), receipt=$('receipt')
 $('stage').textContent=sealed?'Sealed':doc?'Ready':'On hold'
 $('paper').classList.toggle('unlocked',!!doc)
 $('stamp').setAttribute('d',doc?'M-14 0l9 10L15 -10':'M-13 -3h26v20h-26zM-8 -3v-6a8 8 0 0 1 16 0v6M0 5v5')
 $('quick').hidden=!rows.length
 $('ministamp').setAttribute('d',$('stamp').getAttribute('d'))
 $('pocket').textContent=doc?pretty(doc.planned)+' USDC':'Withheld'
 $('pStep').textContent=sealed?'View sealed summary':doc?'Make private tickets':'View unlock conditions'
 const sum=el('div',doc?pretty(doc.planned):'Withheld','sum')
 if(doc)sum.append(el('small',' USDC'))
 receipt.replaceChildren(sum,el('div','','rule'))
 if(!doc)receipt.append(el('div','BNB Smart Chain   /   AnomaPay','rail'))
 if(doc)for(const [key,v] of [['Awards',doc.awards],['Network',doc.network],['Route',doc.route],['Type',doc.document]]){
  const p=el('div','','pair');p.append(el('span',key),el('b',v));receipt.append(p)
 }
 $('why').textContent=doc?doc.status+' No aliases or addresses in the file.':!a.ok?'Resolve all flags to unlock the summary. Recipient details stay private.':'At least five awards are required for this summary.'
 $('seal').disabled=!doc||!!sealed||sealing||masked
 $('seal').textContent=sealed?'Tickets ready':'Create private tickets'
 $('root').textContent=sealed?'Roster root · '+sealed.root:''
 if(sealed&&doc)doc.rosterRoot=sealed.root
 $('save').disabled=!doc
 $('save').onclick=doc?()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));const link=el('a');link.href=url;link.download='quietroll-summary.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}:null
}
function inspect(i,edit=false){
 close(); const row=rows[i],a=audit(rows,$('cap').value,live),box=$('inspect')
 $('review').showModal();$('who').textContent=row.ref+' · '+(cents(row.amount)?money(cents(row.amount)):'Check amount')+' USDC'
 if(!a.ok||edit){
  box.append(el('p',a.issues[i].join('. ')||(edit?'Edits discard the current tickets and checks.':'Batch on hold. Correct other rows or the budget first.')))
  if(live){
   const ref=el('input'),amount=el('input'),address=el('input'),msg=el('p');ref.maxLength=24;amount.maxLength=12;address.maxLength=190
   for(const [n,v,name] of [[ref,row.ref,'Alias'],[amount,row.amount,'Amount'],[address,row.address,'Pay Address']]){n.value=v;n.setAttribute('aria-label',name);n.autocomplete='off';n.spellcheck=false;box.append(el('label',name),n)}
   box.append(msg,button('Apply correction',()=>{
    if(!/^[-_A-Za-z0-9]{1,24}$/.test(ref.value.trim())){msg.textContent='Use a 1–24 character alias with letters, digits, hyphens or underscores.';return}
    if(!allowReplace())return
    invalidate();rows[i]={ref:ref.value.trim(),amount:amount.value.trim(),address:address.value.trim()};checked.clear();render()}))
  }else box.append(el('p','Ask for a unique AnomaPay Pay Address instead of a public 0x address. Use Fix sample data to try the corrected roster.'))
 }else{
  const compare=el('textarea'),feedback=el('p'),group=el('div','','actions'),next=el('div')
  compare.placeholder='Paste the independently confirmed Pay Address'; compare.setAttribute('aria-label','Second source');compare.spellcheck=false;compare.autocomplete='off';compare.maxLength=220
  feedback.setAttribute('role','status')
  const compareNow=()=>{
   const equal=compare.value.trim()===row.address
   if(!equal&&checked.delete(i))render(true)
   feedback.className=equal?'pass':'fail'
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
  compare.oninput=()=>{next.replaceChildren();feedback.textContent='';if(checked.delete(i))render(true)}
  if(!live)for(const [label,addr] of [['Try wrong contact',example[(i+1)%example.length].address],['Try correct contact',row.address]])group.append(button(label,()=>{compare.value=addr;compareNow()}))
  else group.append(button('Compare full address',compareNow),button('Edit award',()=>inspect(i,true)))
  box.append(el('p','Ask the recipient to confirm their Pay Address through a trusted second channel.'),compare,group,feedback,next)
 }
 $('review').scrollTop=0
}
$('search').oninput=$('scope').onchange=()=>{page=0;render()}
$('prev').onclick=()=>{page--;render()}
$('next').onclick=()=>{page++;render()}
$('reset').onclick=()=>{if(allowReplace())demo()};$('clear').onclick=()=>{if(!allowReplace())return;clearFile();reset([],true,'')}
$('hide').onclick=()=>{masked=!masked;filters();render()};$('close').onclick=close
$('cap').oninput=()=>{invalidate();checked.clear();render()}
const dialog=$('import')
function clearFile(){$('csv').value='';$('file').value='';$('error').textContent=''}
$('load').onclick=()=>dialog.showModal()
$('cancel').onclick=()=>dialog.close();dialog.onclose=clearFile
$('go').onclick=()=>{try{const batch=parse($('csv').value);if(!allowReplace())return;dialog.close();reset(batch,true,'')}catch(err){$('error').textContent=err.message}}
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
 const version=revision;sealing=true;$('backup').disabled=$('seal').disabled=true
 try{const batch=await seal(rows,$('cap').value,live)
 if(version===revision){sealing=false;sealed=batch;render();$('why').textContent='Publish this root with the summary. Review a row to issue its private ticket. Edits discard tickets. Inclusion does not prove the total or payment.'}}
 catch{if(version===revision){sealing=false;render();$('why').textContent='Ticket creation requires a secure browser context.';$('seal').disabled=false}}
}
const vd=$('verifyDialog')
function openVerifier(root='',address='',ticket=''){
 $('expected').value=root;$('destination').value=address;$('ticket').value=ticket;$('ticketResult').textContent='';vd.showModal()
}
let attempts=0
$('verifyBtn').onclick=()=>openVerifier()
$('exitVerify').onclick=()=>vd.close()
vd.onclose=()=>{attempts++;for(let id of ['expected','destination','ticket','ticketFile'])$(id).value='';$('ticketResult').textContent=''}
vd.oninput=()=>{attempts++;$('ticketResult').textContent=''}
$('testTicket').onclick=async()=>{
 const id=++attempts
 let result='No match. Check the ticket, Pay Address and published root.'
 try{const ticket=JSON.parse($('ticket').value)
 if(await verify(ticket,$('destination').value.trim(),$('expected').value.trim()))result='Included · '+ticket.amount+' USDC · Allocation only. No payment verified.'}catch{}
 if(attempts===id){$('ticketResult').className=result.startsWith('Included')?'pass':'fail';$('ticketResult').textContent=result}
}
$('ticketFile').onchange=async()=>{
 const file=$('ticketFile').files[0],stamp=++attempts
 $('ticket').value='';$('ticketResult').textContent=''
 if(!file)return
 try{
  if(file.size>2400)throw Error()
  const text=await file.text()
  if(stamp===attempts&&vd.open)$('ticket').value=text
 }catch{if(stamp===attempts)$('ticketResult').textContent='Use a private ticket under 2.4 KB.'}
}
$('link').onclick=async()=>{
 if(!sealed)return
 const url='https://tang-vu.github.io/quietroll/#verify='+sealed.root
 try{await navigator.clipboard.writeText(url);$('why').textContent='Link copied. It contains the public root only. Share tickets privately.'}
 catch{$('why').textContent=url}
}
if(/^#verify=[a-f0-9]{64}$/.test(location.hash))openVerifier(location.hash.slice(8))

const vault=$('vault')
let restoring=false,vaultRun=0
function wipe(){
 vaultRun++
 for(const id of ['archive','secret','confirmSecret'])$(id).value=''
 $('vaultError').textContent=''
 $('vaultAction').disabled=false
}
function openVault(restore){
 close();wipe();restoring=restore
 $('archiveLabel').hidden=!restore
 $('confirmLabel').hidden=restore
 $('vaultTitle').textContent=$('vaultAction').textContent=restore?'Restore private file':'Save encrypted file'
 $('vaultHint').textContent=restore?'Restore replaces the current session after validation. Only open your own file. The roster will start masked.':'Includes every address, amount, ticket and review mark. Store this file privately. Never attach it to a public summary.'
 vault.showModal()
}
$('backup').onclick=()=>openVault(false)
$('resume').onclick=()=>openVault(true)
$('exitVault').onclick=()=>vault.close()
vault.onclose=wipe
$('vaultAction').onclick=async()=>{
 const id=++vaultRun,pass=$('secret').value,restore=restoring
 const error=$('vaultError'),file=$('archive').files[0]
 if(pass.trim().length<12){error.textContent='Use at least 12 characters.';return}
 if(!restore&&pass!==$('confirmSecret').value){error.textContent='Passphrases differ.';return}
 if(restore&&(!file||file.size>1600000)){error.textContent='Select a backup no larger than 1.6 MB.';return}
 if(restore&&!allowReplace())return
 $('vaultAction').disabled=true;error.textContent=restore?'Checking roster and tickets…':'Encrypting this snapshot…'
 try{
  if(restore){
   const state=await unlock(await file.text(),pass)
   if(id!==vaultRun||!vault.open)return
   invalidate();filters();rows=state.rows;live=state.live;sealed=state.sealed
   checked=new Set(state.checked);$('cap').value=state.budget;masked=true;render()
   $('backupStatus').textContent='Restored '+rows.length+' awards and '+checked.size+' checks. '+(sealed?'All tickets match the restored root.':'No tickets in file.')+' Reveal the roster to continue.'
  }else{
   const fileText=await lock({rows,live,sealed,checked:[...checked],budget:$('cap').value},pass)
   if(id!==vaultRun||!vault.open)return
   const url=URL.createObjectURL(new Blob([fileText],{type:'application/octet-stream'})),a=el('a')
   a.href=url;a.download='private-backup.quietroll';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),2000)
   $('backupStatus').textContent='Encrypted download requested. Check your file before closing. Save again after edits.'
  }
  wipe();vault.close()
 }catch{
  if(id!==vaultRun)return
  error.textContent=restore?'Could not restore. Check the file and passphrase. Your open session is unchanged.':'Unable to save. Check the roster and use a secure browser context.'
  $('vaultAction').disabled=false
 }
}
