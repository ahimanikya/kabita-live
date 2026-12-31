import {monthlyQuota} from './editor-months.mjs';
import {validateArtwork,validatePreparation,preparationGaps,validateEditorialPreparation,editorialGaps} from './editor-preparation.mjs?v=visual1';
export const checks=['selected','rights','proofread','profile','art'];
export const blank=()=>({format:'kabita-edition-draft-v2',issue:49,month:'2026-11',theme:'',reviewRequested:false,editorialLanguage:'or',editorialTitle:'Editorial',editorialByline:'',editorialText:'',coverReference:'',coverStory:'',coverChecked:false,editorialChecked:false,categories:[],poems:[]});
export const anthology=()=>({...blank(),format:'kabita-anthology-draft-v1',issue:2027,month:'toshali-2027',theme:'Toshali Anthology of Poetry 2027',editorialTitle:'Introduction',coverReference:'assets/editor-covers/toshali-2027-front-v1.webp',coverStory:'A quiet window and manuscript pages: a gathering of poetic voices. Prepared cover candidate; publisher and editorial review pending.'});
export const isAnthology=d=>d?.format==='kabita-anthology-draft-v1';
export function validate(d){
 if(!d||!['kabita-edition-draft-v1','kabita-edition-draft-v2','kabita-anthology-draft-v1'].includes(d.format)||!Number.isInteger(d.issue)||d.issue<49||d.issue>9999||!(isAnthology(d)?d.month==='toshali-2027'&&d.issue===2027:/^20\d{2}-(0[1-9]|1[0-2])$/.test(d.month))||!Array.isArray(d.poems)||d.poems.length>200)throw Error('This is not a supported edition working copy.');
 const out=isAnthology(d)?anthology():blank();out.issue=d.issue;out.month=d.month;if(d.reviewRequested!==undefined&&typeof d.reviewRequested!=='boolean')throw Error('Invalid review request.');out.reviewRequested=d.reviewRequested??false;
 for(const k of ['theme','editorialTitle','editorialByline','editorialText','coverReference','coverStory']){if(typeof d[k]!=='string'||d[k].length>30000)throw Error('Invalid edition text.');out[k]=d[k];}
 for(const k of ['coverChecked','editorialChecked']){if(typeof d[k]!=='boolean')throw Error('Invalid edition check.');out[k]=d[k];}
 if(!['or','hi','en'].includes(d.editorialLanguage??'or'))throw Error('Invalid editorial language.');out.editorialLanguage=d.editorialLanguage??'or';
 if(d.coverArtwork!==undefined){
   out.coverArtwork=validateArtwork(d.coverArtwork);
   if(out.coverReference||!out.coverArtwork.path.startsWith('editor-artwork/'+out.month+'/cover/'))throw Error('The cover must belong to this edition only.');
 }
 if(!isAnthology(d)&&d.editorialGenerated===true&&out.editorialText.trim())out.editorialGenerated=true;
 if(d.editorialPreparation!==undefined)out.editorialPreparation=validateEditorialPreparation(d.editorialPreparation);
 for(const [slot,image] of Object.entries(out.editorialPreparation?.illustrations||{})){
  if(isAnthology(out)||!image.path.startsWith('editor-artwork/'+out.month+'/'+slot+'/'))throw Error('Editorial image belongs to another slot or edition.');
 }
 out.categories=normalizeCategories(d.categories??[]);const ids=new Set();out.poems=d.poems.map(p=>{if(!p||typeof p.id!=='string'||!/^[\w-]{1,80}$/.test(p.id)||ids.has(p.id)||!['or','hi','en'].includes(p.language))throw Error('Invalid or duplicate poem identity.');ids.add(p.id);const q={id:p.id,language:p.language,kind:p.kind??'poem',authorId:p.authorId??'',authorBio:p.authorBio??'',category:normalizeCategory(p.category??'')};if(!['poem','article'].includes(q.kind)||typeof q.authorId!=='string'||!/^($|writer-[0-9]+|new-[\w-]{1,70})$/.test(q.authorId)||typeof q.authorBio!=='string'||q.authorBio.length>5000)throw Error('Invalid author or content type.');for(const k of ['title','poet','text','source','credits','notes']){if(typeof p[k]!=='string'||p[k].length>30000)throw Error('An entry is missing its title, author, text or source.');q[k]=p[k];}for(const k of checks){if(typeof p[k]!=='boolean')throw Error('Invalid poem check.');q[k]=p[k];}if(p.translations!==undefined){if(typeof p.translations!=='boolean')throw Error('Invalid legacy poem check.');q.translations=p.translations;}if(p.preparation!==undefined)q.preparation=validatePreparation(p.preparation);if(q.preparation?.artwork&&(!q.preparation.artwork.path.startsWith('editor-artwork/'+out.month+'/'+q.id+'/')||q.id==='cover'))throw Error('Image belongs to another entry or edition.');
 if(/^editorial-[123]$/.test(q.id))throw Error('This entry ID is reserved for editorial illustrations.');
 if(p.portraitException!==undefined){
  if(typeof p.portraitException!=='string'||p.portraitException.length>1000)throw Error('Invalid portrait exception.');
  if(p.portraitException&&q.authorId)q.portraitException=p.portraitException;
 }
 return q;});
 for(const c of titleChecks(out)){
  const source=c.owner===out?d:d.poems[out.poems.indexOf(c.owner)];
  if(c.flag&&source[c.key]===c.title)c.owner[c.key]=c.title;
 }
 return out;
}
export function blockers(d,directory){return preparationTasks(d,directory).map(t=>t.message);}
export function move(d,id,delta){const i=d.poems.findIndex(p=>p.id===id),j=i+delta;if(i>=0&&j>=0&&j<d.poems.length)[d.poems[i],d.poems[j]]=[d.poems[j],d.poems[i]];return d;}

export function newEntry(kind='poem',id=crypto.randomUUID()){if(!['poem','article'].includes(kind))throw Error('Invalid content type');return {id,kind,category:'',authorId:'',authorBio:'',language:'or',title:'',poet:'',text:'',source:`editor-entered:${id}`,credits:'',notes:'',...Object.fromEntries(checks.map(k=>[k,false]))};}
// Draft only the selected original language locally. Only the selected issue's public-facing
// titles and bylines are used. Private notes and manuscript text stay out.
const editorialTitles={or:'ସମ୍ପାଦକୀୟ',hi:'संपादकीय',en:'Editorial'};
const printable=value=>value.trim().replace(/\s+/g,' ').slice(0,180);
function openingNote(d,language){
 const poems=d.poems.filter(p=>p.kind==='poem');
 const entries=poems.length?poems:d.poems;
 const first=entries[0],last=entries.at(-1);
 const pair=first!==last;
 const a=printable(first.poet),b=printable(last.poet),x=printable(first.title),y=printable(last.title);
 const month=new Intl.DateTimeFormat(language,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d.month+'-01T00:00:00Z'));
 if(language==='or')return [
  'ପ୍ରିୟ ପାଠକ,',
  month+' ସଂଖ୍ୟାରେ ଆମର ପାଠ ଆରମ୍ଭ ହେଉଛି '+a+'ଙ୍କ ‘'+x+'’ରୁ।'+(pair?' ଥରେ ଏଠୁ ସିଧା ଯାଆନ୍ତୁ '+b+'ଙ୍କ ‘'+y+'’ ପାଖକୁ। ପୁଣି ଫେରିଆସନ୍ତୁ ପ୍ରଥମ ପୃଷ୍ଠାକୁ।':''),
  'ଦ୍ୱିତୀୟ ଥର ପଢ଼ିଲାବେଳେ କେଉଁ ଧାଡ଼ି ପାଖରେ ଆପଣ ଟିକିଏ ଅଟକିଗଲେ? ହୁଏତ ପ୍ରଥମ ଥର ସେ ଧାଡ଼ିଟି ଉପରେ ଆଖି ଖସିଯାଇଥିଲା। ସେଇ ଧାଡ଼ିଟିକୁ ଆଉ ଥରେ ଟିକେ ପାଟି କରି ପଢ଼ି ଦେଖନ୍ତୁ।',
  'ଏ ସଂଖ୍ୟା ପଢ଼ିସାରିଲା ପରେ କେଉଁ ଶବ୍ଦଟି ଆପଣଙ୍କ ସାଙ୍ଗରେ ରହିଗଲା, ଆମକୁ ଲେଖି ଜଣାଇବେ।'
 ].join('\n\n');
 if(language==='hi')return [
  'प्रिय पाठक,',
  month+' के इस अंक का पहला पड़ाव है '+a+' की रचना “'+x+'”।'+(pair?' यहाँ से सीधे '+b+' की रचना “'+y+'” पर जाइए। फिर पहले पन्ने पर लौट आइए।':''),
  'दूसरी बार पढ़ते हुए किस पंक्ति पर आप ज़रा ठिठके? हो सकता है पहली बार आपकी नज़र उस पर से फिसल गई हो। अब उसी पंक्ति को एक बार बोलकर पढ़िए।',
  'अंक पढ़ लेने के बाद कौन सा शब्द आपके साथ रह गया? हमें लिखकर बताइएगा।'
 ].join('\n\n');
 return [
  'Dear reader,',
  'Begin this '+month+' issue with “'+x+'” by '+a+'.'+(pair?' Then skip ahead to “'+y+'” by '+b+' and come back to the first page.':''),
  'Where did you pause on the second reading? Perhaps your eye passed over that line the first time. Try reading it aloud and listen for the word you find yourself leaning on.',
  'When you’ve finished the issue, write to us and tell us which word stayed with you.'
 ].join('\n\n');
}
export function needsEditorial(d){
 return !isAnthology(d)&&!d.editorialText.trim();
}
function prepareEditorial(d){
 if(!needsEditorial(d))return d;
 const language=d.editorialLanguage;
 const customTitle=d.editorialTitle.trim()&&d.editorialTitle.trim()!=='Editorial';
 return {...d,editorialText:openingNote(d,language),editorialTitle:customTitle?d.editorialTitle:editorialTitles[language],
  editorialChecked:false,editorialGenerated:true};
}
export function requestReview(d){const copy=validate(d);if(monthlyQuota(copy))throw Error(monthlyQuota(copy));if(!copy.poems.length)throw Error('Add at least one poem or article before submitting.');if(copy.poems.some(p=>['title','poet','text','source'].some(k=>!p[k].trim())))throw Error('Complete each entry’s title, author, text and source before submitting.');if(copy.poems.some(p=>!p.authorId))throw Error('Choose an author or add a new author for every entry.');return {...prepareEditorial(copy),reviewRequested:true};}

export function reviewProblems(d){if(!d.poems.length)return[{id:null,field:'add',message:'Add a poem or article to this edition.'}];const problems=[];if(monthlyQuota(d))problems.push({id:null,field:'contents-search',message:monthlyQuota(d)});d.poems.forEach((p,i)=>{const name=p.title.trim()||`Entry ${i+1}`;for(const [key,field,label]of [['title','field-title','a title'],['authorId','author-search','an author'],['poet',p.authorId?.startsWith('new-')?'field-poet':'author-search','the author’s name'],['text','field-text','its text'],['source','field-source','its source']]){if(!p[key]?.trim()){problems.push({id:p.id,field,message:`${name} needs ${label}.`});break;}}});return problems;}

export function contentStatus(p){return ['title','poet','text','source','authorId'].some(k=>!p[k]?.trim())?'incomplete':checks.every(k=>p[k])&&!preparationGaps(p).length?'ready':'checks';}
export function filterContents(entries,{query='',kind='',language='',status='',category='',uncategorized=false}={}){const q=query.trim().normalize('NFC').toLocaleLowerCase();return entries.filter(p=>(!q||`${p.title} ${p.poet}`.normalize('NFC').toLocaleLowerCase().includes(q))&&(!kind||p.kind===kind)&&(!language||p.language===language)&&(!status||contentStatus(p)===status)&&(!category||categoryKey(p.category||'')===categoryKey(category))&&(!uncategorized||!categoryKey(p.category||'')));}
export function authorDirectory(published,shared,entries){const map=new Map(published.map(a=>[a.id,{...a,bio:a.bio||'',revision:0}]));for(const a of shared)map.set(a.id,{...map.get(a.id),...a});for(const p of entries){if(p.authorId&&!map.has(p.authorId))map.set(p.authorId,{id:p.authorId,name:p.poet,bio:p.authorBio||'',revision:0});}return [...map.values()].sort((a,b)=>a.name.localeCompare(b.name));}
export function validateAuthor(a){if(!a||!/^writer-[0-9]+$|^new-[\w-]{1,70}$/.test(a.id)||typeof a.name!=='string'||!a.name.trim()||a.name.length>120||typeof a.bio!=='string'||a.bio.length>5000)throw Error('Enter an author name (up to 120 characters) and biography (up to 5,000 characters).');return{id:a.id,name:a.name.trim(),bio:a.bio,...(a.portrait?{portrait:validatePortrait(a.id,a.portrait)}:{})};}

export function normalizeCategory(value){if(typeof value!=='string'||value.length>80||/[\r\n\t]/.test(value))throw Error('Use a category name of up to 80 characters on one line.');return value.normalize('NFC').trim().replace(/ +/g,' ');}
export const categoryKey=value=>normalizeCategory(value).toLocaleLowerCase();
export function contentCategories(entries){const names=new Map();for(const p of entries){const label=normalizeCategory(p.category||'');if(label&&!names.has(categoryKey(label)))names.set(categoryKey(label),label);}return [...names.values()].sort((a,b)=>a.localeCompare(b));}

export function validatePortrait(id,p){if(!p||typeof p.path!=='string'||!p.path.startsWith('editor-portraits/'+id+'/')||!/^editor-portraits\/(writer-[0-9]+|new-[\w-]{1,70})\/[a-f0-9-]{36}$/.test(p.path)||!['image/jpeg','image/png','image/webp'].includes(p.type)||!Number.isInteger(p.size)||p.size<1||p.size>5242880||typeof p.credit!=='string'||!p.credit.trim()||p.credit.length>300||p.permission!==true)throw Error('A portrait needs a supported private photo, source credit and permission confirmation.');return {path:p.path,type:p.type,size:p.size,credit:p.credit.trim(),permission:true};}
export function validatePortraitFile(file){if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||!Number.isInteger(file.size)||file.size<1||file.size>5242880)throw Error('Choose a JPEG, PNG or WebP photograph up to 5 MB. For an iPhone HEIC photo, export a JPEG first.');return file;}

export function normalizeCategories(values){if(!Array.isArray(values)||values.length>100)throw Error('Use at most 100 categories.');const names=new Map();for(const value of values){const name=normalizeCategory(value);if(!name)throw Error('Enter a category name.');if(!names.has(categoryKey(name)))names.set(categoryKey(name),name);}return [...names.values()];}
export function draftCategories(d){return contentCategories([...(d.poems||[]),...normalizeCategories(d.categories??[]).map(category=>({category}))]);}

// Published issues retain their original review contract. Start with February 2027.
export const requiresIssueArt=d=>!isAnthology(d)&&d.month>='2027-02';
export function hasPortrait(author){
 if(author?.photo?.startsWith('assets/'))return true;
 if(!author?.portrait)return false;
 try{validatePortrait(author.id,author.portrait);return true;}catch{return false;}
}
export function visualReview(d,directory=[]){
 const tasks=[],exceptions=[];
 if(!requiresIssueArt(d))return {tasks,exceptions};
 const prep=validateEditorialPreparation(d.editorialPreparation);
 if(!prep.illustrations){
  if(prep.illustrationException?.trim())exceptions.push('Editorial illustration · '+prep.illustrationException.trim());
  else tasks.push({id:'editorial',field:'editorial-art',kind:'preparation',message:'Add an editorial illustration or explain why this editorial should appear without one.'});
 }
 const portraits=new Set(directory.filter(hasPortrait).map(a=>a.id));
 for(const p of d.poems){
  if(!p.authorId||portraits.has(p.authorId))continue;
  const name=p.poet.trim()||p.title.trim()||'Unnamed author';
  if(p.portraitException?.trim())exceptions.push(name+' · '+p.portraitException.trim());
  else tasks.push({id:p.id,field:'portrait-review',kind:'preparation',message:name+' needs a portrait. Add a photograph in Authors or explain why two English letters should be used.'});
 }
 return {tasks,exceptions};
}
export function isCapsTitle(title){
 // Uncased scripts, punctuation and digits alone do not indicate a casing problem.
 return /\p{Lu}/u.test(title)&&!/[\p{Ll}\p{Lt}]/u.test(title);
}
export function portraitInitial(name){
 // Romanize only the badge. The submitted byline stays untouched.
 const text=String(name||'').normalize('NFC').replace(/[’'‌‍]/gu,'');
 const titles=/^(dr|prof|professor|mr|mrs|ms|shri|sri|smt|shrimati|srimati|ଶ୍ରୀ|ଶ୍ରୀମତୀ|ଡା|ଡଃ|श्री|श्रीमती|डॉ)$/iu;
 const groups=text.split(/[\/|()（）]/u).map(part=>{
  const words=part.match(/[\p{L}\p{M}]+/gu)||[];
  while(words.length>1&&titles.test(words[0]))words.shift();
  return words;
 }).filter(words=>words.length);
 const words=groups.find(g=>g.every(w=>/\p{Script=Latin}/u.test(w)))||groups[0]||[];
 const consonants='K KH G GH N CH CHH J JH N T TH D DH N T TH D DH N N P PH B BH M Y R R L L L V SH SH S H'.split(' ');
 const vowels={5:'A',6:'A',7:'I',8:'I',9:'U',10:'U',11:'RI',12:'L',13:'E',14:'E',15:'E',16:'AI',17:'O',18:'O',19:'O',20:'AU'};
 const signs={62:'A',63:'I',64:'I',65:'U',66:'U',67:'RI',68:'RI',69:'E',70:'E',71:'E',72:'AI',73:'O',74:'O',75:'O',76:'AU',77:''};
 const roman=word=>{
  let result='';
  for(let i=0;i<word.length&&result.length<2;i++){
   const char=word[i],cp=char.charCodeAt(0);
   const base=cp>=0xB00&&cp<0xB80?0xB00:cp>=0x900&&cp<0x980?0x900:0;
   if(!base){result+=char.normalize('NFKD').toUpperCase().replace(/[^A-Z]/g,'');continue;}
   const code=cp-base;
   if(code in vowels)result+=vowels[code];
   else if(code>=21&&code<=57||code===95||code===113){
    if(word.charCodeAt(i+1)===base+60)i++;
    const next=word.charCodeAt(i+1)-base;
    const consonant=code===95?'Y':code===113?'W':consonants[code-21];
    result+=consonant+(signs[next]??'A');
   }
  }
  return result;
 };
 const parts=words.map(roman).filter(Boolean);
 if(!parts.length)return '';
 const first=parts[0];
 return first[0]+(parts.length>1?parts.at(-1)[0]:first[1]||first[0]);
}
export function titleChecks(d){
 if(!requiresIssueArt(d))return [];
 const items=d.poems.map(p=>({id:p.id,field:'field-title',owner:p,key:'keepCapsTitle',title:p.title,label:p.kind==='article'?'Article':'Poem'}));
 items.push({id:'editorial',field:'field-editorialTitle',owner:d,key:'keepCapsEditorial',title:d.editorialTitle,label:'Editorial'});
 for(const lang of ['en','or','hi']){
  const v=d.editorialPreparation?.variants?.[lang];
  if(lang!==d.editorialLanguage)items.push({id:'editorial',field:'editorial-translation-'+lang,owner:d,key:'keepCapsTranslation_'+lang,title:v?.title||'',label:'Editorial ('+lang+')'});
 }
 return items.map(({owner,key,title,...item})=>({...item,title,owner,key,flag:isCapsTitle(title),kept:owner[key]===title&&isCapsTitle(title)}));
}
export function titleTasks(d){
 return titleChecks(d).filter(c=>c.flag&&!c.kept).map(({id,field,title,label})=>({id,field,kind:'preparation',message:label+' title “'+title+'” is in all caps. Edit the title or confirm the capitalization is intentional.'}));
}
export function preparationTasks(d,directory){
 const tasks=reviewProblems(d).map(p=>({...p,kind:'content'}));
 if(!d.coverArtwork&&!d.coverReference.trim())tasks.push({id:'cover',field:'field-coverReference',message:'Add the cover.',kind:'preparation'});
 else if(!d.coverChecked)tasks.push({id:'cover',field:'coverChecked',message:'Review the cover.',kind:'preparation'});
 if(!d.editorialChecked)tasks.push({id:'editorial',field:'editorialChecked',message:needsEditorial(d)?'Write an editorial or let Studio draft it on submission.':isAnthology(d)?'Review the introduction or confirm its omission.':'Review the editorial, byline and translations.',kind:'preparation'});
 for(const gap of editorialGaps(d))tasks.push({id:'editorial',...gap,kind:'preparation'});
 tasks.push(...titleTasks(d),...visualReview(d,directory).tasks);
 const names={selected:'editor selection',rights:'permission and credits',proofread:'original text',profile:'author identity',art:'artwork or text-only exception'};
 d.poems.forEach((p,i)=>{for(const gap of preparationGaps(p))tasks.push({id:p.id,field:gap.field,message:`${p.title.trim()||'Poem '+(i+1)}: ${gap.message}`,kind:'preparation'});for(const k of checks)if(!p[k])tasks.push({id:p.id,field:k,message:`${p.title.trim()||'Poem '+(i+1)}: review ${names[k]}.`,kind:'preparation'});});
 return tasks;
}
