import {mountSubmissionProfile} from './submission-profile-review.mjs?v=2';
import {reviewTools} from './editorial-review-ui.mjs';
import {validMonth} from './monthly-policy.mjs';

const norm=s=>String(s||'').normalize('NFC').trim().toLowerCase().replace(/\s+/gu,' ');
export function candidates(entry,authors){
 const key=norm(entry.name);
 return authors.filter(a=>(entry.authorId&&a.id==='writer-'+entry.authorId)||
  (key&&a.name.split('/').some(alias=>norm(alias)===key)));
}
const nextMonth=month=>new Date(Date.UTC(+month.slice(0,4),+month.slice(5),1)).toISOString().slice(0,7);
let active;
export function closeReview(){active?.();}
export async function openReview({id,month,service,directory,refresh}){
 closeReview();
 const dialog=document.createElement('dialog');
 dialog.id='studio-review';
 dialog.setAttribute('aria-labelledby','desk-label');
 dialog.innerHTML=`
 <header><h2 id="desk-label">Submission review</h2><button type="button" autofocus>Close</button></header>
 <p role="status" aria-live="polite">Opening submission…</p>
 <section id="review-entry" hidden>
  <h2 id="review-title" dir="auto"></h2><p class="desk-author"></p>
  <div class="desk-grid">
   <div><h3>Poem</h3><div class="desk-verse" dir="auto"></div>
    <h3>Biography</h3><p class="desk-bio" dir="auto"></p><p class="desk-source"></p>
   </div>
   <div><h3>Author and images</h3><p class="desk-permission"></p>
    <div class="desk-match">Checking Studio authors…</div>
    <form class="desk-decision"><h3>Editorial decision</h3>
     <label>Decision<select name="decision">
      <option value="received">Received</option><option value="shortlisted">Shortlist</option>
      <option value="selected">Select for an issue</option><option value="next_issue">Keep for next issue</option>
      <option value="declined">Reject · review email first</option>
     </select></label>
     <label>Issue month<input type="month" name="month" min="2000-01" max="2099-12" placeholder="YYYY-MM"></label>
     <p>Selection records a decision. Use Add to this edition in the list to place the poem in a draft.</p>
     <button type="submit">Save decision</button>
    </form>
   </div>
  </div>
  <div id="submission-profile-review"></div>
  <details><summary>Recent decisions</summary><ul></ul></details>
 </section>`;
 const $=s=>dialog.querySelector(s);
 const form=$('.desk-decision'),select=form.elements.decision,date=form.elements.month;
 const note=text=>$('[role=status]').textContent=text;
 let entry,decision,tools,dispose,closed=false,changed=false,preview;
 function cleanup(){
  if(closed)return;
  closed=true;active=null;dispose?.();
  if(preview)URL.revokeObjectURL(preview);
  dialog.close();dialog.remove();
  if(changed)refresh();
 }
 active=cleanup;
 $('header button').onclick=cleanup;
 dialog.oncancel=e=>{e.preventDefault();cleanup();};
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 document.body.append(dialog);dialog.showModal();
 function sync(){
  const assign=['selected','next_issue'].includes(select.value);
  date.parentElement.hidden=!assign;date.disabled=!assign;
  date.value=assign?(decision.status===select.value&&decision.issueMonth|| (select.value==='selected'?month:nextMonth(month))):'';
  $('button[type=submit]').textContent=select.value==='declined'?'Review rejection email':'Save decision';
 }
 select.onchange=sync;
 async function reload(){
  if(closed)return;
  const [latest,history]=await Promise.all([service.review(id),service.history(id)]);
  if(closed)return;
  if(decision&&latest.revision!==decision.revision)changed=true;
  decision=latest;select.value=decision.status;sync();tools?.reset(entry);
  const list=$('ul');list.replaceChildren();
  for(const h of history){
   const li=document.createElement('li');
   li.textContent=[h.status,h.issueMonth,h.updatedBy,h.updatedAt?.toDate?.().toLocaleDateString('en-IN')].filter(Boolean).join(' · ');
   list.append(li);
  }
  if(!history.length)list.textContent='No previous decisions.';
 }
 async function match(){
  const box=$('.desk-match');
  try{
   const matches=candidates(entry,await directory());
   if(closed)return;
   box.textContent=matches.length?'Possible matches · confirm identity before linking':'No exact author match. Check other spellings in Authors.';
   for(const a of matches){
    const p=document.createElement('p');
    p.textContent=a.name+' · '+(a.id.startsWith('writer-')?'#'+a.id.slice(7):(a.revision?'Studio ':'Draft ')+a.id.slice(-6));
    box.append(p);
    if(!a.portrait&&!a.photo){p.append(' · No photo');continue;}
    p.append(' · Photo on file ');
    const view=document.createElement('button');view.type='button';view.textContent='View profile photo';
    view.onclick=async()=>{
     view.disabled=true;
     try{
      const blob=a.portrait?await service.portraitBlob(a.id,a.portrait):null;
      if(closed)return;
      if(preview)URL.revokeObjectURL(preview);
      box.querySelector('img')?.remove();
      const img=document.createElement('img');img.alt='Profile photograph for '+a.name;
      img.src=blob?(preview=URL.createObjectURL(blob)):a.photo;
      p.append(img);
     }catch{note('Profile photo could not load. Try again.');}finally{view.disabled=false;}
    };
    p.append(view);
   }
  }catch{if(!closed)box.textContent='Could not check profiles. Refresh Authors before requesting a photo.';}
 }
 try{
  entry=await service.entry(id);
  if(closed)return;
  await reload();if(closed)return;
  $('#review-title').textContent=entry.title;
  $('.desk-author').textContent=[entry.name,entry.email].join(' · ');
  $('.desk-verse').textContent=entry.poem;
  $('.desk-verse').lang=$('#review-title').lang=entry.language;
  $('.desk-bio').textContent=entry.bio||'No biography supplied.';
  $('.desk-source').textContent=[entry.kind,entry.credits,entry.previous,'Reference '+id].filter(Boolean).join(' · ');
  const permission=v=>v===true?'Yes':v===false?'No':'Unrecorded';
  $('.desk-permission').textContent=[entry.photo?.size?'Photo attached':'No submitted photo',
   'Photo publication · '+permission(entry.photoPublishPermission),
   'Illustrated portrait · '+permission(entry.portraitTreatmentPermission),
   entry.artwork?.size?'Artwork attached · publication '+permission(entry.artworkPermission):'No submitted artwork'].join('\n');
  dispose=mountSubmissionProfile($('#submission-profile-review'),entry,service,note);
  const profile=$('#submission-profile-review section');
  const fold=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent='Review and link author profile';profile.before(fold);fold.append(summary,profile);
  $('.desk-match').before($('#submission-profile-review > div'));
  tools=reviewTools({stream:'monthly',service:()=>service,current:()=>({entry,decision}),reopen:async()=>{changed=true;await reload();},note});
  tools.reset(entry);
  $('#review-entry').hidden=false;note('Open draft · '+month+(decision.issueMonth?'   /   Assigned · '+decision.issueMonth:''));match();
 }catch(e){if(!closed)note(e.message||'Could not load the submission. Close and try again.');return;}
 form.onsubmit=async e=>{
  e.preventDefault();
  if(select.value==='declined'){tools.rejection(entry);return;}
  if(!validMonth(date.value)){note('Enter an issue month as YYYY-MM.');return;}
  const submit=form.querySelector('button');submit.disabled=true;
  try{
   await service.saveReview(id,select.value,date.value,decision.revision);
   if(closed){refresh();return;}
   changed=true;await reload();note('Decision saved. No email was sent.');
  }catch(e){note(e.message||'Could not save. Reopen the submission.');}
  finally{submit.disabled=false;}
 };
}
