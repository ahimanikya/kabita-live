import {FIELDS,safeSocial,validate,readDraft,saveDraft,clearDraft,emptyV2,describeFile} from './monthly-policy.mjs?v=2';
const $=id=>document.getElementById(id),form=$('monthly-form'),note=$('monthly-status');
let config,service,active=false,attempt=null,snapshot=null,busy=false,done=false,storage,needsConsent=false,recovering=false,authors=[];
try{storage=sessionStorage;}catch{}
const val=k=>form.elements[k]?.value||'',checked=k=>!!document.querySelector(`#main [name="${k}"]`)?.checked;
const selected=k=>Array.from(document.querySelectorAll(`#main [name="${k}"]:checked`),x=>x.value);
const say=t=>{note.textContent=t;};
const data=()=>({...emptyV2(),...Object.fromEntries(FIELDS.map(k=>[k,val(k)])),credits:val('kind')==='translation'?val('credits'):'',notes:val('notes'),returningAuthor:checked('returningAuthor'),authorId:checked('returningAuthor')?val('authorId'):'',requestProfileUpdate:checked('returningAuthor')&&checked('requestProfileUpdate'),socialLinks:val('socialLinks').split(/\r?\n/).map(x=>x.trim()).filter(Boolean),aiUses:selected('aiUses'),aiExplanation:form.elements.aiExplanation.disabled?'':val('aiExplanation'),translationAi:val('kind')==='translation'?val('translationAi'):'not-applicable',translationAiExplanation:val('kind')==='translation'?val('translationAiExplanation'):'',translationPermission:checked('translationPermission'),translationLanguages:checked('translationPermission')?selected('translationLanguages'):[],photoPublishPermission:checked('photoPublishPermission'),portraitTreatmentPermission:checked('portraitTreatmentPermission'),artworkPermission:checked('artworkPermission'),artworkCredit:val('artworkCredit')});
function group(id,visible){const box=$(id);box.hidden=!visible;for(const el of box.querySelectorAll('input,select,textarea'))el.disabled=!visible;}
function conditional(){
 const translated=val('kind')==='translation';group('monthly-translation',translated);form.elements.credits.required=translated;form.elements.translationAi.required=translated;form.elements.translationAiExplanation.required=translated&&val('translationAi')==='assisted';
 const uses=selected('aiUses'),explain=uses.some(x=>['critique','rewriting','generation'].includes(x));group('monthly-ai-note-wrap',explain);form.elements.aiExplanation.required=explain;
 group('monthly-returning',checked('returningAuthor'));const existing=checked('returningAuthor')&&val('authorId')&&!checked('requestProfileUpdate');group('monthly-profile-fields',!existing);form.elements.bio.required=!existing;
 group('monthly-targets',checked('translationPermission'));for(const el of document.querySelectorAll('#monthly-targets [name="translationLanguages"]')){const same=el.value===val('language');el.disabled=same||!checked('translationPermission');el.closest('label').hidden=same;if(same)el.checked=false;}
 const author=authors.find(a=>String(a.id)===val('authorId')),preview=$('monthly-author-preview');preview.replaceChildren();if(author&&checked('returningAuthor')){const p=document.createElement('p');p.textContent=`Using the existing profile for ${author.name}.`;preview.append(p);if(/^poet-[\w-]+\.html$|^editor-(?:pradeep|paresh)\.html$/.test(author.url||'')){const a=document.createElement('a');a.href=author.url;a.textContent='View existing profile';a.target='_blank';a.rel='noopener noreferrer';preview.append(a);}if(/^assets\/[\w/.-]+\.(?:webp|png|jpe?g)$/i.test(author.portrait||'')&&!author.portrait.includes('..')){const img=document.createElement('img');img.src=author.portrait;img.alt=`Existing portrait of ${author.name}`;img.width=80;img.height=80;preview.append(img);}}
}
const steps=[$('monthly-fields'),$('monthly-ai-declaration'),$('entry-profile'),$('monthly-summary')];
const tabs=[...$('entry-steps').querySelectorAll('button')];
const rights=$('entry-rights'), errorBox=$('entry-errors'), search=$('profile-search');
const tips=[
 'We welcome Odia, Hindi and English poems. Editors choose the issue. Fonts and emphasis aren’t retained. Describe special formatting in Notes.',
 'For a translation, credit both the original poet and translator. Tell us separately about any help with the original and the translation.',
 'Returning poets can use their published profile. Our editors confirm the match and review any changes.',
 'Check your line breaks, credits and byline. You retain ownership. Keep the reference number after sending.'
];
const help={
 or:['କବିତାର ଶୀର୍ଷକ ଲେଖନ୍ତୁ, ଭାଷା ବାଛନ୍ତୁ ଓ କବିତାଟି ଏଠାରେ ଲେଖନ୍ତୁ କିମ୍ବା ପେଷ୍ଟ କରନ୍ତୁ। ପଙ୍କ୍ତି ଓ ସ୍ତବକ ଅପରିବର୍ତ୍ତିତ ରହିବ।','ଏହା ମୌଳିକ କବିତା ନା ଅନୁବାଦ, ବାଛନ୍ତୁ। ଅନୁବାଦ ହୋଇଥିଲେ ମୂଳ କବି ଓ ଅନୁବାଦକଙ୍କ ନାମ ଲେଖନ୍ତୁ। କାହାର ସହାୟତା ନେଇଥିଲେ ଜଣାନ୍ତୁ।','ନାମ ଓ ଇମେଲ୍ ଲେଖନ୍ତୁ। ଆଗରୁ ଏଠାରେ ଆପଣଙ୍କ କବିତା ପ୍ରକାଶିତ ହୋଇଥିଲେ ନାମ ଦେଇ ନିଜ ପରିଚୟ ଖୋଜନ୍ତୁ। ନଚେତ୍ ସଂକ୍ଷିପ୍ତ ପରିଚୟ ଦିଅନ୍ତୁ।','କବିତା ଓ ଅନ୍ୟ ସବୁ ତଥ୍ୟ ଯାଞ୍ଚ କରନ୍ତୁ। ସର୍ତ୍ତଗୁଡ଼ିକ ପଢ଼ି ସମ୍ମତ ହେଲେ ପଠାନ୍ତୁ। ଅନୁବାଦ ପାଇଁ ଅନୁମତି ଇଚ୍ଛାଧୀନ। ପ୍ରାପ୍ତି ସୂଚନାରେ ଥିବା ନମ୍ବର ରଖନ୍ତୁ।'],
 hi:['शीर्षक लिखें, भाषा चुनें और कविता लिखें या पेस्ट करें। पंक्तियों और छंदों के बीच की दूरी बनी रहेगी।','मौलिक कविता या अनुवाद चुनें। अनुवाद के लिए मूल कवि और अनुवादक के नाम लिखें। मिली सहायता का विवरण दें।','अपना नाम और ईमेल लिखें। पहले यहाँ छप चुके हैं तो नाम या उपनाम से अपनी प्रोफ़ाइल खोजें। अन्यथा संक्षिप्त परिचय दें।','कविता और विवरण जाँचें। शर्तें पढ़ें और सहमत हों तो कविता भेजें। अनुवाद की अनुमति वैकल्पिक है। प्राप्ति के बाद संदर्भ संख्या सँभालकर रखें।']
};
let step=0,furthest=0;
function guide(){
 const lang=$('guide-language').value, box=$('entry-guide');
 box.lang=lang;box.hidden=lang==='en';box.textContent=help[lang]?.[step]||'';
 $('entry-tip').textContent=tips[step];
}
$('guide-language').onchange=guide;
function clearErrors(){
 errorBox.hidden=true;errorBox.replaceChildren();
 document.querySelectorAll('.entry-error').forEach(el=>el.remove());
 document.querySelectorAll('#main [aria-invalid]').forEach(el=>{
  el.removeAttribute('aria-invalid');el.removeAttribute('aria-errormessage');
 });
}
function display(i,focus=true){
 step=i;furthest=Math.max(i,furthest);clearErrors();
 $('entry-steps').hidden=false;form.hidden=i===3;
 steps.forEach((box,n)=>{
  box.hidden=n!==i;
  tabs[n].disabled=!!attempt||n>furthest;
  if(n===i)tabs[n].setAttribute('aria-current','step');else tabs[n].removeAttribute('aria-current');
 });
 rights.hidden=!!attempt;
 $('entry-back').hidden=i===0;
 $('monthly-review-button').textContent=['Authorship →','Profile →','Review your entry →',''][i];
 guide();
 if(focus){$('entry-steps').scrollIntoView({block:'start'});tabs[i].focus({preventScroll:true});}
}
function navigate(i){
 if(attempt||busy||done||step===i)return;
 if(i<step){if(step===3)rights.querySelector('[name=consent]').checked=false;display(i);return;}
 advance(i);
}
tabs.forEach((btn,i)=>btn.onclick=()=>navigate(i));
$('entry-back').onclick=()=>navigate(step-1);
function feedback(errors){
 clearErrors();if(!errors.length)return false;
 errorBox.hidden=false;
 errorBox.append('Please check '+(errors.length===1?'this field':errors.length+' fields')+'.');
 for(const [key,message] of errors){
  const el=document.querySelector('#main [name="'+key+'"]:not(:disabled)');
  const details=el.closest('details');if(details)details.open=true;
  const line=document.createElement('p');line.id='error-'+key;line.className='entry-error';line.textContent=message;
  const target=el.closest('.monthly-options')||el.closest('label')||el;
  target.after(line);el.setAttribute('aria-invalid','true');el.setAttribute('aria-errormessage',line.id);
  const link=document.createElement('button');link.type='button';link.textContent=message;link.onclick=()=>el.focus();
  errorBox.append(link);
 }
 errorBox.focus();return true;
}
function problems(i,d){
 const errors=[];
 function need(key,message){if(!d[key]?.trim())errors.push([key,message]);}
 if(i===0){need('title','Enter the poem title.');need('language','Choose a language.');need('poem','Enter your poem.');}
 if(i===1){
  need('kind','Choose original poem or translation.');
  if(d.kind==='translation'){
   need('credits','Credit the original poet and translator.');
   need('translationAi','Choose the translation assistance used.');
   if(d.translationAi==='assisted')need('translationAiExplanation','Describe the translation assistance.');
  }
  if(!d.aiUses.length)errors.push(['aiUses','Choose assistance or select None.']);
  if(form.elements.aiExplanation.required)need('aiExplanation','Describe the assistance used.');
 }
 if(i===2){
  need('name','Enter your name.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)||!form.elements.email.validity.valid)errors.push(['email','Enter a valid email address.']);
  if(form.elements.bio.required)need('bio','Enter a short biography.');
  if(d.socialLinks.length>4||!d.socialLinks.every(safeSocial))errors.push(['socialLinks','Use up to four HTTPS links, one per line.']);
 }
 const fileKey=i===0?'artworkFile':i===2?'photoFile':null;
 const file=fileKey&&!form.elements[fileKey].disabled&&form.elements[fileKey].files[0];
 if(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>5242880)errors.push([fileKey,'Choose a JPEG, PNG or WebP up to 5 MB.']);
  if(i===0){need('artworkCredit','Enter the artist credit.');if(!d.artworkPermission)errors.push(['artworkPermission','Allow publication or remove the artwork.']);}
  if(i===2&&!d.photoPublishPermission)errors.push(['photoPublishPermission','Allow publication or remove the photograph.']);
 }else if(i===2&&!form.elements.photoFile.disabled&&d.portraitTreatmentPermission)errors.push(['photoFile','Add a photograph or remove portrait permission.']);
 return errors;
}
async function advance(to){
 if(busy||attempt||done||step===3)return;
 const d=data();
 for(let i=0;i<to;i++){
  const errors=problems(i,d);
  if(errors.length){if(i!==step)display(i);feedback(errors);return;}
 }
 if(to<3){display(to);return;}
 busy=true;form.inert=true;
 try{
  if(d.returningAuthor&&d.authorId&&!d.requestProfileUpdate){
   d.bio='';d.socialLinks=[];d.photoPublishPermission=false;d.portraitTreatmentPermission=false;
  }else d.photo=await describeFile(form.elements.photoFile.files[0]);
  d.artwork=await describeFile(form.elements.artworkFile.files[0]);
  const error=validate({...d,translationPermission:false,translationLanguages:[]});
  if(error)throw Error(error);
  snapshot=d;saveDraft(storage,d);summary();
 }catch(e){say(e.message||'Please check your entry.');note.focus();}
 finally{busy=false;form.inert=false;}
}
function updateCount(){
 const poem=form.elements.poem;
 $('entry-count').textContent=poem.value.length.toLocaleString('en-US')+' / 30,000';
 poem.lang=val('language')||'en';
}
function save(){
 if(attempt||done)return;
 $('draft-state').textContent=saveDraft(storage,data())?'Text saved in this tab':'Draft unavailable. Keep a copy.';
}
function filterProfiles(){
 const select=form.elements.authorId;
 const terms=search.value.normalize().toLowerCase().trim().split(/\s+/);
 const matches=authors.filter(a=>terms.every(t=>a.name.normalize().toLowerCase().includes(t)));
 select.replaceChildren(new Option('My profile isn’t listed',''));
 for(const a of matches)select.add(new Option(a.name,String(a.id)));
 $('matches').textContent=matches.length+' matches. Choose below or enter your details if unlisted.';
 conditional();
}
search.oninput=()=>{
 form.elements.requestProfileUpdate.checked=false;
 filterProfiles();
};
search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();form.elements.authorId.focus();}};
function showImage(key){
 const input=form.elements[key],file=input.files[0],id=key+'-preview';
 const old=$(id);if(old){URL.revokeObjectURL(old.src);old.remove();}
 if(!file||file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type))return;
 const img=document.createElement('img');img.id=id;img.alt=key==='photoFile'?'Your photograph':'Your artwork';
 img.src=URL.createObjectURL(file);img.className='entry-image';input.after(img);
}
for(const key of ['photoFile','artworkFile']){
 const input=form.elements[key],remove=document.createElement('button');
 remove.type='button';remove.textContent='Remove image';remove.hidden=true;input.after(remove);
 remove.onclick=()=>{input.value='';input.dispatchEvent(new Event('change',{bubbles:true}));};
 input.onchange=()=>{
  remove.hidden=!input.files.length;showImage(key);
  for(const box of input.closest('details').querySelectorAll('[type=checkbox]'))box.checked=false;
 };
}
function preview(dl){
 const page=document.createElement('article');page.className='verse-proof';
 const title=document.createElement('h3'),body=document.createElement('div'),by=document.createElement('p');
 title.textContent=snapshot.title;by.textContent=snapshot.name;body.textContent=snapshot.poem;
 body.className='monthly-verse';page.lang=snapshot.language;page.dir='auto';
 page.append(title,by,body);
 const content=$('monthly-summary-content');content.replaceChildren(page,dl);
 if(!attempt){
  for(const key of ['artworkFile','photoFile']){
   const img=$(key+'-preview');if(img&&!form.elements[key].disabled)content.append(img.cloneNode(false));
  }
  const edits=document.createElement('div');edits.className='entry-edits';
  ['Edit poem','Edit authorship','Edit profile'].forEach((label,i)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>navigate(i);edits.append(b);
  });
  content.prepend(edits);
 }
 display(3,false);
}

function summary(){
 const dl=document.createElement('dl');const add=(label,value,verse=false)=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;if(verse)dd.className='monthly-verse';dl.append(dt,dd);};
 for(const k of FIELDS){if(['title','poem'].includes(k))continue;if(!snapshot[k]&&['credits','previous','bio'].includes(k))continue;add(({name:'Name',email:'Email (private)',title:'Title',language:'Language',poem:'Poem',kind:'Work',credits:'Credits',previous:'Previous publication',bio:'Biography'})[k],k==='language'?({or:'Odia',hi:'Hindi',en:'English'})[snapshot[k]]:snapshot[k],k==='poem');}
 if(snapshot.schemaVersion===2){add('Author profile',snapshot.authorId?`Existing profile · ${authors.find(a=>String(a.id)===snapshot.authorId)?.name||snapshot.authorId}${snapshot.requestProfileUpdate?' · update proposed':' · keep existing details'}`:'New or not yet matched');if(snapshot.socialLinks.length)add('Proposed public links',snapshot.socialLinks.join('\n'));add('Original-poem assistance',snapshot.aiUses.map(x=>form.querySelector('[name=aiUses][value="'+x+'"]')?.parentElement.textContent.trim()||x).join(', '));if(snapshot.aiExplanation)add('Assistance details',snapshot.aiExplanation);if(snapshot.kind==='translation')add('Translation assistance',snapshot.translationAi+(snapshot.translationAiExplanation?' — '+snapshot.translationAiExplanation:''));if(attempt)add('Translation permission',snapshot.translationPermission?'Prepare for review: '+snapshot.translationLanguages.map(l=>({or:'Odia',hi:'Hindi',en:'English'})[l]).join(', '):'Not granted');if(snapshot.notes)add('Notes (private)',snapshot.notes);add('Photograph',snapshot.authorId&&!snapshot.requestProfileUpdate?'Keep existing profile':snapshot.photo.size?`Supplied · publication permitted${snapshot.portraitTreatmentPermission?' · artistic treatment permitted':' · no artistic treatment permission'}`:'Not supplied');add('Artwork',snapshot.artwork.size?`Supplied · publication permitted · credit: ${snapshot.artworkCredit}`:'Not supplied');}
 preview(dl);$('monthly-summary').hidden=false;form.hidden=true;$('monthly-edit').disabled=!!attempt;$('monthly-send').disabled=!active;$('monthly-send').textContent=attempt?'Check receipt and retry':'Submit Poem';$('monthly-summary-title').focus();
}
function complete(){done=true;for(const id of ['entry-steps','entry-guide','entry-aside','entry-errors'])$(id).hidden=true;clearDraft(storage);form.hidden=true;$('monthly-summary').hidden=true;$('monthly-result').hidden=false;$('monthly-reference').textContent=`Reference: ${attempt}`;$('monthly-result-poem').textContent=snapshot?.title?`Thank you for sharing “${snapshot.title}”.`:'';$('monthly-result-title').focus();say('Poem received privately.');}
function populate(d){for(const k of FIELDS)if(form.elements[k])form.elements[k].value=d[k]||'';for(const k of ['notes','aiExplanation','translationAiExplanation','artworkCredit'])form.elements[k].value=d[k]||'';for(const k of ['returningAuthor','requestProfileUpdate'])form.elements[k].checked=d[k]===true;form.elements.socialLinks.value=(d.socialLinks||[]).join('\n');for(const el of form.querySelectorAll('[name="aiUses"]'))el.checked=(d.aiUses||[]).includes(el.value);form.elements.translationAi.value=d.translationAi||'';}
const recovered=readDraft(storage);if(recovered){populate(recovered.text);attempt=recovered.attempt;if(attempt){snapshot=recovered.text;recovering=true;}}
conditional();updateCount();if(!attempt)display(0,false);
if(recovered)$('draft-state').textContent='Draft restored. Reattach files and confirm permissions.';
form.addEventListener('change',e=>{
 if(e.target.name==='aiUses'&&e.target.checked){
  for(const el of form.querySelectorAll('[name="aiUses"]'))if(el!==e.target&&(e.target.value==='none'||el.value==='none'))el.checked=false;
 }
 conditional();updateCount();save();
});
form.addEventListener('input',()=>{updateCount();save();clearErrors();});
rights.addEventListener('change',()=>{conditional();clearErrors();});
$('monthly-clear').onclick=()=>{
 if(attempt||busy||!confirm('Clear all text and images from this draft? This cannot be undone.'))return;
 const cleared=clearDraft(storage);
 form.reset();search.value='';filterProfiles();
 for(const box of rights.querySelectorAll('input'))box.checked=false;
 for(const key of ['photoFile','artworkFile']){showImage(key);form.elements[key].nextElementSibling.hidden=true;}
 form.querySelectorAll('details').forEach(el=>el.open=false);
 snapshot=null;furthest=0;conditional();updateCount();display(0);
 $('monthly-summary-content').replaceChildren();
 $('draft-state').textContent=cleared?'Draft cleared':'Could not clear browser storage.';
};
form.addEventListener('submit',e=>{e.preventDefault();advance(step+1);});
$('monthly-edit').onclick=()=>navigate(0);
$('monthly-send').addEventListener('click',async()=>{
 if(busy||done||!active)return;if(needsConsent&&!$('monthly-reconsent').checked){say('Please confirm the displayed permissions before retrying.');$('monthly-reconsent').focus();return;}
 if(!attempt){
  const errors=[];
  snapshot.translationPermission=checked('translationPermission');
  snapshot.translationLanguages=snapshot.translationPermission?selected('translationLanguages'):[];
  if(snapshot.translationPermission&&!snapshot.translationLanguages.length)errors.push(['translationLanguages','Choose at least one language or remove translation permission.']);
  if(!checked('consent'))errors.push(['consent','Confirm the publication terms to submit.']);
  if(feedback(errors))return;
  const error=validate(snapshot);if(error){say(error);note.focus();return;}
 }
 rights.disabled=true;
 busy=true;for(const button of [...tabs,...document.querySelectorAll('.entry-edits button')])button.disabled=true;$('monthly-send').disabled=true;$('monthly-edit').disabled=true;say('Saving your entry and checking any images…');
 try{service??=await import('./monthly-service.js?v=2.1');if(!attempt){attempt=(await service.prepare(config)).id;if(!saveDraft(storage,snapshot,attempt))say(`Keep reference ${attempt}; this browser cannot save recovery information.`);}const files={photo:recovering?$('monthly-recovery-photo').files[0]:form.elements.photoFile.files[0],artwork:recovering?$('monthly-recovery-artwork').files[0]:form.elements.artworkFile.files[0]};await service.submit(config,attempt,snapshot,files);complete();}
 catch(e){say(`${e.message||'Receipt is not confirmed.'} Keep reference ${attempt||'on this page'}. Check receipt and retry reuses this entry.`);$('monthly-send').textContent='Check receipt and retry';}
 finally{busy=false;if(!attempt)for(const button of [...tabs,...document.querySelectorAll('.entry-edits button')])button.disabled=false;rights.disabled=!!attempt;$('monthly-send').disabled=false;$('monthly-edit').disabled=!!attempt;}
});
try{const response=await fetch('assets/submission-authors.json');if(!response.ok)throw Error('Profile list unavailable');if(response.ok){const rows=await response.json();authors=Array.isArray(rows)?rows.filter(a=>/^[0-9]{1,8}$/.test(String(a.id))&&typeof a.name==='string').sort((a,b)=>a.name.localeCompare(b.name)):[];for(const a of authors){if(!/^[0-9]{1,8}$/.test(String(a.id)))continue;const option=document.createElement('option');option.value=String(a.id);option.textContent=a.name;form.elements.authorId.append(option);}if(search.value)filterProfiles();else if(recovered?.text.authorId)form.elements.authorId.value=recovered.text.authorId;conditional();}}catch{$('matches').textContent='Search unavailable. Enter your details below.';}
try{config=await(await fetch('runtime-config.json')).json();active=config.monthly?.enabled===true&&config.firebase?.allowedHosts?.includes(location.hostname)&&location.protocol==='https:';say(active?'':'Form preview — nothing is sent. Online submissions are available on kabitalive.com.');}catch{say('Online availability could not be checked. You can prepare an entry or email kabitaliveweb@gmail.com.');}
if(step===3&&!attempt)$('monthly-send').disabled=!active;
if(attempt){$('monthly-send').disabled=true;try{service=await import('./monthly-service.js?v=2.1');if(active&&await service.receipt(config,attempt))complete();else if(active){if(snapshot.schemaVersion===2){const saved=await service.pending(config,attempt);if(saved)snapshot=saved;else{attempt=null;recovering=false;populate(snapshot);conditional();updateCount();display(0,false);say('This entry was not saved to the server. Review it and confirm permissions again.');}}if(attempt){summary();needsConsent=true;$('monthly-reconsent-label').hidden=false;$('monthly-recovery-files').hidden=snapshot.schemaVersion!==2||(!snapshot.photo?.size&&!snapshot.artwork?.size);say(`Unfinished reference ${attempt}. Review the saved permissions and confirm again before retrying.`);}}else{summary();$('monthly-send').disabled=true;say('Recovery is available on kabitalive.com. Keep this reference.');}}catch{say(`Unable to check reference ${attempt}. Reload to retry, or contact kabitaliveweb@gmail.com before submitting again.`);}}
