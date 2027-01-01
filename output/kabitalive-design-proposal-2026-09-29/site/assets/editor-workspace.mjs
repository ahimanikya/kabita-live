import {openReview,closeReview} from './editor-review.mjs?v=desk2';
import {nameIndex,mountIndex,indexLabel} from './name-index.mjs';
import {chooseMonth,monthlyQuota,poemCount,previousPoets,filterAuthors} from './editor-months.mjs?v=studio-51c';
import {editImage,showImage} from './editor-image-field.mjs';
import {editEditorialArt,appendEditorialArt,editPreparation,appendPoemProof,editEditorialPreparation,appendEditorialProof} from './editor-preparation-ui.mjs?v=visual1';
import {commentsList,statisticsList} from './editor-studio-lists.mjs';
import {reportDescription,appendAudienceSummary} from './editor-statistics-summary.mjs';
import {issueStatistics} from './editor-issue-statistics.mjs';
import {editableIssue} from './editorial-policy.mjs';
import {saveRecovery,readRecovery,clearRecovery,recoveryKey,preserveCopy,listCopies} from './editor-recovery.mjs?v=pair1';
import {portraitInitial,isCapsTitle,titleTasks,titleChecks,visualReview,requiresIssueArt,hasPortrait,blank,anthology,isAnthology,validate,blockers,checks,move,newEntry,needsEditorial,requestReview,reviewProblems,preparationTasks,contentStatus,filterContents,authorDirectory,validateAuthor,contentCategories,draftCategories,normalizeCategory,categoryKey,validatePortraitFile} from './editor-workspace-model.mjs?v=pair1';
import {authors,defaults,coverSvg,publishedIssues} from './editor-workspace-data.mjs';
let masterCategories=[],contentsFilters={};
let sharedAuthors=[],directoryCursor='',directoryLoaded=false,directoryLoading=false,authorEditing=null,authorBusy=false;
let directoryAttempted=false;let portraitURL='';
function clearPortraitPreview(){if(portraitURL)URL.revokeObjectURL(portraitURL);portraitURL='';}
let publishedReadOnly=false,monthlyKey=defaults.month;
let availableMonths=[];
function renderMonthPicker(){
 const tabs=$('publication-picker');
 $('monthly-switch')?.remove();
 if(!actor||isAnthology(draft))return;
 const wrap=node('div');wrap.id='monthly-switch';
 const label=node('label','Edition month');label.htmlFor='edition-month';
 const picker=node('select');picker.id='edition-month';picker.name='edition-month';
 const options=availableMonths.slice();
 if(!options.some(row=>row.month===cloudMonth))options.push({month:cloudMonth,issue:draft.issue,readOnly:publishedReadOnly});
 for(const row of options){
   const opt=node('option',monthName(row.month)+(row.readOnly?' · Published':' · Draft'));
   opt.value=row.month;opt.selected=row.month===cloudMonth;picker.append(opt);
 }
 picker.onchange=()=>{
   const key=picker.value;picker.value=cloudMonth;
   if(!key||key===cloudMonth)return;
   operation(async()=>{
     if(dirty||conflict)throw Error('Resolve unsaved changes before switching months.');
     await openIssue(key,{ask:false});showEdition();focusPage();
   });
 };
 wrap.append(label,picker);tabs.after(wrap);
}
function imageOptions(id){
 const edition=draft,who=actor,version=epoch;
 const active=()=>!!who&&actor===who&&edition===draft&&version===epoch&&!publishedReadOnly&&!conflict&&cloudMonth===edition.month;
 return {month:edition.month,id,active,blob:a=>cloud.artworkBlob(a),upload:(...args)=>{
   if(!active())throw Error('Reopen this draft before uploading.');
   return cloud.uploadArtwork(...args);
 }};
}
function syncApproval(name){const input=document.querySelector('input[name="'+name+'"]');if(input)input.checked=false;}

const prepared=()=>({...blank(),...defaults});
const $=id=>document.getElementById(id);let draft=prepared(),selected='contents',preview=false,dirty=false,history=[];
const labels={selected:'Selected by the Editor',rights:'Permission and credits checked',proofread:'Proofread against the source',profile:'Author identity checked',art:'Artwork reviewed / text-only exception'};
const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
function note(text){$('notice').textContent=text;}
function remember(){history.push(JSON.stringify(draft));if(history.length>60)history.shift();$('undo').disabled=false;}
function changed(){if(draft.reviewRequested)document.querySelector('#edition-actions button[type=submit]').textContent='Review and send';if(publishedReadOnly){note('Published editions are read-only.');return;}cloudSay('');draft.reviewRequested=false;editionState();dirty=true;note('');$('save-state').textContent='Changes waiting to save automatically';updateChecks();scheduleSave();}
function button(text,fn){const b=node('button',text);b.type='button';b.addEventListener('click',fn);return b;}
function field(parent,obj,key,label,{area=false,type='text',required=false,cls='',lang=''}={}){const id='field-'+key;const l=node('label',label+(required?' *':''));l.htmlFor=id;const input=node(area?'textarea':'input');input.id=id;input.name=key;if(!area)input.type=type;input.value=obj[key];input.className=cls;input.required=required;input.maxLength=30000;if(lang)input.lang=lang;if(type==='number'){input.min=49;input.max=9999;}if(key==='month')input.pattern='20[0-9]{2}-(0[1-9]|1[0-2])';let recorded=false;input.addEventListener('focus',()=>recorded=false);input.addEventListener('input',()=>{if(!recorded){remember();recorded=true;}obj[key]=type==='number'?Number(input.value):input.value;
 if(obj.id&&['source','credits'].includes(key)){obj.rights=false;syncApproval('rights');}
 if(obj.id&&['title','text'].includes(key)){syncApproval('proofread');syncApproval('art');}
 if(key==='poet'&&obj.portraitException){delete obj.portraitException;const reason=$('field-portraitException');if(reason)reason.value='';}
 if(['poet','authorBio'].includes(key))syncApproval('profile');
 if(key.startsWith('editorial'))syncApproval('editorialChecked');
 if(['coverReference','coverStory'].includes(key))syncApproval('coverChecked');if(['text','title','language'].includes(key)&&obj.id){obj.proofread=false;obj.translations=false;obj.art=false;}if(['poet','authorBio'].includes(key)&&obj.id)obj.profile=false;if(key.startsWith('editorial'))draft.editorialChecked=false;if(['coverStory','coverReference'].includes(key))draft.coverChecked=false;if(obj.authorId?.startsWith('new-')&&['poet','authorBio'].includes(key))for(const entry of draft.poems)if(entry.authorId===obj.authorId){entry[key]=obj[key];entry.profile=false;}changed();if(key==='theme')renderCoverTheme();if(key==='title')$('page-name').textContent=input.value||'Untitled entry';});input.addEventListener('change',()=>{nav();});parent.append(l,input);return input;}
function check(parent,obj,key,label){const l=node('label',undefined,'choice'),i=node('input');i.type='checkbox';i.name=key;i.checked=obj[key];i.addEventListener('change',()=>{remember();obj[key]=i.checked;changed();});l.append(i,document.createTextNode(label));parent.append(l);}
function bindTitleChecks(page){
 if(preview||publishedReadOnly||!requiresIssueArt(draft))return;
 for(const c of titleChecks(draft).filter(c=>c.id===page)){
  const input=$(c.field);if(!input)continue;
  const box=node('div',undefined,'title-case-check'),label=node('label',undefined,'choice'),keep=node('input');
  const message=node('span','This title is in all caps. Edit it above or confirm the author’s choice.');
  message.id=c.field+'-caps-note';message.setAttribute('role','status');
  keep.type='checkbox';keep.checked=c.kept;
  label.append(keep,document.createTextNode(' Keep this title in all caps'));
  box.append(message,label);input.after(box);
  const sync=()=>{box.hidden=!isCapsTitle(input.value);};
  input.addEventListener('input',()=>{
   if(c.owner[c.key]!==undefined){delete c.owner[c.key];keep.checked=false;changed();}
   sync();
  });
  keep.addEventListener('change',()=>{
   remember();
   if(keep.checked)c.owner[c.key]=input.value;else delete c.owner[c.key];
   changed();
  });
  sync();
 }
}
function showTitleReview(root,d){
 for(const item of titleChecks(d).filter(c=>c.flag)){
  root.append(node('p',item.kept?'Intentional capitals · '+item.title:'All-caps title needs review · '+item.title,'hint'));
 }
}
function proofByline(p){
 const line=node('p',p.poet||'Choose author','byline');
 if(requiresIssueArt(draft)&&p.poet&&![...authors,...sharedAuthors].some(a=>a.id===p.authorId&&hasPortrait(a))){
  const mark=node('span',portraitInitial(p.poet),'studio-author-initial');
  mark.setAttribute('aria-hidden','true');line.prepend(mark);
 }
 return line;
}
function authorPicker(parent,p){
 const authorContainer=parent;
 const assigned=!!(p.authorId&&p.poet);
 const chooser=node('details',undefined,'author-chooser');
 chooser.open=!assigned;
 chooser.append(node('summary',assigned?'Change author':'Choose author'));
 if(assigned){
  const selectedAuthor=node('div',undefined,'selected-author');
  if(requiresIssueArt(draft)&&![...authors,...sharedAuthors].some(a=>a.id===p.authorId&&hasPortrait(a))){
   const mark=node('span',portraitInitial(p.poet),'studio-author-initial');mark.setAttribute('aria-hidden','true');selectedAuthor.append(mark);
  }
  selectedAuthor.append(button(p.poet,()=>visitAuthor(p)));
  parent.append(selectedAuthor);
  chooser.addEventListener('toggle',()=>{if(chooser.open)search.focus();});
 }
 if(requiresIssueArt(draft)&&p.authorId&&!hasPortrait([...authors,...sharedAuthors].find(a=>a.id===p.authorId&&hasPortrait(a)))){
  const box=node('section',undefined,'review-group');box.id='portrait-review';box.tabIndex=-1;
  box.append(node('strong','Author portrait missing'),node('p','Use a photograph with permission. If none is available, explain why two English letters should be used.','hint'),button('Open author profile',()=>visitAuthor(p)));
  const reason=field(box,p,'portraitException','Reason for using two English letters',{area:true});
  reason.value=p.portraitException||'';reason.maxLength=1000;
  parent.append(box);
 }
 parent.append(chooser);parent=chooser;
 const label=node('label','Author');label.htmlFor='author-search';const search=node('input');search.id='author-search';search.type='search';search.placeholder='Type an author’s name';search.autocomplete='off';
 const results=node('div',undefined,'author-results'),feedback=node('p','','hint');feedback.setAttribute('role','status');
 const choose=a=>{remember();const sameAuthor=a?.id===p.authorId;p.authorId=a?.id||'new-'+crypto.randomUUID();if(!sameAuthor){delete p.portraitException;p.poet=a?.name||'';p.authorBio=a?.bio||'';}p.profile=false;if(!sameAuthor)p.rights=false;changed();render();if(!a)$('field-poet').focus();else $('entry-category').focus();};
 search.addEventListener('input',()=>{const all=authorDirectory(authors,sharedAuthors,draft.poems);results.replaceChildren();const q=search.value.trim().toLocaleLowerCase();if(!q){feedback.textContent='Type a name to find an author.';return;}const matches=filterAuthors(all,q,'all');feedback.textContent=matches.length?`${matches.length} matches${matches.length>12?' · type more to narrow the list':''}`:'No matching author. You can add a new author.';for(const a of matches.slice(0,12))results.append(button(a.name+(all.filter(x=>x.name===a.name).length>1?' · profile '+a.id.replace('writer-',''):''),()=>choose(a)));});
 parent.append(label,search,feedback,results,button('Add new author',()=>{
 const name=search.value.trim();
 if(!name){if(assigned){feedback.textContent='Enter the new author’s name first.';search.focus();return;}choose(null);return;}
 choose({id:'new-'+crypto.randomUUID(),name,bio:name===p.poet?p.authorBio:''});
 $('field-poet')?.closest('details')?.setAttribute('open','');$('field-poet')?.focus();
 }));
 if(assigned){
  const keep=button('Keep current author',()=>{
   chooser.open=false;search.value='';results.replaceChildren();feedback.textContent='';
   chooser.querySelector('summary').focus();
  });
  results.before(keep);
 }
 if(p.poet&&!p.authorId){search.value=p.poet;search.dispatchEvent(new Event('input'));}
 const existing=authorDirectory(authors,sharedAuthors,[]).find(a=>a.id===p.authorId);if(!existing&&p.authorId.startsWith('new-')){if(!p.poet)chooser.open=true;field(parent,p,'poet','Author’s name',{required:true});field(parent,p,'authorBio','Short biography · optional',{area:true}).maxLength=5000;}
 else if(p.poet){const photoTarget=authorContainer.querySelector('.selected-author')||parent;const image=node('img');image.width=40;image.height=40;image.alt='Saved photograph of '+p.poet;const shared=sharedAuthors.find(a=>a.id===p.authorId);if(shared?.portrait&&cloud?.portraitBlob){cloud.portraitBlob(shared.id,shared.portrait).then(blob=>{if(!image.isConnected)return;portraitURL=URL.createObjectURL(blob);image.src=portraitURL;}).catch(()=>{image.alt='Saved photograph could not load';});photoTarget.prepend(image);}else if(existing?.photo){image.src=existing.photo;photoTarget.prepend(image);}}
}
function languagePicker(parent,p){const l=node('label','Language');l.htmlFor='entry-language';const select=node('select');select.id='entry-language';for(const [value,name]of [['or','ଓଡ଼ିଆ'],['hi','हिन्दी'],['en','English']]){const o=node('option',name);o.value=value;select.append(o);}select.value=p.language;select.addEventListener('change',()=>{remember();p.language=select.value;p.proofread=false;p.translations=false;p.art=false;changed();render();});parent.append(l,select);}
function allCategories(){return contentCategories([...draft.poems,...[...(draft.categories||[]),...masterCategories].map(category=>({category}))]);}
function categoryPicker(parent,p){
 const label=node('label','Category');label.htmlFor='entry-category';const select=node('select');select.id='entry-category';select.name='category';const none=node('option','No category');none.value='';select.append(none);for(const name of allCategories()){const option=node('option',name);option.value=name;select.append(option);}select.value=p.category||'';select.addEventListener('change',()=>{remember();p.category=select.value;changed();});parent.append(label,select);
}
function renderCategories(paper){
 const f=node('form',undefined,'category-toolbar');f.method='post';f.action='#';const label=node('label','New category');label.htmlFor='new-category';label.className='visually-hidden';const input=node('input');input.id='new-category';input.name='category';input.placeholder='New category';input.required=true;input.maxLength=80;const add=node('button','Add category');add.type='submit';f.append(label,input,add);const status=node('p',undefined,'list-status');status.setAttribute('role','status');const wrap=node('div',undefined,'article-table-wrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Categories');const table=node('table',undefined,'article-table category-table'),head=node('thead'),row=node('tr'),body=node('tbody');for(const title of ['Category','In draft']){const th=node('th',title);th.scope='col';row.append(th);}head.append(row);table.append(head,body);wrap.append(table);
 const draw=()=>{body.replaceChildren();for(const name of allCategories()){const tr=node('tr'),th=node('th',name);th.scope='row';tr.append(th,node('td',String(draft.poems.filter(p=>categoryKey(p.category||'')===categoryKey(name)).length)));body.append(tr);}if(!body.children.length){const tr=node('tr'),td=node('td','No categories yet.');td.colSpan=2;tr.append(td);body.append(tr);}};
 const load=async()=>{try{const who=actor;const names=await cloud.categories();if(actor!==who||!paper.isConnected||selected!=='categories')return;masterCategories=names;draw();status.textContent='';}catch{status.textContent='Shared categories unavailable. Existing draft categories are retained.';}};
 f.addEventListener('submit',async e=>{e.preventDefault();const who=actor;try{const name=normalizeCategory(input.value);if(!name)throw Error('Enter a category name.');add.disabled=true;status.textContent='Saving…';const names=await cloud.addCategory(name,draftCategories(draft));if(actor!==who)return;masterCategories=names;draw();input.value='';status.textContent='Saved for all editions';input.focus();}catch(error){status.textContent=error.message;input.focus();}finally{add.disabled=false;}});paper.append(f,status,wrap,button('Refresh',load));draw();load();

}

async function renderRelease(paper){
 paper.append(node('h2','Release'));if(actor!=='ahimanikya@gmail.com'){paper.append(node('p','Owner access required.'));return;}
 const status=node('p','Loading submitted editions…');status.setAttribute('role','status');paper.append(status);const who=actor;
 try{const rows=await cloud.reviewQueue();if(actor!==who||selected!=='release'||!status.isConnected)return;status.textContent=rows.length?'':'No submitted editions.';
 for(const row of rows){const value=validate(JSON.parse(row.draftJson));const group=node('section',undefined,'release-candidate');group.append(node('h3',publicationLabel(value)+' · revision '+row.revision));let directory;
 try{cloud.assertReviewIdentity(value,row.key,row);}catch(error){group.append(node('p',error.message));paper.append(group);continue;}
 try{directory=await cloud.issueAuthors(value);}catch{
  group.append(node('p','Portrait checks unavailable. Reopen Release to retry before approval.'));
  if(actor===who&&status.isConnected)paper.append(group);
  continue;
 }
 if(actor!==who||selected!=='release'||!status.isConnected)return;
 const missing=issueTasks(value,directory);appendImageReview(group,value,directory);showTitleReview(group,value);group.append(node('p',missing.length?missing.length+' preparation items remaining':'Preparation complete'));
 if(value.editorialGenerated&&!value.editorialChecked)group.append(node('p','Studio drafted this editorial. Review the wording, byline and translations before approval.'));
 group.append(button('Open edition',()=>operation(async()=>{await openIssue(row.key);selected='review';render();})));const approve=button('Approve for production',async()=>{approve.disabled=true;try{await cloud.approveRevision(row.key,row.revision);status.textContent='Revision approved for production. Website publication remains separate.';}catch(e){status.textContent=e.message;}finally{approve.disabled=false;}});approve.disabled=missing.length>0;group.append(approve);
 group.append(button('Download approved handoff',async()=>{try{const approval=await cloud.approvedRevision(row.key,row.revision);const latest=await cloud.load(row.key);if(!approval||latest?.revision!==row.revision||latest.draftJson!==approval.draftJson)throw Error('Approval is missing or stale. Review the latest submitted revision.');const approved=validate(JSON.parse(approval.draftJson));cloud.assertReviewIdentity(approved,row.key,latest);if(titleTasks(approved).length)throw Error('Review all-caps titles before downloading this edition.');await cloud.verifyIssueImages(approved);download({format:'kabita-production-handoff-v1',month:row.key,revision:row.revision,draft:validate(JSON.parse(approval.draftJson)),approval:{by:approval.approvedBy,purpose:approval.purpose}},'kabita-'+row.key+'-revision-'+row.revision+'.json');status.textContent='Downloaded for the protected release workflow.';}catch(e){status.textContent=e.message;}}));paper.append(group);}
 paper.append(node('p','Approval here prepares a specific revision. Website publication uses the protected owner-approved release workflow.','hint'));const workflow=node('a','Open publishing workflow ↗');workflow.href='https://github.com/ahimanikya/kabita-live/actions/workflows/publish-site.yml';workflow.target='_blank';workflow.rel='noopener';workflow.setAttribute('aria-label','Open publishing workflow in a new tab');paper.append(workflow);
 }catch(e){status.textContent=e.message||'Submitted editions could not load.';}
}

function entryProblems(d){return [...reviewProblems(d),...previousPoets(d,publishedIssues)];}
function issueTasks(d,directory=[...authors,...sharedAuthors]){return [...previousPoets(d,publishedIssues),...preparationTasks(d,directory)];}
function appendImageReview(root,d,directory){
 const {tasks,exceptions}=visualReview(d,directory);
 if(!tasks.length&&!exceptions.length)return;
 const box=node('section',undefined,'review-group');
 box.append(node('h3','Images before publication'));
 if(tasks.length)box.append(node('p',tasks.length+' missing · Final approval is blocked until each image is supplied or an exception is recorded.'));
 for(const task of tasks)box.append(node('p',task.message));
 for(const reason of exceptions)box.append(node('p','Exception · '+reason));
 root.append(box);
}
async function refreshIssueAuthors(d){
 if(!requiresIssueArt(d)||!cloud?.issueAuthors||!actor)return;
 const who=actor;
 const rows=await cloud.issueAuthors(d);
 if(who!==actor)return;
 const updated=new Map(sharedAuthors.map(a=>[a.id,a]));
 for(const a of rows)if(a.revision&&a.revision>=(updated.get(a.id)?.revision||0))updated.set(a.id,a);
 sharedAuthors=[...updated.values()];
}
function progressPanel(paper){
 const tasks=issueTasks(draft),pending=new Set(tasks.map(t=>t.id)),ready=draft.poems.filter(p=>!pending.has(p.id)).length;
 const box=node('section',undefined,'edition-progress');
 box.setAttribute('aria-label','Edition progress');
 const text=node('div'),actions=node('div',undefined,'actions');
 text.append(node('strong',draft.reviewRequested?'Sent for review':tasks.length?ready+' of '+draft.poems.length+' entries ready':'Ready for final review'));
 const status=id=>id==='editorial'&&needsEditorial(draft)?'draft on submission':tasks.some(t=>t.id===id)?'needs attention':'checked';
 text.append(node('p','Cover '+status('cover')+' · Editorial '+status('editorial')));
 if(tasks.length)actions.append(button('Continue checks',()=>openReviewTask(tasks[0])));
 actions.append(button('Review checklist',()=>goPage('review')));
 box.append(text,actions);paper.append(box);
}
function openReviewTask(task){
 preview=false;selected=task.id||'contents';render();
 const target=$(task.field)||$('paper').querySelector('[name="'+task.field+'"]')||$('properties').querySelector('[name="'+task.field+'"]');
 if(task.field==='field-coverReference'&&!isAnthology(draft)){const file=$('paper').querySelector('input[type=file]');if(file){file.focus();return;}}
 if(!target){focusPage();return;}
 for(let el=target;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
 target.focus();target.scrollIntoView({block:'center'});
}
function renderReview(paper){
 paper.append(node('h2','Review before sending'));
 for(const item of titleChecks(draft).filter(c=>c.kept))paper.append(node('p','Intentional capitals · '+item.title,'hint'));
 if(requiresIssueArt(draft))paper.append(button('Refresh portrait checks',()=>operation(async()=>{const current=draft;await refreshIssueAuthors(current);if(draft===current&&selected==='review')render();})));
 for(const reason of visualReview(draft,[...authors,...sharedAuthors]).exceptions)paper.append(node('p','Image exception · '+reason,'hint'));
 const actions=node('div',undefined,'actions review-actions');
 const tasks=issueTasks(draft),missing=tasks.filter(t=>t.kind==='content').length;
 paper.append(node('p',draft.reviewRequested&&!dirty?'Submitted for review':missing?`${missing} missing item${missing===1?'':'s'}`:tasks.length?`${tasks.length} preparation checks remaining`:'Preparation checks complete','review-summary'));
 if(!isAnthology(draft)){
  const text=needsEditorial(draft)?'No editorial supplied. Studio will draft one from the issue’s titles and bylines when you submit.':draft.editorialGenerated&&!draft.editorialChecked?'Studio drafted this editorial. Check the original and byline, then add the translations manually.':'Your editorial will be included as written.';
  paper.append(node('p',text,'hint'));actions.append(button(needsEditorial(draft)?'Add editorial':'Review editorial',()=>goPage('editorial')));
 }
 actions.append(button('Preview edition',()=>{preview=true;render();focusPage();}));paper.append(actions);
 paper.append(node('p',draft.reviewRequested&&!dirty?'Ahimanikya can now review this version. Editing it will return the issue to draft.':missing?'Complete the missing entry details before sending.':tasks.length?'You can request feedback now. Finish the remaining checks before final approval.':'Ready to send to Ahimanikya for final review.','hint'));
 if(!isAnthology(draft)&&draft.issue>=51&&!publishedIssues.some(x=>x.number===draft.issue-1&&x.writer_ids))paper.append(node('p','Recheck returning poets after the previous issue is published.','hint'));
 if(tasks.length)actions.prepend(button('Open next item',()=>openReviewTask(tasks[0])));
 const groups=new Map();for(const task of tasks){const key=task.id||'contents';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(task);}for(const [key,items] of groups){const poem=draft.poems.find(p=>p.id===key);const group=node('details',undefined,'review-group');group.open=key===groups.keys().next().value;group.append(node('summary',(poem?.title||({cover:'Cover',editorial:'Editorial',contents:'Poems'})[key]||key)+' · '+items.length+' item'+(items.length===1?'':'s')));const list=node('ul',undefined,'review-tasks');for(const task of items){const row=node('li');const fix=button('Open',()=>openReviewTask(task));fix.setAttribute('aria-label','Open: '+task.message);const message=poem&&task.message.startsWith(poem.title+': ')?task.message.slice(poem.title.length+2):task.message;row.append(node('span',message),fix);list.append(row);}group.append(list);paper.append(group);}
 paper.append(node('p','Only Ahimanikya can publish. Submitting for review adds the issue to his queue without sending email.','hint'));
}

function readingProof(paper){
 paper.append(node('h2',publicationLabel(draft)));if(draft.coverArtwork)showImage(paper,draft.coverArtwork,a=>cloud.artworkBlob(a));else if(draft.issue===defaults.issue&&draft.month===defaults.month&&draft.coverReference===defaults.coverReference){const art=node('div',undefined,'cover-candidate');art.append(document.importNode(new DOMParser().parseFromString(coverSvg,'image/svg+xml').documentElement,true));paper.append(art);}if(draft.theme&&draft.theme!==publicationLabel(draft))paper.append(node('h2',draft.theme));
 if(isAnthology(draft)&&draft.coverReference==='assets/editor-covers/toshali-2027-front-v1.webp')paper.append(anthologyCover());
 const contents=node('ol',undefined,'proof-contents');
 paper.append(node('h2','Contents'),contents);
 function addLink(label,section){
  const item=node('li');
  section.tabIndex=-1;
  item.append(button(label,()=>{
   section.focus({preventScroll:true});
   section.scrollIntoView({block:'start'});
  }));
  contents.append(item);
  section.append(button('↑ Contents',()=>{
   item.firstChild.focus({preventScroll:true});
   item.scrollIntoView({block:'center'});
  }));
  paper.append(section);
 }
 if(draft.editorialText){
  const section=node('section',undefined,'proof-entry');
  appendEditorialProof(section,draft);
  if(requiresIssueArt(draft))appendEditorialArt(section,draft,{blob:a=>cloud.artworkBlob(a)});
  if(!publishedReadOnly)section.append(button('Edit editorial',()=>goPage('editorial')));
  addLink(draft.editorialTitle||'Editorial',section);
 }
 for(const p of draft.poems){const section=node('section',undefined,'proof-entry');section.lang=p.language;section.append(node('h2',p.title||'Untitled'),proofByline(p),node('span',''));appendPoemProof(section,p,{blob:a=>cloud.artworkBlob(a)});if(!publishedReadOnly)section.append(button('Edit '+(p.title||'this entry'),()=>goPage(p.id)));addLink((p.title||'Untitled')+' — '+(p.poet||'Choose author'),section);}
}
function publicationLabel(d){return isAnthology(d)?'Toshali Anthology of Poetry 2027':`${monthName(d.month)} · Issue ${d.issue}`;}
function monthName(month){if(month==='toshali-2027')return 'Toshali Anthology 2027';return new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T12:00:00Z'));}
function editionState(){if($('studio').hidden){$('edition-state').textContent='Sign in to prepare your edition';return;}$('edition-state').textContent=publishedReadOnly?' · Published':draft.reviewRequested?' · In review':' · Draft';}
function form(parent){const f=node('form');f.method='post';f.action='#';f.addEventListener('submit',e=>e.preventDefault());parent.append(f);return f;}
function updateEditionCounts(){const poems=poemCount(draft),other=draft.poems.length-poems;$('edition-counts').textContent=` · ${poems} ${poems===1?'poem':'poems'}`+(other?` · ${other} other ${other===1?'article':'articles'}`:'');}
function nav(){renderMonthPicker();syncSubmissionMenu();updateEditionCounts();const list=$('pages');list.replaceChildren();const items=[...(!publishedReadOnly?[['submissions','Pending Submissions',isAnthology(draft)?'Toshali Anthology':'Kabita Live']]:[]),['cover','Cover',isAnthology(draft)?'Title & cover':'Issue & theme'],['contents','Articles',draft.poems.length+' entries'],['editorial','Editorial','Opening words'],['review','Review',''],...(actor==='ahimanikya@gmail.com'?[['release','Release','']]:[]),['comments','Comments',''],['statistics','Statistics',''],['authors','Authors','Find & reuse author details'],['categories','Categories','']];for(const [id,title,sub] of items){if(id==='authors')list.append(node('h2','Master data','nav-section-title'));const b=button('',()=>goPage(id));b.setAttribute('aria-label',title);b.title=title;const mark=node('span',({submissions:'↓',authors:'♙',cover:'▧',contents:'☷',editorial:'¶'})[id]||String(draft.poems.findIndex(p=>p.id===id)+1),'nav-icon');mark.setAttribute('aria-hidden','true');const paths={release:'M12 3v12 M7 8l5-5 5 5 M4 14v7h16v-7',review:'M4 4h16v16H4z M8 12l3 3 6-7',submissions:'M4 4h16v16H4z M4 14h5l2 3h2l2-3h5 M12 7v5 M9 10l3 3 3-3',authors:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2',cover:'M4 3h16v18H4z M7 15l4-4 3 3 3-2',contents:'M8 6h12 M8 12h12 M8 18h12 M4 6h1 M4 12h1 M4 18h1',editorial:'M5 4h14 M12 4v16 M8 20h8',comments:'M4 4h16v12H9l-5 4Z',statistics:'M4 20V4 M4 20h17 M8 17v-5 M13 17V8 M18 17V4',categories:'M3 4h8l10 10-7 7L3 10Z M7 8h.01'};if(paths[id]){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','20');svg.setAttribute('height','20');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[id]);svg.append(path);mark.replaceChildren(svg);}b.append(mark,node('span',title,'nav-label'),node('small',sub));if(id===selected||(id==='contents'&&draft.poems.some(p=>p.id===selected)))b.setAttribute('aria-current','page');list.append(b);}$('issue-label').textContent=isAnthology(draft)?publicationLabel(draft):`${/^20\d{2}-(0[1-9]|1[0-2])$/.test(draft.month)?monthName(draft.month):'Check issue month'} · Issue ${draft.issue}`;$('publication-monthly').setAttribute('aria-pressed',String(!isAnthology(draft)));$('publication-anthology').setAttribute('aria-pressed',String(isAnthology(draft)));$('cloud-month-form').hidden=isAnthology(draft);$('cloud-import').textContent=isAnthology(draft)?'Add selected anthology poems':'Add selected monthly poems';$('add-selected').textContent=$('cloud-import').textContent;document.querySelector('#studio .pages h1').textContent='Edition';const send=document.querySelector('#edition-actions button[type=submit]');
 send.textContent=draft.reviewRequested?(selected==='review'&&!preview?'Preview submitted edition':'In review · View checklist'):selected==='review'&&!preview?(entryProblems(draft).length?'Resolve next item':issueTasks(draft).length?'Request feedback':'Send for final review'):'Review and send';
}
function updateChecks(){updateEditionCounts();const list=$('blockers');list.replaceChildren();for(const text of blockers(draft,[...authors,...sharedAuthors]))list.append(node('li',text));if(!list.childElementCount)list.append(node('li','Preparation checks complete. Final website proof and owner approval still required.'));}
function render(){$('edition-actions').hidden=selected==='release';const inbox=selected==='submissions'&&!preview&&!publishedReadOnly;const listPage=['comments','statistics'].includes(selected)&&!preview;$('canvas').classList.toggle('management-list-view',listPage);const articleList=selected==='contents'&&!preview&&!publishedReadOnly;$('canvas').classList.toggle('category-list-view',['categories','review','release'].includes(selected)&&!preview);$('canvas').classList.toggle('entry-edit-view',!preview&&draft.poems.some(p=>p.id===selected));$('canvas').classList.toggle('article-list-view',articleList);$('canvas').classList.toggle('author-list-view',selected==='authors'&&!preview&&!authorEditing&&!publishedReadOnly);$('edit-mode').hidden=articleList;$('preview-mode').textContent='Preview';
 $('canvas').classList.toggle('submission-list-view',inbox);$('submission-desks').hidden=!inbox;$('paper').hidden=inbox;document.querySelector('.page-footer').hidden=inbox||articleList;
 $('edit-mode').parentElement.hidden=inbox;$('undo').parentElement.hidden=inbox;
 if(inbox){clearPortraitPreview();nav();editionState();document.querySelector('.properties').hidden=true;$('mode-help').textContent='';return;}
 if(listPage){clearPortraitPreview();nav();editionState();$('mode-help').textContent='';document.querySelector('.properties').hidden=true;const root=$('paper');root.replaceChildren();const who=actor,view=selected;const active=()=>actor===who&&selected===view&&root.isConnected&&root.firstChild===first;let first; if(view==='comments')commentsList(root,cloud,active);else statisticsList(root,cloud,publishedIssues,active);first=root.firstChild;return;}if(publishedReadOnly){nav();editionState();const paper=$('paper');paper.replaceChildren();readingProof(paper);$('properties').replaceChildren();document.querySelector('.properties').hidden=true;document.querySelector('.add-content').hidden=true;$('edition-actions').hidden=true;for(const id of ['edit-mode','undo','cloud-save','cloud-import','open'])$(id).disabled=true;note('Published edition · read-only. Open the next monthly draft to make changes.');return;}document.querySelector('.add-content').hidden=false;for(const id of ['edit-mode','cloud-save','cloud-import','open'])$(id).disabled=false;clearPortraitPreview();for(const el of document.querySelectorAll('.pages,.canvas-tools,#publication-picker,#management,#edition-actions,#submission-desks'))el.inert=!!authorEditing;nav();editionState();updateChecks();const paper=$('paper'),props=$('properties');paper.replaceChildren();props.replaceChildren();document.querySelector('.properties').hidden=preview||['dashboard','contents','authors','categories','review','release'].includes(selected)||draft.poems.some(p=>p.id===selected);$('edit-mode').setAttribute('aria-pressed',String(!preview));$('preview-mode').setAttribute('aria-pressed',String(preview));$('mode-help').textContent=authorEditing?'Choose Save author details to keep these changes, or Cancel to keep the previous details.':preview?'Read the complete edition in order. Use Edit to make changes.':'';if(preview){readingProof(paper);$('page-name').textContent='Whole edition';return;}const p=draft.poems.find(x=>x.id===selected);const heading=p?(p.kind==='article'?'Article details':'Poem details'):selected==='cover'?(isAnthology(draft)?'Anthology details':'Issue details'):selected==='contents'?'Reading order':'Editorial details';$('properties-heading').textContent=heading;$('page-name').textContent=p?(p.title||'Untitled entry'):selected.charAt(0).toUpperCase()+selected.slice(1);const advanced=node('details');advanced.open=['cover','editorial'].includes(selected);advanced.append(node('summary',selected==='cover'?(isAnthology(draft)?'Edit anthology details':'Edit issue details'):'More details'));props.append(advanced);const pf=form(advanced);
 if(selected==='release'){renderRelease(paper);return;}if(selected==='review'){renderReview(paper);return;}if(selected==='categories'){renderCategories(paper);return;}if(selected==='authors'){renderAuthors(paper);return;}else if(selected==='cover'){
  
  if(draft.theme)paper.append(node('h2',draft.theme));field(pf,draft,'theme','Theme or working title');
  const art=node('div',undefined,'cover-candidate');
  if(draft.issue===defaults.issue&&draft.month===defaults.month&&draft.coverReference===defaults.coverReference){const svg=new DOMParser().parseFromString(coverSvg,'image/svg+xml').documentElement;art.append(document.importNode(svg,true));art.append(node('p','Prepared cover candidate · awaiting editorial review','hint'));}else if(isAnthology(draft)&&draft.coverReference==='assets/editor-covers/toshali-2027-front-v1.webp')art.append(anthologyCover());else art.append(node('p',draft.coverReference?'A cover reference is on file. Upload the finished cover to preview it here.':'No cover selected yet.'));
  if(isAnthology(draft)&&draft.coverReference!=='assets/editor-covers/toshali-2027-front-v1.webp')art.append(button('Use prepared cover candidate',()=>{remember();draft.coverReference='assets/editor-covers/toshali-2027-front-v1.webp';draft.coverChecked=false;changed();render();}));
  paper.prepend(art);props.prepend(node('p',isAnthology(draft)?'Add the selected poems, arrange the anthology, and submit for review. Review the prepared cover candidate with production before publication.':'Upload the complete cover, including the masthead, issue number and date. Check the preview before marking it ready.'));
  if(!isAnthology(draft))pf.append(node('p',publicationLabel(draft)));field(pf,draft,'coverStory','Cover notes',{area:true});const files=node('details');files.append(node('summary','Production file reference'));pf.append(files);const reference=field(files,draft,'coverReference','Cover file reference');
  reference.disabled=!!draft.coverArtwork;art.hidden=!!draft.coverArtwork;
  if(!isAnthology(draft)){
    editImage(paper,{...imageOptions('cover'),label:'Cover image',artwork:draft.coverArtwork,onChange:image=>{
      remember();draft.coverChecked=false;syncApproval('coverChecked');
      draft.coverReference=reference.value='';reference.disabled=!!image;art.hidden=!!image;
      if(image)draft.coverArtwork=image;else{delete draft.coverArtwork;art.replaceChildren(node('p','No cover selected yet.'));}
      changed();
    }});
    paper.append(node('p','Upload the complete cover with lettering. Removing it leaves the cover empty.','hint'));
  }
  check(pf,draft,'coverChecked','Cover lettering, artwork and credits checked');pf.append(button('Done editing',()=>{advanced.open=false;advanced.querySelector('summary').focus();renderCoverTheme();}));
 }else if(selected==='contents'){renderContents(paper);
 }else if(selected==='editorial'){
  paper.append(node('p','FROM THE EDITOR','eyebrow'));
  if(!isAnthology(draft)&&!preview&&!publishedReadOnly){
   paper.append(node('p',draft.editorialGenerated&&!draft.editorialChecked?'Studio generated this draft. Review the text, attribution and translations.':'Write or paste your editorial here, or upload a Word or text file. If left blank, Studio will draft it when you send the issue for review.','hint'));
   paper.append(button('Upload editorial',()=>$('article-import').click()));
  }
  if(preview){
   const title=node('h2',draft.editorialTitle||'Editorial');
   const body=node('div',draft.editorialText||'No editorial text yet.','verse');
   title.lang=body.lang=draft.editorialLanguage;
   paper.append(title,node('p',draft.editorialByline,'byline'),body);
  }else{const f=form(paper);field(f,draft,'editorialTitle','Editorial title',{cls:'title',lang:draft.editorialLanguage});field(f,draft,'editorialByline','Approved byline');const language=selectFilter(f,'editorial-language','Original language',[['or','ଓଡ଼ିଆ'],['hi','हिन्दी'],['en','English']],()=>{remember();draft.editorialLanguage=language.value;draft.editorialChecked=false;changed();render();});language.value=draft.editorialLanguage;field(f,draft,'editorialText','Editorial text',{area:true,lang:draft.editorialLanguage});}
  if(!isAnthology(draft))paper.append(node('p','You can submit in one language. Add the other two versions manually under Translations before final approval, or record an agreed exception.','hint'));
  const editorialChange=fn=>{remember();fn();syncApproval('editorialChecked');changed();};
  if(requiresIssueArt(draft)){
   if(preview)appendEditorialArt(paper,draft,imageOptions('editorial'));
   else editEditorialArt(paper,draft,{...imageOptions('editorial'),change:editorialChange});
  }
  editEditorialPreparation(paper,draft,{change:editorialChange});
  bindTitleChecks('editorial');
  check(pf,draft,'editorialChecked',isAnthology(draft)?'Introduction approved, or omission agreed':'Editorial, byline and translations reviewed');
  if(!isAnthology(draft)){
   const approval=pf.querySelector('[name=editorialChecked]');
   const sync=()=>{approval.disabled=publishedReadOnly||needsEditorial(draft);};
   sync();$('field-editorialText')?.addEventListener('input',sync);
   if(!preview&&!publishedReadOnly)paper.append(button('Continue to issue review',()=>goPage('review')));
  }
  props.append(node('p','Only Ahimanikya can approve an issue for production.'));
 }else if(p){
  const entryNav=node('div',undefined,'actions entry-nav');
 entryNav.append(button('← Articles',()=>goPage('contents')));
 const index=draft.poems.indexOf(p);
 if(index>0)entryNav.append(button('Previous',()=>goPage(draft.poems[index-1].id)));
 if(index+1<draft.poems.length)entryNav.append(button('Next',()=>goPage(draft.poems[index+1].id)));
 entryNav.append(button('Checklist',()=>goPage('review')));
 paper.append(entryNav);
 if(!isAnthology(draft)){
  const type=node('select'),label=node('label','Entry type');
  label.htmlFor=type.id='entry-type';
  type.append(new Option('Poem','poem'),new Option('Article or book review','article'));type.value=p.kind;
  type.onchange=()=>{remember();p.kind=type.value;p.selected=false;changed();render();$('entry-type').focus();};
  paper.append(label,type);
 }
  if(preview){const title=node('h2',p.title),body=node('div',p.text,'verse');title.lang=body.lang=p.language;paper.append(title,proofByline(p),body,node('p',p.credits,'hint'));}else{const f=form(paper);field(f,p,'title',p.kind==='article'?'Article title':'Poem title',{cls:'title',required:true,lang:p.language});const authorBox=node('div',undefined,'entry-author');authorPicker(authorBox,p);f.append(authorBox);const metadata=node('div',undefined,'entry-metadata'),languageBox=node('div'),categoryBox=node('div');languagePicker(languageBox,p);categoryPicker(categoryBox,p);metadata.append(languageBox,categoryBox);f.append(metadata);const verse=field(f,p,'text',p.kind==='article'?'Article text':'Poem text',{area:true,required:true,lang:p.language});verse.spellcheck=false;verse.setAttribute('autocorrect','off');field(pf,p,'credits','Translator / additional credits');}
  bindTitleChecks(p.id);
  field(pf,p,'source','Submission reference or source',{required:true});field(pf,p,'notes','Production notes',{area:true});const list=node('fieldset');list.append(node('legend','Preparation checks'));for(const k of checks)check(list,p,k,labels[k]);pf.append(list);const actions=node('div',undefined,'actions');actions.append(button('Remove entry',()=>{if(!confirm('Remove this entry from this draft? Undo edit can restore it.'))return;remember();draft.poems=draft.poems.filter(x=>x.id!==p.id);selected='contents';changed();render();}));editPreparation(paper,p,{...imageOptions(p.id),change:fn=>{
    if(publishedReadOnly||conflict||!draft.poems.includes(p))throw Error('Reopen this entry before saving.');
    remember();fn();syncApproval('art');changed();
  }});advanced.querySelector('summary').textContent='Credits, source and production notes';
 advanced.append(actions);paper.append(list,advanced);
 const next=draft.poems.slice(index+1).find(x=>contentStatus(x)!=='ready');
 paper.append(button(next?'Next unfinished entry':'Back to checklist',()=>goPage(next?.id||'review')));
 }
}
function anthologyCover(){const box=node('figure');const img=node('img');img.src='assets/editor-covers/toshali-2027-front-v1.webp';img.alt='Toshali Anthology of Poetry 2027 cover candidate: manuscript pages at a window overlooking trees.';img.width=1024;img.height=1536;img.style.width='100%';img.style.maxWidth='420px';img.style.height='auto';box.append(img,node('figcaption','Prepared cover candidate · awaiting publisher and editorial review'));return box;}
function renderCoverTheme(){const paper=$('paper');paper.querySelector('h2')?.remove();if(draft.theme)paper.append(node('h2',draft.theme));}
function reorder(id,delta){remember();move(draft,id,delta);changed();render();}
function download(value,name){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
function checkedDraft(){try{return validate(draft);}catch{note('Use a valid issue number and month and a supported working-copy format before saving.');$('notice').focus();return null;}}
$('download').addEventListener('click',()=>{const d=checkedDraft();if(!d)return;download(d,`kabita-${d.month}-working-copy.json`);note('Saved to a file. You can reopen it here or in the shared workspace.');});
$('open').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>2_000_000)throw Error('Working copy is too large.');const d=validate(JSON.parse(await file.text()));if(d.month!==cloudMonth)throw Error('Open the matching monthly edition or anthology before restoring this backup.');if(publishedReadOnly||conflict||d.issue!==draft.issue||cloudBusy)throw Error('Open the matching editable draft before restoring.');
 if(!confirm('Replace the shared draft with this backup? It will save automatically and return to draft.'))return;
 remember();draft=d;contentsFilters={};selected='contents';changed();render();note('Backup restored. Saving the shared draft.');}catch(err){note(err.message);$('notice').focus();}finally{e.target.value='';}});
function addEntry(kind){if(publishedReadOnly||cloudBusy||conflict)return;if(draft.poems.length>=200){note('An issue supports up to 200 entries.');return;}remember();const p=newEntry(kind);if(isAnthology(draft))p.language='en';draft.poems.push(p);selected=p.id;preview=false;changed();if(sidebarPhone.matches)setSidebar(true);render();focusPage();$('field-title').focus({preventScroll:true});}
$('add').addEventListener('click',()=>addEntry('poem'));
$('undo').addEventListener('click',()=>{if(!history.length)return;draft=JSON.parse(history.pop());if(!['authors','cover','contents','editorial','review','release','categories','comments','statistics','submissions'].includes(selected)&&!draft.poems.some(p=>p.id===selected))selected='contents';changed();render();$('undo').disabled=!history.length;note('Last edit restored.');});
$('edit-mode').addEventListener('click',()=>{preview=false;render();focusPage();});$('preview-mode').addEventListener('click',()=>{preview=true;render();focusPage();});$('width').addEventListener('click',()=>{const phone=$('paper').classList.toggle('phone');$('width').setAttribute('aria-pressed',String(phone));$('width').textContent=phone?'Full width':'Phone width';});
$('handoff').addEventListener('click',()=>{const d=checkedDraft();if(!d)return;const missing=blockers(d,[...authors,...sharedAuthors]);if(missing.length){note('Finish the preparation checks before downloading a release handoff.');$('notice').focus();return;}download({format:'kabita-release-handoff-v1',createdAt:new Date().toISOString(),edition:d,status:'editorial_preparation_only',publicationApproved:false,websiteBuildVerified:false},`kabita-${d.month}-handoff.json`);note('Handoff downloaded. Final website review and Ahimanikya’s approval are still required.');});
window.addEventListener('beforeunload',e=>{if(dirty||authorEditing){e.preventDefault();e.returnValue='';}});
// Shared draft lifecycle: serialized saves, account-scoped session recovery and remote revisions.
let cloud,cloudMonth='',cloudRevision=0,cloudBusy=false,actor='',saving=null,saveTimer,conflict=false,unwatch,epoch=0,pendingRemote,writeInFlight=false;
const cloudSay=text=>$('cloud-status').textContent=text;
function saveState(text){$('save-state').textContent=text;$('device-save-state').textContent=text.startsWith('All changes saved')?'Saved':text.replace(/ · revision \d+/g,'');$('device-save').hidden=!/Not synced|Offline|Not saved/.test(text);}
function keepRecovery(){if(!actor||!cloudMonth||draft.month!==cloudMonth)return;try{saveRecovery(sessionStorage,actor,draft,cloudRevision);}catch{note('Browser recovery storage is unavailable. Keep this tab open until the shared save finishes.');}}
function scheduleSave(){clearTimeout(saveTimer);keepRecovery();if(!actor||!cloudMonth||conflict||draft.month!==cloudMonth){saveState(conflict?'Newer shared revision · saving paused':actor&&cloudMonth?'Open the matching shared issue before saving':'Local changes · sign in to save');return;}if(!navigator.onLine){saveState('Offline · recovery copy kept in this tab; reconnect to sync');return;}saveState('Unsaved changes · saving shortly…');saveTimer=setTimeout(()=>saveShared().catch(()=>{}),1200);}
function remoteUpdate(saved){if(saved.stage==='published'){try{const next=validate(JSON.parse(saved.draftJson));if(next.month!==cloudMonth||next.issue!==saved.issue)throw Error('Shared issue metadata mismatch.');if(dirty)keepRecovery();draft=next;cloudRevision=saved.revision;publishedReadOnly=true;dirty=false;history=[];clearTimeout(saveTimer);render();}catch(e){note(e.message);}return;}if(writeInFlight||saving||cloudBusy){pendingRemote=saved;return;}if(saved.revision<=cloudRevision)return;if(dirty){conflict=true;clearTimeout(saveTimer);saveState('Newer shared revision · your changes are kept');showComparison(draft,saved);return;}try{const next=validate(JSON.parse(saved.draftJson));if(next.month!==cloudMonth||next.issue!==saved.issue)throw Error('Shared issue metadata mismatch.');const page=selected;draft=next;cloudRevision=saved.revision;selected=['authors','cover','contents','editorial','review','release','categories','comments','statistics','submissions'].includes(page)||draft.poems.some(p=>p.id===page)?page:'cover';history=[];render();saveState(`Updated from another device · revision ${cloudRevision}`);}catch(e){note(e.message);}}
async function saveShared(){
 clearTimeout(saveTimer);if(publishedReadOnly)throw Error('Published editions are read-only.');if(saving)return saving;if(!actor||!cloudMonth||draft.month!==cloudMonth)throw Error('Sign in and open this shared issue before saving.');if(conflict)throw Error('Resolve the newer shared revision before saving. Your recovery copy is retained.');if(!dirty)return;
 if(cloudBusy){scheduleSave();return;}if(!navigator.onLine){keepRecovery();saveState('Offline · reconnect to save shared changes');throw Error('You are offline. Your tab recovery copy is retained.');}
 let snapshot;try{snapshot=validate(draft);}catch(e){saveState('Not saved · check issue details');note(e.message);throw e;}const serialized=JSON.stringify(snapshot),generation=epoch;keepRecovery();saveState('Saving shared draft…');
 writeInFlight=true;saving=(async()=>{try{const revision=await cloud.save(snapshot,cloudRevision);if(epoch!==generation)return;cloudRevision=revision;try{dirty=JSON.stringify(validate(draft))!==serialized;}catch{dirty=true;}if(dirty){keepRecovery();saveState('New changes waiting to save…');}else{try{sessionStorage.removeItem(recoveryKey(actor,cloudMonth));}catch{}saveState(`All changes saved · revision ${revision}`);}}catch(e){if(epoch!==generation)return;keepRecovery();if(/Another editor|revision/i.test(e.message)){conflict=true;cloud.load(cloudMonth).then(latest=>{if(latest)showComparison(draft,latest);}).catch(()=>note('Reconnect to compare your saved editions. Your work is kept.'));}saveState(conflict?'Save conflict · recovery copy retained':'Not synced · recovery copy retained');note(e.message||'Unable to save. Reconnect and use Try saving again.');throw e;}finally{writeInFlight=false;saving=null;if(pendingRemote){const latest=pendingRemote;pendingRemote=null;remoteUpdate(latest);}if(dirty&&!conflict&&epoch===generation&&navigator.onLine&&$('save-state').textContent==='New changes waiting to save…')scheduleSave();}})();return saving;
}
async function operation(fn){if(authorBusy){note('Wait for the author details to finish saving.');return;}if(authorEditing){note('Save or cancel the author details before changing publications or signing out.');return;}if(cloudBusy)return;clearTimeout(saveTimer);cloudBusy=true;const controls=[...document.querySelectorAll('button,input,textarea,select')].map(el=>[el,el.disabled]);for(const [el]of controls)el.disabled=true;try{if(saving)await saving;await fn();}catch(err){const message=err.message||'Unable to complete this operation. Your current draft is retained.';cloudSay(message);note(message);$('notice').focus();}finally{for(const [el,disabled]of controls)if(el.isConnected)el.disabled=disabled;cloudBusy=false;if(pendingRemote){const latest=pendingRemote;pendingRemote=null;remoteUpdate(latest);}$('undo').disabled=publishedReadOnly||!history.length;if(publishedReadOnly)render();else if(actor&&cloudMonth){for(const id of ['edit-mode','cloud-save','cloud-import','open'])$(id).disabled=false;}if(dirty&&!conflict&&!publishedReadOnly)scheduleSave();}}
function replaceDraft(next){contentsFilters={};resetDirectory();if(importedArticle)cancelImport();draft=next;selected='contents';history=[];preview=false;$('undo').disabled=true;render();}
async function openIssue(month,{ask=true}={}){
 if(month!=='toshali-2027'&&!/^20\d{2}-(0[1-9]|1[0-2])$/.test(month))throw Error('Use a month such as 2026-11.');
 if(ask&&dirty&&!confirm('Reopen the shared issue? Download a backup first if you need to keep your local changes.'))return;
 try{masterCategories=await cloud.categories();}catch{masterCategories=[];}const saved=await cloud.load(month);const publication=await cloud.publication?.(month);const readOnly=!editableIssue(month,saved,publication);let next=saved?validate(JSON.parse(saved.draftJson)):(month==='toshali-2027'?anthology():month===defaults.month?prepared():null);if(!next)throw Error('Ask production to prepare this month’s issue first.');if(next.month!==month||saved&&next.issue!==saved.issue)throw Error('Shared issue metadata does not match its draft.');
 publishedReadOnly=readOnly;
 if(month!=='toshali-2027')monthlyKey=month;
 let recovered=null;try{recovered=readRecovery(sessionStorage,actor,month);}catch{}unwatch?.();pendingRemote=null;epoch++;cloudMonth=month;cloudRevision=saved?.revision||0;conflict=false;dirty=false;
 if(recovered&&!publishedReadOnly){if(recovered.draft.issue!==next.issue)throw Error('Recovery copy belongs to a different issue. Download it before changing issue details.');if(!ask||confirm('Restore the unsynced recovery copy from this browser tab?')){if(JSON.stringify(recovered.draft)!==JSON.stringify(next)){next=recovered.draft;dirty=true;conflict=recovered.revision!==cloudRevision;}}else{sessionStorage.removeItem(recoveryKey(actor,month));recovered=null;}}
 if(!saved&&isAnthology(next))dirty=true;
 let portraitError=false;
 if(!readOnly&&requiresIssueArt(next)){const session=actor,stamp=epoch;try{await refreshIssueAuthors(next);}catch{portraitError=true;}if(actor!==session||stamp!==epoch)return;}
 replaceDraft(next);if(month!=='toshali-2027')$('cloud-month').value=month;$('cloud-revisions').replaceChildren();
 saveState(conflict?'Recovered local draft · shared version is newer':dirty?'Recovered/prepared changes · waiting to save':`All changes saved`);
 note(conflict?'Your unsynced copy is kept. Download it, then reopen without restoring to compare with the newer shared issue.':recovered?'Recovered unfinished changes from this browser tab.':'');
 cloudSay(portraitError?'Could not load private photographs. Reopen this issue to retry.':'');
 unwatch=cloud.watch?.(month,remoteUpdate,()=>note('Live updates disconnected. Your draft is retained; reconnect before handing off to another device.'));
 if(conflict&&saved)showComparison(next,saved);if(dirty&&!conflict)setTimeout(scheduleSave,0);
}
function showAccount(profile){
 const supplied=profile?.name?.trim();
 const name=actor==='ahimanikya@gmail.com'?'Ahimanikya Satapathy':
  supplied&&!supplied.includes('@')?supplied:'Editor';
 const parts=name.split(/\s+/);
 const initials=[parts[0],...(parts.length>1?[parts.at(-1)]:[])].map(word=>Array.from(word)[0]).join('').toUpperCase();
 $('account-name').textContent=$('account-menu-name').textContent=name;
 $('account-initials').textContent=initials;
 $('account-toggle').setAttribute('aria-label',name+' · Account');
}
function closeAccount(){
 const menu=$('header-account');
 if(menu.open)menu.open=false;
}
document.addEventListener('click',e=>{if(!$('header-account').contains(e.target))closeAccount();});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('header-account').open){closeAccount();$('account-toggle').focus();}
});
$('header-account').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!$('header-account').contains(e.relatedTarget))closeAccount();
});
async function signedIn(who){actor=who;showAccount(cloud.profile?.());loadDirectory(true);$('publication-picker').hidden=false;$('cloud-controls').hidden=false;$('cloud-login').hidden=true;$('header-account').hidden=false;$('cloud-logout').hidden=false;cloudSay('Opening your drafts…');const available=await chooseMonth(cloud,defaults.month);
 availableMonths=available.options;
 await openIssue(available.month,{ask:dirty});if(cloudMonth){$('studio').hidden=false;$('edition-actions').hidden=publishedReadOnly;$('management').hidden=false;$('signin-panel').hidden=true;editionState();cloudSay('');$('find-author').hidden=$('studio-home').hidden=false;showOverview();}}
async function connect(){try{const response=await fetch('runtime-config.json',{cache:'no-store'});if(!response.ok)throw Error('Workspace configuration unavailable.');const config=await response.json();if(!config.editorWorkspace?.enabled)throw Error('Shared editing is not activated. Please contact the administrator.');cloud=await import('./editor-workspace-service.js?v=desk1');await cloud.prepare(config);$('cloud-login').disabled=false;const who=await cloud.resume?.();if(who)await signedIn(who);else cloudSay('Use your approved editorial Google account.');}catch(err){cloudSay(err.message);}}
$('cloud-login').addEventListener('click',()=>operation(async()=>signedIn(await cloud.login())));
$('cloud-month-form').addEventListener('submit',e=>{e.preventDefault();operation(()=>openIssue($('cloud-month').value));});
async function saveNow(){try{await saveShared();}catch(e){note(e.message);$('notice').focus();}}
$('cloud-save').addEventListener('click',saveNow);$('device-save').addEventListener('click',saveNow);
$('cloud-import').addEventListener('click',()=>operation(async()=>{if(!cloudMonth||cloudMonth!==draft.month)throw Error('Open the intended shared issue first.');const incoming=await cloud.selected(cloudMonth),known=new Set(draft.poems.map(p=>p.id)),added=incoming.filter(p=>!known.has(p.id));if(draft.poems.length+added.length>200)throw Error('Import would exceed 200 entries.');const next=validate({...draft,poems:[...draft.poems,...added]});if(added.length){remember();draft=next;selected=added[0].id;changed();render();}cloudSay(`Added ${added.length} selected poems without overwriting existing entries.`);}));
$('cloud-history').addEventListener('click',()=>operation(async()=>{if(!cloudMonth)throw Error('Open a shared issue first.');const rows=await cloud.history(cloudMonth);$('cloud-revisions').replaceChildren(...rows.map(r=>node('li',`Revision ${r.revision} · ${r.updatedBy} · ${r.updatedAt||'Time pending'}`)));}));
function clearPrivateDraft(){closeReview();availableMonths=[];monthlyKey=defaults.month;$('monthly-switch')?.remove();overviewRequest++;$('issue-statistics').replaceChildren();$('overview-stat-status').textContent='';$('find-author').hidden=$('studio-home').hidden=true;$('author-finder')?.remove();$('studio-overview').hidden=true;document.body.classList.remove('overview-open');publishedReadOnly=false;masterCategories=[];sharedAuthors=[];directoryCursor='';directoryLoaded=false;directoryLoading=false;directoryAttempted=false;authorEditing=null;authorBusy=false;$('publication-picker').hidden=true;resetSubmissionLists();comparison=null;$('my-copy').value='';$('shared-copy').value='';$('studio').hidden=true;$('edition-actions').hidden=true;$('management').hidden=true;$('signin-panel').hidden=false;$('reconcile').hidden=true;$('recovery-list').replaceChildren();unwatch?.();unwatch=null;clearTimeout(saveTimer);epoch++;actor='';closeAccount();$('dashboard-drafts')?.remove();$('account-menu-name').textContent='';$('account-toggle').removeAttribute('aria-label');$('account-name').textContent='';$('account-initials').textContent='';cloudMonth='';cloudRevision=0;conflict=false;pendingRemote=null;replaceDraft(prepared());dirty=false;$('cloud-controls').hidden=true;$('cloud-login').hidden=false;$('cloud-logout').hidden=true;$('header-account').hidden=true;$('cloud-revisions').replaceChildren();$('open').value='';cancelImport();saveState('Sign in to save automatically across devices');note('');}
$('cloud-logout').addEventListener('click',()=>operation(async()=>{if(dirty&&!confirm('Sign out and remove this tab’s unsynced recovery copy? Save or download a backup first if needed.'))return;const signedOut=actor;await cloud.close();try{clearRecovery(sessionStorage,signedOut);}catch{}clearPrivateDraft();await connect();}));
window.addEventListener('online',()=>{if(dirty)scheduleSave();});
window.addEventListener('offline',()=>{keepRecovery();saveState(dirty?'Offline · recovery copy kept in this tab':'Offline · last shared revision retained');});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(dirty){keepRecovery();saveShared().catch(()=>{});}}else if(actor&&cloudMonth&&!cloudBusy){cloud.load(cloudMonth).then(s=>{if(s)remoteUpdate(s);}).catch(()=>{});}});
window.addEventListener('pagehide',()=>{closeReview();if(dirty)keepRecovery();});
$('submit-review').addEventListener('submit',e=>{e.preventDefault();if(publishedReadOnly||cloudBusy||authorEditing||authorBusy)return;
 if(preview||selected!=='review'){goPage('review');return;}
 if(draft.reviewRequested){preview=true;render();focusPage();return;}
 const first=entryProblems(draft)[0];if(first){openReviewTask(first);note(first.message);return;}
 operation(async()=>{if(!actor||!cloudMonth||draft.month!==cloudMonth)throw Error('Sign in and open this shared issue before submitting.');if(conflict)throw Error('Resolve the newer shared revision before submitting.');if(draft.reviewRequested&&!dirty){note('This revision is already submitted for review.');return;}const problems=entryProblems(draft);if(problems.length){showProblems(problems);return;}
 const generate=needsEditorial(draft);
 if(generate&&!confirm('Send this issue for review with a Studio draft of the editorial? You can edit it before approval.'))return;
 if(!generate&&issueTasks(draft).length&&!confirm('Send this unfinished edition to Ahimanikya for feedback? You can continue editing. It cannot be approved until the checks are complete.'))return;const snapshot=requestReview(draft);const revision=await cloud.save(snapshot,cloudRevision);draft=snapshot;cloudRevision=revision;dirty=false;history=[];try{sessionStorage.removeItem(recoveryKey(actor,cloudMonth));}catch{}render();saveState('Sent for review · all changes saved');note(generate?'Issue submitted. Open Editorial to review the Studio draft.': 'Your edition is saved for production review. This does not send an email or publish it. You can still edit; further changes return it to draft.');});});
let importedArticle=null;
const importType=node('select'),importLabel=node('label','Import as');
importLabel.htmlFor=importType.id='import-type';
importType.append(new Option('Poem','poem'),new Option('Article or book review','article'),new Option('Editorial','editorial'));
$('import-heading').after(importLabel,importType);
const importDialog=$('import-preview');
function cancelImport(){
 importedArticle=null;
 $('article-import').value='';
 if(importDialog.open)importDialog.close();
 $('import-text').value=$('import-warning').textContent='';
}
function importAction(){
 $('import-confirm').textContent=importType.value==='editorial'
  ?(draft.editorialText.trim()?'Replace editorial text':'Add editorial text')
  :importType.value==='article'?'Add article':'Add poem';
}
importType.addEventListener('change',importAction);
importDialog.addEventListener('cancel',cancelImport);
$('article-import').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 const month=cloudMonth,version=epoch,editorial=selected==='editorial'&&!isAnthology(draft);
 await operation(async()=>{
  cancelImport();
  const {readArticle}=await import('./editor-article-import.mjs');
  const result=await readArticle(file);
  if(month!==cloudMonth||version!==epoch||publishedReadOnly||conflict)throw Error('Reopen the file in the intended draft.');
  importedArticle={...result,name:file.name,month,epoch:version};
 });
 if(!importedArticle||month!==cloudMonth||version!==epoch||publishedReadOnly||conflict)return;
 importType.value=editorial?'editorial':'poem';
 importType.hidden=importLabel.hidden=isAnthology(draft);
 importAction();
 $('import-heading').textContent='Review '+file.name;
 $('import-text').value=importedArticle.text;
 $('import-warning').textContent=importedArticle.warning;
 importDialog.showModal();
 (importType.hidden?$('import-text'):importType).focus();
});
$('import-cancel').addEventListener('click',cancelImport);
$('import-confirm').addEventListener('click',()=>{if(!importedArticle)return;
 if(publishedReadOnly||conflict||cloudBusy||importedArticle.month!==cloudMonth||importedArticle.epoch!==epoch){cancelImport();note('Reopen the file in the intended draft.');return;}
 const kind=isAnthology(draft)?'poem':importType.value;
 if(kind==='editorial'){
  if(draft.editorialText.trim()&&!confirm('Replace this draft’s editorial text? The title and byline will stay. Check any translations again.'))return;
  remember();delete draft.editorialGenerated;draft.editorialText=importedArticle.text;draft.editorialChecked=false;
  cancelImport();changed();goPage('editorial');$('field-editorialText').focus();return;
 }
 if(draft.poems.length>=200){$('import-warning').textContent='This edition already has 200 entries. Cancel and remove an entry before importing.';return;}remember();const p=newEntry(kind);if(isAnthology(draft))p.language='en';p.title=importedArticle.name.replace(/\.[^.]+$/,'');p.text=importedArticle.text;p.source='editor-file:'+importedArticle.name;p.notes=importedArticle.warning;draft.poems.push(p);selected=p.id;preview=false;cancelImport();if(sidebarPhone.matches)setSidebar(true);changed();render();note('Entry added. Choose its author and check the language and text.');$('field-title').focus();});

function showProblems(problems){const notice=$('notice');notice.replaceChildren(node('strong','Please finish these items:'));for(const problem of problems){const row=node('div');row.append(node('span',problem.message+' '),button('Fix this',()=>{preview=false;selected=problem.id||'contents';render();const input=$(problem.field);input?.closest('details')?.setAttribute('open','');(input||$('canvas')).focus();}));notice.append(row);}notice.focus();}
let comparison=null;
function showComparison(mine,saved){const latest=validate(JSON.parse(saved.draftJson));if(latest.month!==cloudMonth||latest.issue!==saved.issue)throw Error('Shared edition details do not match.');comparison={mine:validate(mine),latest,revision:saved.revision};conflict=true;clearTimeout(saveTimer);$('reconcile').hidden=false;const describe=d=>`${publicationLabel(d)}\n${d.reviewRequested?'Sent for review':'Draft'}\n${d.theme}\nCover: ${d.coverReference}\n${d.coverStory}\n\n${d.editorialTitle} — ${d.editorialByline}\n${d.editorialText}\n${JSON.stringify(d.editorialPreparation||{})}\n\n`+d.poems.map((p,i)=>`${i+1}. ${p.title||'Untitled'} — ${p.poet||'Choose author'}\n${p.language}\n${p.text}\n${p.credits}\n${p.notes}`).join('\n\n');$('my-copy').value=describe(comparison.mine);$('shared-copy').value=describe(comparison.latest);saveState('Choose an edition to continue · both copies kept');$('reconcile').focus();}
for(const [id,choice]of [['choose-mine','mine'],['choose-shared','latest']])$(id).addEventListener('click',()=>operation(async()=>{if(!comparison)return;const c=comparison;try{preserveCopy(sessionStorage,actor,c.mine,cloudRevision,'My unfinished edition');preserveCopy(sessionStorage,actor,c.latest,c.revision,'Previously saved edition');}catch{throw Error('This browser cannot keep both copies right now. Nothing has been replaced. Keep this tab open and retry when browser storage is available.');}replaceDraft(c[choice]);cloudRevision=c.revision;conflict=false;dirty=choice==='mine';comparison=null;$('reconcile').hidden=true;try{sessionStorage.removeItem(recoveryKey(actor,cloudMonth));}catch{}if(dirty)scheduleSave();else saveState('Latest saved edition opened');note('Both copies are retained for this browser session.');}));
$('recover-copies').addEventListener('click',()=>{const list=$('recovery-list');list.replaceChildren();try{const copies=listCopies(sessionStorage,actor,cloudMonth);if(!copies.length){list.append(node('p','No other copies in this browser session.'));return;}for(const copy of copies)list.append(button(copy.label+' · '+new Date(copy.at).toLocaleString(),()=>operation(async()=>{const latest=await cloud.load(cloudMonth);if(!latest)throw Error('Connect to the shared edition first.');if(dirty)preserveCopy(sessionStorage,actor,draft,cloudRevision,'Unfinished before recovery');showComparison(copy.draft,latest); })));}catch{note('Unable to read recovery storage. Keep this tab open and download a backup from More options.');}});

connect();

let inboxGeneration=0;
const inboxStates={monthly:{},anthology:{}};
function resetSubmissionLists(){
 inboxGeneration++;$('submission-desks').hidden=true;
 for(const stream of Object.keys(inboxStates)){
  inboxStates[stream]={};$(stream+'-inbox').open=false;
  $(stream+'-inbox-list').replaceChildren();$(stream+'-inbox-status').textContent='';
  $(stream+'-inbox-more').hidden=true;$(stream+'-inbox-refresh').disabled=false;
 }
}
async function loadSubmissions(stream,reset=false){
 const state=inboxStates[stream];if(!actor||state.busy)return;
 const ticket=inboxGeneration;state.busy=true;
 const list=$(stream+'-inbox-list'),status=$(stream+'-inbox-status'),more=$(stream+'-inbox-more'),refresh=$(stream+'-inbox-refresh');
 refresh.disabled=more.disabled=true;status.textContent='Loading received submissions…';
 try{
  const rows=await cloud.submissions(stream,reset?undefined:state.cursor);
  if(ticket!==inboxGeneration)return;
  if(reset){list.replaceChildren();state.count=0;state.cursor=undefined;state.ids=new Set();}
  state.ids??=new Set();
  for(const row of rows){if(state.ids.has(row.id))continue;state.ids.add(row.id);
   const li=node('tr'),name=node('td',row.name),title=node('th',row.title);title.scope='row';
   if(stream==='monthly'){
    const review=button(row.title,()=>openReview({
     id:row.id,month:draft.month,service:cloud.reviewDesk(),
     directory:async()=>{
      const all=[];let cursor;
      do{
       const batch=await cloud.authorEntries(cursor);
       if(ticket!==inboxGeneration||!actor)throw Error('Session changed.');
       all.push(...batch);cursor=batch.length===25?batch.at(-1).id:null;
      }while(cursor);
      return authorDirectory(authors,all,draft.poems);
     },
     refresh:()=>{if(ticket===inboxGeneration&&actor)loadSubmissions(stream,true);}
    }));
    review.className='review-open';title.replaceChildren(review);
   }
   title.lang=['or','hi','en'].includes(row.language)?row.language:'en';li.append(title,name,node('td',({or:'ଓଡ଼ିଆ',hi:'हिन्दी',en:'English'})[row.language]||row.language||'—'),node('td',({received:'Pending',selected:'Selected',declined:'Rejected',deferred:'Next issue',next_issue:'Next issue',shortlisted:'Shortlisted'})[row.reviewStatus]||row.reviewStatus||'Pending'));
   const key=(stream==='anthology'?'anthology-':'submission-')+row.id,added=draft.poems.some(p=>p.id===key),other=stream==='monthly'&&row.reviewStatus==='selected'&&row.issueMonth!==draft.month;
   const add=button(added?'Added':other?'Selected for '+row.issueMonth:row.reviewStatus==='declined'?'Rejected':isAnthology(draft)?'Add to anthology':'Add to this edition',()=>operation(async()=>{
    if(publishedReadOnly||conflict||cloudMonth!==draft.month||(stream==='anthology')!==isAnthology(draft))throw Error('Open the intended editable publication first.');
    const result=await cloud.addSubmission(validate(draft),cloudRevision,row.id,row.reviewRevision);
    draft=result.draft;cloudRevision=result.revision;dirty=false;history=[];selected=key;preview=false;try{sessionStorage.removeItem(recoveryKey(actor,cloudMonth));}catch{}
    render();saveState('All changes saved');cloudSay(result.duplicate?'Already added.':'');await loadSubmissions(stream,true);$('canvas').focus();
   }));add.disabled=added||other||row.reviewStatus==='declined'||publishedReadOnly;const action=node('td');action.append(add);li.append(action);list.append(li);
  }
  state.count=state.ids.size;state.cursor=rows.at(-1)?.id||state.cursor;state.loaded=true;
  more.hidden=rows.length<25;
  status.textContent=state.count?`${state.count} ${state.count===1?'submission':'submissions'}${more.hidden?'':' · more available'}`:'No received submissions yet.';
 }catch(e){if(ticket===inboxGeneration)status.textContent=e.code==='permission-denied'?'This account does not have access to this submission desk.':'Could not load submissions. Check your connection and use Refresh to try again. Existing rows may be out of date.';}
 finally{if(ticket===inboxGeneration){state.busy=false;refresh.disabled=more.disabled=false;}}
}
function syncSubmissionMenu(){
 const active=isAnthology(draft)?'anthology':'monthly';
 for(const stream of Object.keys(inboxStates))$(stream+'-inbox').hidden=stream!==active;
 if(selected==='submissions'&&!preview&&!publishedReadOnly&&!inboxStates[active].loaded)loadSubmissions(active,true);
}

for(const stream of Object.keys(inboxStates)){
 $(stream+'-inbox-refresh').addEventListener('click',()=>loadSubmissions(stream,true));
 $(stream+'-inbox-more').addEventListener('click',()=>loadSubmissions(stream));
}

for(const kind of ['monthly','anthology'])$('publication-'+kind).addEventListener('click',()=>operation(async()=>{
 const key=kind==='anthology'?'toshali-2027':monthlyKey;
 if(key===cloudMonth){showEdition();focusPage();return;}
 if(dirty)throw Error('Wait for All changes saved before switching. If saving is unavailable, keep this tab open and reconnect.');
 await openIssue(key,{ask:false});showEdition();focusPage();
}));

$('add-selected').addEventListener('click',()=>$('cloud-import').click());

function focusPage(){
 const canvas=$('canvas');
 canvas.focus({preventScroll:true});
 canvas.scrollTop=0;
 document.querySelector('.properties').scrollTop=0;
 if(sidebarPhone.matches)window.scrollTo(0,0);
}
function goPage(id){if(authorBusy)return;if(sidebarPhone.matches)setSidebar(true);if(authorEditing&&!confirm('Leave these unsaved author details?'))return;authorEditing=null;selected=id;preview=false;render();focusPage();}
function selectFilter(parent,id,label,options,onChange){const l=node('label',label);l.htmlFor=id;const select=node('select');select.id=id;for(const [value,text] of options){const o=node('option',text);o.value=value;select.append(o);}select.addEventListener('change',onChange);const wrap=node('div');wrap.append(l,select);parent.append(wrap);return select;}

function renderContents(paper){
 paper.append(node('h2',isAnthology(draft)?'Poems':'Poems and articles'));
 progressPanel(paper);
 const tools=node('div',undefined,'actions entry-tools');
 tools.append(button('Add poem',()=>addEntry('poem')));
 if(!isAnthology(draft))tools.append(button('Add article',()=>addEntry('article')));
 tools.append(button('Import Word or text',()=>$('article-import').click()),button('Choose submissions',()=>goPage('submissions')));
 paper.append(tools);
 if(!isAnthology(draft)&&draft.month>='2027-01'){
   const summary=node('p',poemCount(draft)+' of 20 poems · '+(draft.poems.length-poemCount(draft))+' other articles. '+monthlyQuota(draft),'issue-progress');
   paper.append(summary);
 }
 const filters=node('div',undefined,'studio-filters'),label=node('label','Find title or author'),search=node('input');label.htmlFor='contents-search';search.id='contents-search';search.type='search';search.placeholder='Search articles or authors';const wrap=node('div',undefined,'article-search');wrap.append(label,search);
 const tableWrap=node('div',undefined,'article-table-wrap');tableWrap.tabIndex=0;tableWrap.setAttribute('role','region');tableWrap.setAttribute('aria-label','Articles in reading order');const table=node('table',undefined,'article-table'),head=node('thead'),header=node('tr');for(const title of ['#','Title','Author','Type','Language','Review','Actions']){const th=node('th',title);th.scope='col';header.append(th);}head.append(header);const list=node('tbody'),status=node('p',undefined,'article-list-status');table.append(head,list);tableWrap.append(table);status.setAttribute('role','status');
 const reset=button('Clear filters',()=>{
   search.value=kind.value=language.value=stage.value=category.value='';
   draw();search.focus();
 });
 const results=node('div',undefined,'filter-results');
 results.append(status,reset);
 const draw=()=>{
   contentsFilters={query:search.value,kind:kind.value,language:language.value,status:stage.value,category:category.value};
   const count=Object.values(contentsFilters).filter(Boolean).length;
   results.hidden=!count;
   filterPanel.querySelector('summary').textContent=count?'Filters ('+count+')':'Filters';
   list.replaceChildren();const rows=filterContents(draft.poems,{query:search.value,kind:kind.value,language:language.value,status:stage.value,category:category.value.startsWith('value:')?category.value.slice(6):'',uncategorized:category.value==='none'});status.textContent=`${rows.length} of ${draft.poems.length} entries shown.`;if(!rows.length){const row=node('tr'),cell=node('td',draft.poems.length?'No matching articles.':'Use Add Poem to begin.');cell.colSpan=7;row.append(cell);list.append(row);}
 for(const p of rows){const i=draft.poems.indexOf(p),li=node('tr'),titleCell=node('th');titleCell.scope='row';const edit=button(p.title||'Untitled entry',()=>goPage(p.id));edit.setAttribute('aria-label','Edit '+(p.title||'entry '+(i+1)));titleCell.append(edit,node('small',p.preparation?.artwork?'Image supplied':p.preparation?.requestArtwork?'Image requested':p.preparation?.textOnlyReason?'Text only':'No image','image-state'));li.append(node('td',String(i+1)),titleCell,node('td',p.poet||'Choose author'),node('td',p.kind==='article'?'Article':'Poem'),node('td',({or:'ଓଡ଼ିଆ',hi:'हिन्दी',en:'English'})[p.language]||p.language),node('td',({incomplete:'Needs details',checks:'Checks pending',ready:'Ready'})[contentStatus(p)]));const actionCell=node('td'),actions=node('div',undefined,'actions');for(const [title,delta]of [['Move up',-1],['Move down',1]]){const b=button(delta<0?'↑':'↓',()=>{if(publishedReadOnly)return;remember();move(draft,p.id,delta);changed();nav();draw();const controls=[...list.querySelectorAll('button[data-reorder-id]')].filter(el=>el.dataset.reorderId===p.id);(controls.find(el=>el.dataset.direction===String(delta)&&!el.disabled)||controls.find(el=>!el.disabled))?.focus();status.textContent=`${p.title||'Untitled entry'} moved to position ${draft.poems.indexOf(p)+1} of ${draft.poems.length}.`;});b.dataset.reorderId=p.id;b.dataset.direction=String(delta);b.style.minWidth='44px';b.style.minHeight='44px';b.disabled=publishedReadOnly||i+delta<0||i+delta>=draft.poems.length;b.setAttribute('aria-label',title+' '+(p.title||'entry '+(i+1)));b.title=title;actions.append(b);}actionCell.append(actions);li.append(actionCell);list.append(li);}};
 const kind=selectFilter(filters,'contents-kind','Type',[['','All types'],['poem','Poems'],['article','Articles']],draw),language=selectFilter(filters,'contents-language','Language',[['','All languages'],['or','ଓଡ଼ିଆ'],['hi','हिन्दी'],['en','English']],draw),stage=selectFilter(filters,'contents-status','Review needs',[['','All entries'],['incomplete','Needs details'],['checks','Checks pending'],['ready','Checks complete']],draw);
 const category=selectFilter(filters,'contents-category','Category',[['','All categories'],['none','No category'],...contentCategories(draft.poems).map(name=>['value:'+name,name])],draw);
 search.addEventListener('input',draw);const filterPanel=node('details',undefined,'article-filters');filterPanel.append(node('summary','Filters'),filters);
 search.value=contentsFilters.query||'';
 for(const [select,key] of [[kind,'kind'],[language,'language'],[stage,'status'],[category,'category']]){
   select.value=contentsFilters[key]||'';
   if(select.selectedIndex<0)select.selectedIndex=0;
 }
 paper.append(wrap,filterPanel,results,tableWrap);draw();
}
async function loadDirectory(reset=false){if(directoryLoading||!actor)return;directoryLoading=true;directoryAttempted=true;const who=actor;try{const rows=await cloud.authorEntries(reset?undefined:directoryCursor);if(actor!==who)return;if(reset)sharedAuthors=[];const map=new Map(sharedAuthors.map(a=>[a.id,a]));for(const row of rows)map.set(row.id,row);sharedAuthors=[...map.values()];directoryCursor=rows.length===25?rows.at(-1).id:'';directoryLoaded=true;if(selected==='authors'&&!authorEditing)render();}catch{if(actor===who)note('Shared author details could not load. Published authors remain available. Use Refresh shared authors to retry.');}finally{if(actor===who)directoryLoading=false;}}
const directoryIndex={mode:'first',letter:'',script:'latin'};
let directoryQuery='', directoryFilter='all', directoryId='', directoryPage=0, directoryReturn='';
function resetDirectory(){
 Object.assign(directoryIndex,{mode:'first',letter:'',script:'latin'});
 directoryQuery='';directoryFilter='all';directoryId='';directoryPage=0;directoryReturn='';
}
function visitAuthor(p){
 resetDirectory();directoryId=p.authorId;directoryReturn=p.id;goPage('authors');
 $('directory-profile')?.focus();
}
$('find-author').addEventListener('click',openFinder);
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k'&&!$('find-author').hidden&&!document.querySelector('dialog[open]')){
  e.preventDefault();openFinder();
 }
});
function openFinder(){
 if(!actor||authorBusy||$('author-finder'))return;
 const dialog=node('dialog'),heading=node('h2','Find an author'),search=node('input');
 dialog.id='author-finder';heading.id='finder-heading';dialog.setAttribute('aria-labelledby',heading.id);
 const bar=node('div',undefined,'finder-bar');
 bar.append(heading,button('Close',()=>dialog.close()));
 search.type='search';search.placeholder='Name or author ID';search.setAttribute('aria-label',search.placeholder);
 const all=authorDirectory(authors,sharedAuthors,draft.poems);
 const index=nameIndex(all,a=>a.name),state={mode:'first',letter:'',script:'latin'};
 const strip=node('div'),status=node('p'),list=node('div',undefined,'finder-list');
 status.setAttribute('role','status');
 dialog.append(bar,search,strip,status,list);
 dialog.addEventListener('close',()=>dialog.remove());
 document.body.append(dialog);
 function open(a){
  if(authorBusy||authorEditing&&!confirm('Leave these unsaved author details?'))return;
  const back=document.body.classList.contains('overview-open')?'overview':selected;
  dialog.close();authorEditing=null;resetDirectory();directoryId=a.id;
  if(back!=='authors')directoryReturn=back;
  showEdition();goPage('authors');$('directory-profile')?.focus();
 }
 function draw(){
  const rows=index.indexed(state,filterAuthors(all,search.value,'all'));
  status.textContent=(rows.length?rows.length+' '+(rows.length===1?'match':'matches')+' · ↑ ↓ to move, Enter to open':'No matches. Try another spelling or select All.')+(directoryCursor?' · More shared profiles in Authors':'');
  list.replaceChildren();list.scrollTop=0;
  for(const a of rows){
   const b=button('',()=>open(a));
   if(a.photo){const img=node('img');img.alt='';img.loading='lazy';img.src=a.photo;b.append(img);}
   b.append(node('span',a.name),node('small',a.id.startsWith('writer-')?'#'+a.id.slice(7):'New'));
   list.append(b);
  }
 }
 mountIndex(strip,index,state,draw);
 search.oninput=draw;
 dialog.onkeydown=e=>{
  if(e.isComposing||e.target!==search&&!list.contains(e.target))return;
  if(e.key==='Enter'&&e.target===search){e.preventDefault();list.firstElementChild?.click();}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   const next=e.target===search?(e.key==='ArrowDown'?list.firstElementChild:list.lastElementChild):
    e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling;
   (next||search).focus();
  }
 };
 draw();dialog.showModal();search.focus();
}

function renderAuthors(paper){
 if(authorEditing){renderAuthorForm(paper);return;}
 const all=authorDirectory(authors,sharedAuthors,draft.poems);
 const work=new Map();
 for(const p of draft.poems)if(p.authorId){
  if(!work.has(p.authorId))work.set(p.authorId,[]);
  work.get(p.authorId).push(p);
 }
 const top=node('div',undefined,'directory-head'),toolbar=node('div',undefined,'author-toolbar');
 const search=node('input'),label=node('label','Find an author');
 label.htmlFor=search.id='directory-search';label.className='visually-hidden';
 search.type='search';search.placeholder='Search name, script or profile number';search.value=directoryQuery;
 top.append(node('h2','Authors'),button('Add author',()=>{
  authorEditing={id:'new-'+crypto.randomUUID(),name:'',bio:'',revision:0};render();$('directory-name').focus();
 }));
 if(directoryReturn)top.append(button(directoryReturn==='overview'?'Back to dashboard':draft.poems.some(p=>p.id===directoryReturn)?'Back to entry':'Back to previous page',()=>{
  const target=directoryReturn;directoryReturn='';
  if(target==='overview')showOverview();else goPage(target);
 }));
 toolbar.append(label,search);
 const filter=selectFilter(toolbar,'directory-filter','Show',[['all','All authors'],['draft','In this draft'],['published','Published profiles'],['new','New authors']],()=>{
  directoryFilter=filter.value;directoryId='';directoryPage=0;draw();
 });
 filter.value=directoryFilter;
 toolbar.append(button('Clear',()=>{directoryIndex.letter='';redrawIndex();search.value=directoryQuery=directoryId='';filter.value=directoryFilter='all';directoryPage=0;draw();search.focus();}));
 const count=node('p',undefined,'author-count');count.setAttribute('role','status');
 const grid=node('div',undefined,'directory-grid'),side=node('div'),list=node('div',undefined,'directory-list'),pager=node('div',undefined,'directory-pager');
 const profile=node('section',undefined,'directory-profile');profile.id='directory-profile';profile.tabIndex=-1;profile.setAttribute('aria-label','Author details');
 side.append(list,pager);grid.append(side,profile);
 const footer=node('div',undefined,'actions');footer.append(button('Refresh authors',()=>loadDirectory(true)));
 if(directoryCursor)footer.append(button('Load more shared authors',()=>loadDirectory()));
 const strip=node('div'),index=nameIndex(all,a=>a.name);
 const redrawIndex=mountIndex(strip,index,directoryIndex,()=>{directoryPage=0;directoryId='';draw();});
 paper.append(top,toolbar,strip,count,grid,footer);
 const size=10;
 function view(a){
  profile.replaceChildren();profile.hidden=!a;if(!a)return;
  const published=a.id.startsWith('writer-'),entries=work.get(a.id)||[];
  const head=node('div',undefined,'directory-person');
  if(a.photo&&/^assets\/[\w./-]+$/.test(a.photo)&&!a.photo.includes('..')){
   const photo=node('img');photo.alt='';photo.width=64;photo.height=64;photo.src=a.photo;photo.onerror=()=>photo.remove();head.append(photo);
  }
  const info=node('div');info.append(node('h3',a.name||'Unnamed author'),node('small',published?'Published profile · #'+a.id.slice(7):'New author · '+a.id.slice(-6)));
  head.append(info);profile.append(head);
  const actions=node('div',undefined,'actions');actions.append(button('Edit details',()=>{authorEditing={...a};render();$('directory-name').focus();}));
  if(published){
   const link=node('a','View published profile ↗');
   link.href=/^[a-z0-9-]+\.html$/.test(a.url||'')?a.url:'poet-'+a.id.slice(7)+'.html';link.target='_blank';link.rel='noopener';actions.append(link);
  }
  profile.append(actions);
  if(a.portrait)profile.append(node('p','Private photograph on file. Open Edit details to review it.','hint'));
  profile.append(node('h4','In this draft · '+entries.length));
  for(const p of entries)profile.append(button(p.title||'Untitled entry',()=>goPage(p.id)));
  const add=node('div',undefined,'actions');
  for(const kind of isAnthology(draft)?['poem']:['poem','article']){
   add.append(button(kind==='poem'?'Add poem':'Add article',()=>{
    if(publishedReadOnly||cloudBusy||conflict)return;
    if(draft.poems.length>=200){note('This draft supports up to 200 entries.');return;}
    remember();const entry={...newEntry(kind),language:isAnthology(draft)?'en':'or',authorId:a.id,poet:a.name,authorBio:a.bio||''};
    draft.poems.push(entry);changed();goPage(entry.id);$('field-title').focus();
   }));
  }
  profile.append(add,node('h4','Biography'),node('p',a.bio||'No biography saved yet.','directory-bio'));
 }
 function draw(){
  const rows=index.indexed(directoryIndex,filterAuthors(all,directoryQuery,directoryFilter,work));
  const match=rows.findIndex(a=>a.id===directoryId);
  if(match>=0)directoryPage=Math.floor(match/size);
  const pages=Math.ceil(rows.length/size);
  directoryPage=Math.max(0,Math.min(directoryPage,pages-1));
  const start=directoryPage*size,visible=rows.slice(start,start+size);
  const current=rows[match]||visible[0];directoryId=current?.id||'';
  list.replaceChildren();pager.replaceChildren();
  count.textContent=rows.length?'Showing '+(start+1)+'–'+(start+visible.length)+' of '+rows.length+(directoryCursor?' · More shared profiles available below':''):'No matches. Try another spelling or clear the filters.';
  for(const a of visible){
   const pick=button('',()=>{directoryId=a.id;draw();profile.focus();});
   pick.setAttribute('aria-pressed',String(a===current));pick.setAttribute('aria-controls',profile.id);
   pick.append(node('strong',indexLabel(a.name||'',directoryIndex.mode)||'Unnamed author'),node('small',(a.id.startsWith('writer-')?'#'+a.id.slice(7):'New · '+a.id.slice(-6))+(work.has(a.id)?' · '+work.get(a.id).length+' in draft':'')));
   list.append(pick);
  }
  if(pages>1){
   const step=delta=>{directoryId='';directoryPage+=delta;draw();list.querySelector('button')?.focus();};
   const prev=button('Previous',()=>step(-1)),next=button('Next',()=>step(1));
   prev.disabled=!directoryPage;next.disabled=directoryPage+1>=pages;pager.append(prev,node('span',(directoryPage+1)+' / '+pages),next);
  }
  view(current);
 }
 search.addEventListener('input',()=>{directoryQuery=search.value;directoryPage=0;directoryId='';draw();});
 search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();profile.focus();}});
 draw();if(!directoryLoaded&&!directoryLoading&&!directoryAttempted)setTimeout(()=>loadDirectory(true),0);
}
function renderAuthorForm(paper){
 const form=node('form');form.method='post';form.action='#';
 for(const [id,title,key,area,max] of [['directory-name','Author name','name',false,120],['directory-bio','Biography','bio',true,5000]]){const label=node('label',title);label.htmlFor=id;const input=node(area?'textarea':'input');input.id=id;input.value=authorEditing[key]||'';input.maxLength=max;input.required=!area;input.addEventListener('input',()=>authorEditing[key]=input.value);form.append(label,input);}
 const photoGroup=node('fieldset');photoGroup.append(node('legend','Author photograph · optional'));
 const photoLabel=node('label','Choose or replace photograph');photoLabel.htmlFor='directory-photo';const file=node('input');file.type='file';file.id='directory-photo';file.name='portrait';file.accept='image/jpeg,image/png,image/webp';
 const help=node('p','JPEG, PNG or WebP, up to 5 MB. iPhone HEIC photos need a JPEG export. Originals stay private and are retained; a replacement does not erase earlier photos.','hint');help.id='portrait-help';file.setAttribute('aria-describedby',help.id);
 const picture=node('img');picture.alt='Selected author photograph for review';picture.hidden=true;picture.style.maxWidth='180px';picture.style.maxHeight='240px';picture.style.objectFit='contain';
 const creditLabel=node('label','Photo source / photographer credit');creditLabel.htmlFor='portrait-credit';const credit=node('input');credit.id='portrait-credit';credit.name='portrait-credit';credit.maxLength=300;credit.value=authorEditing.portrait?.credit||'';credit.disabled=true;
 const permissionLabel=node('label',undefined,'choice'),permission=node('input');permission.type='checkbox';permission.name='portrait-permission';permission.disabled=true;permissionLabel.append(permission,document.createTextNode('I have permission to supply this photograph for editorial use.'));
 let chosen=null,selection=0,decoding=false;const status=node('p');status.setAttribute('role','status');
 const showBlob=blob=>{clearPortraitPreview();portraitURL=URL.createObjectURL(blob);picture.src=portraitURL;picture.hidden=false;};
 if(authorEditing.portrait)photoGroup.append(node('p','A private photograph is saved.'),button('View saved photograph',async()=>{const editing=authorEditing,ticket=selection;try{const blob=await cloud.portraitBlob(editing.id,editing.portrait);if(authorEditing===editing&&ticket===selection)showBlob(blob);}catch{status.textContent='The saved photograph could not load. Try again when connected.';}}));
 file.addEventListener('change',async()=>{const ticket=++selection;chosen=null;permission.checked=false;credit.required=permission.required=false;credit.disabled=permission.disabled=true;picture.hidden=true;clearPortraitPreview();if(!file.files[0])return;decoding=true;try{const candidate=validatePortraitFile(file.files[0]);const bitmap=await createImageBitmap(candidate);const valid=bitmap.width>0&&bitmap.height>0&&bitmap.width*bitmap.height<=40000000;bitmap.close();if(!valid)throw Error('Choose a photograph no larger than 40 megapixels.');if(ticket!==selection)return;chosen=candidate;credit.disabled=permission.disabled=false;credit.required=permission.required=true;showBlob(candidate);status.textContent='Photograph ready. Add its credit and permission, then Save author details.';}catch(e){if(ticket!==selection)return;file.value='';status.textContent=e.message||'This file could not be opened as a photograph.';}finally{if(ticket===selection)decoding=false;}});
 photoGroup.append(photoLabel,file,help,picture,creditLabel,credit,permissionLabel);form.append(photoGroup);
 const save=node('button','Save author details');save.type='submit';form.append(save,button('Cancel',()=>{if(authorBusy)return;selection++;authorEditing=null;render();}),status);
 form.addEventListener('submit',async e=>{e.preventDefault();if(authorBusy)return;if(decoding){status.textContent='Please wait while the photograph is checked.';return;}let value;try{value=validateAuthor(authorEditing);if(chosen&&(!credit.value.trim()||!permission.checked))throw Error('Add the photo credit and confirm permission.');}catch(e){status.textContent=e.message;return;}const who=actor;authorBusy=true;form.inert=true;save.disabled=true;status.textContent=chosen?'Uploading private photograph…':'Saving author details…';try{if(chosen){value.portrait=await cloud.uploadPortrait(value.id,chosen,credit.value.trim());authorEditing.portrait=value.portrait;chosen=null;}const result=await cloud.saveAuthor(value,authorEditing.revision||0);if(actor!==who)return;sharedAuthors=sharedAuthors.filter(a=>a.id!==result.id).concat(result);resetDirectory();directoryId=value.id;authorEditing=null;render();note('Author details saved for reuse. Existing poem credits and public profiles were preserved.');}catch(e){status.textContent=e.message||'Author details could not save. Keep this form open and try again.';}finally{if(actor===who){authorBusy=false;form.inert=false;save.disabled=false;}}});paper.append(form);
}

render();

let overviewRequest=0;
function showEdition(){if(sidebarPhone.matches)setSidebar(true);document.body.classList.remove('overview-open');$('studio-overview').hidden=true;}
function renderDraftLinks(){
 $('dashboard-drafts')?.remove();
 const drafts=availableMonths.filter(x=>!x.readOnly);
 if(!drafts.length)return;
 const section=node('section',undefined,'dashboard-drafts');section.id='dashboard-drafts';
 section.append(node('h2','Continue editing'));
 const actions=node('div',undefined,'actions');
 for(const row of drafts){
  const open=button(monthName(row.month)+' · Issue '+row.issue,()=>operation(async()=>{
   if(row.month!==cloudMonth){
    if(dirty||conflict)throw Error('Resolve unsaved changes before switching months.');
    await openIssue(row.month,{ask:false});
   }
   showEdition();goPage('contents');
  }));
  actions.append(open);
 }
 section.append(actions);$('overview-monthly').parentElement.after(section);
}
function showOverview(){renderDraftLinks();if(authorEditing){note('Save or cancel the author details first.');return;}document.body.classList.add('overview-open');$('studio-overview').hidden=false;$('studio-overview').focus({preventScroll:true});window.scrollTo(0,0);loadOverviewStats();}
$('studio-home').addEventListener('click',showOverview);
$('overview-monthly').addEventListener('click',()=>$('publication-monthly').click());
$('overview-anthology').addEventListener('click',()=>$('publication-anthology').click());
$('overview-refresh').addEventListener('click',loadOverviewStats);
const statisticsRange=node('select');statisticsRange.setAttribute('aria-label','Statistics period');for(const [value,label]of [['7','Last 7 days'],['28','Last 28 days'],['all','Since collection began']]){const option=node('option',label);option.value=value;statisticsRange.append(option);}statisticsRange.value='28';$('overview-refresh').before(statisticsRange);statisticsRange.addEventListener('change',loadOverviewStats);
const sidebarPhone=matchMedia('(max-width:650px)');
let sidebarCollapsed=sidebarPhone.matches;
function setSidebar(collapsed){sidebarCollapsed=collapsed;const mobile=sidebarPhone.matches;$('editor-sidebar').hidden=mobile&&collapsed;$('studio').classList.toggle('sidebar-collapsed',mobile&&collapsed);$('studio').classList.toggle('sidebar-rail',!mobile&&collapsed);const label=collapsed?'Expand navigation':'Collapse navigation';$('sidebar-toggle').setAttribute('aria-expanded',String(!collapsed));$('sidebar-toggle').setAttribute('aria-label',label);$('sidebar-toggle').title=label;}
$('sidebar-toggle').addEventListener('click',()=>{
 setSidebar(!sidebarCollapsed);
 if(sidebarPhone.matches)window.scrollTo(0,0);
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&sidebarPhone.matches&&!sidebarCollapsed&&!$('studio').hidden&&$('studio-overview').hidden&&!document.querySelector('dialog[open]')&&$('editor-sidebar').contains(event.target)){
  setSidebar(true);$('sidebar-toggle').focus();
 }
});
sidebarPhone.addEventListener('change',()=>setSidebar(sidebarPhone.matches));
async function loadOverviewStats(){
 const request=++overviewRequest,who=actor;if(!who)return;
 $('overview-stat-status').textContent='Loading statistics…';$('overview-refresh').disabled=true;renderIssueStats(null);
 try{const report=await cloud.statistics(statisticsRange.value);if(request!==overviewRequest||actor!==who)return;
 statisticsRange.disabled=report.consentLimited===true;if(report.consentLimited)statisticsRange.value='28';
 $('overview-stat-status').textContent=report.available?reportDescription(report):(report.message||'Statistics are unavailable. Try refreshing later.');renderIssueStats(report);
 }catch{if(request===overviewRequest&&actor===who)$('overview-stat-status').textContent='Statistics are unavailable. Try refreshing later.';}
 finally{if(request===overviewRequest)$('overview-refresh').disabled=false;}
}
function renderIssueStats(report){
 const box=$('issue-statistics');box.replaceChildren();const table=node('table'),caption=node('caption','Published issues · read-only');table.append(caption);
 const head=node('thead'),tr=node('tr');for(const label of ['Issue','Total edition views','Share / copy actions']){const th=node('th',label);th.scope='col';tr.append(th);}head.append(tr);table.append(head);const body=node('tbody');
 for(const issue of [...publishedIssues].sort((a,b)=>b.number-a.number)){
 const totals=issueStatistics(issue,report);const row=node('tr'),cell=node('th');cell.scope='row';const link=node('a',`${issue.month} ${issue.year} · Issue ${issue.number}`);link.href=`issue-${issue.number}.html`;link.target='_blank';link.rel='noopener';cell.append(link);
 if(issue.number===50&&report?.available&&!report.consentLimited&&(!report.period||report.period.slice(0,10)<='2026-12-31')){
  cell.append(node('div','Partial data · tracking began 31 Dec 2026','hint'));
 }
 row.append(cell,node('td',totals.visits===null?'Unavailable':totals.visits===0?'No recorded views':String(totals.visits)),node('td',totals.shares===null?'Unavailable':String(totals.shares)));body.append(row);
 }table.append(body);box.append(table);appendAudienceSummary(box,report);
}

setSidebar(sidebarCollapsed);

// The tour describes live tools. Only explicit navigation opens a workspace page.
function setupStudioGuide(){
 const dialog=$('studio-guide'), steps=[...$('guide-steps').querySelectorAll('details')];
 const scroll=dialog.querySelector('.guide-scroll');
 let step=-1;
 const returnToTour=button('Continue tour',()=>show(step));
 returnToTour.className='tour-return';
 returnToTour.hidden=true;
 $('canvas').prepend(returnToTour);
 const show=(index=-1)=>{
  closeAccount();
  step=index;
  if(index<0)returnToTour.hidden=true;
  const touring=index>=0;
  $('guide-index').hidden=$('guide-recovery').hidden=touring;
  $('guide-progress').hidden=$('guide-controls').hidden=!touring;
  dialog.classList.toggle('touring',touring);
  $('guide-back').disabled=index<=0;
  $('guide-next').textContent=index===steps.length-1?'Finish tour':'Next';
  $('guide-position').textContent=touring?'Step '+(index+1)+' of '+steps.length:'';
  $('guide-meter').max=steps.length;
  $('guide-meter').value=index+1;
  steps.forEach((item,i)=>{
   item.hidden=touring&&i!==index;
   item.open=i===index;
   item.querySelector('summary').inert=touring;
   const page=item.dataset.page;
   const jump=item.querySelector('button');
   jump.hidden=!actor||$('studio').hidden||page==='release'&&actor!=='ahimanikya@gmail.com'
    ||page!=='home'&&(publishedReadOnly||isAnthology(draft)||!$('studio-overview').hidden);
   item.querySelector('.guide-notice').textContent='';
  });
  if(!dialog.open)dialog.showModal();
  scroll.scrollTop=0;
  const heading=touring?$('guide-progress'):$('guide-title');
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
 };
 steps.forEach((item,i)=>{
  const message=node('p','','guide-notice');
  message.setAttribute('role','status');
  const jump=button(item.dataset.action,()=>{
   if(!actor||cloudBusy||authorBusy||authorEditing||dirty||saving||conflict||comparison){
    message.textContent='Finish editing and wait for Saved before opening another screen. You can keep reading the guide.';
    return;
   }
   const page=item.dataset.page;
   if(page!=='home'&&(publishedReadOnly||isAnthology(draft)||!$('studio-overview').hidden))return;
   if(page==='release'&&actor!=='ahimanikya@gmail.com')return;
   if([...document.querySelectorAll('.studio-image input[type=file]')].some(input=>input.files?.length)){
    message.textContent='Attach the selected image or cancel the selection first.';
    return;
   }
   dialog.close();
   if(page==='home'){
    if(step>=0){
     step=1;
     returnToTour.hidden=false;
     returnToTour.textContent='Continue tour · 2 of '+steps.length;
    }
    showOverview();return;
   }
   if(page==='proof'){preview=true;render();focusPage();}
   else goPage(page);
   returnToTour.hidden=step<0;
   returnToTour.textContent='Continue tour · '+(i+1)+' of '+steps.length;
  });
  item.append(jump,message);
 });
 const finish=()=>{
  step=-1;returnToTour.hidden=true;dialog.close();
 };
 $('guide-close').onclick=finish;
 dialog.addEventListener('cancel',finish);
 $('guide-all').onclick=()=>{returnToTour.hidden=true;show();};
 $('guide-start').onclick=()=>show(0);
 $('guide-back').onclick=()=>show(step-1);
 $('guide-next').onclick=()=>step===steps.length-1?finish():show(step+1);
 for(const trigger of document.querySelectorAll('[data-guide],[data-tour]')){
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls',dialog.id);
  trigger.onclick=()=>show(trigger.hasAttribute('data-tour')?0:-1);
 }
 $('cloud-logout').addEventListener('click',finish);
}
setupStudioGuide();
