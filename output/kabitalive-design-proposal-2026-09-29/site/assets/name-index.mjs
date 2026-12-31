// Use only recorded spellings. Keep the display name and identity intact.
const collator = new Intl.Collator('en',{sensitivity:'base',numeric:true});
const alphabets = {latin:'English',or:'ଓଡ଼ିଆ',hi:'हिन्दी',other:'Other'};
const group = letter => /^[A-Z]$/.test(letter)?'latin':/\p{Script=Oriya}/u.test(letter)?'or':/\p{Script=Devanagari}/u.test(letter)?'hi':'other';
const native = {or:new Intl.Collator('or'),hi:new Intl.Collator('hi')};
const initial = text => {
 const first=Array.from(text)[0]||'#';
 return /\p{Script=Latin}/u.test(first)?first.normalize('NFD')[0].toUpperCase():first;
};
export function nameParts(name){
 return name.normalize('NFC').replace(/[\u200b-\u200d]/g,'').split(/[/|]/).flatMap(version=>{
  const clean=version.trim().replace(/,\s*(?:(?:managing|creative|chief)\s+)?editor\b.*$/i,'')
   .replace(/^(?:(?:dr|prof|professor|mr|mrs|ms)\.?\s+|(?:ଡ଼?କ୍ଟର|ଡ଼?[.ଃ]|डॉ[.०]?)\s*)+/iu,'')
   .replace(/\([^)]*\)/g,' ').trim();
  const words=clean.match(/\p{L}[\p{L}\p{M}'’\-]*/gu)||[];
  if(!words.length)return [];
  const surname=clean.match(/\b(?:[A-Z]\.){2,}$/)?.[0]||words.at(-1);
  return [{first:words[0],surname,full:clean}];
 });
}
export function indexLabel(name,mode){
 return name.split(/[/|]/).map(value=>{
  const clean=value.trim(),part=nameParts(clean)[0];
  if(mode!=='surname'||!part||!clean.endsWith(part.surname)||clean===part.surname)return clean;
  return part.surname+', '+clean.slice(0,-part.surname.length).trim();
 }).join(' / ');
}
export function nameIndex(rows,name){
 const records=rows.map(row=>({row,parts:nameParts(name(row))}));
 const letters=mode=>new Set(records.flatMap(r=>r.parts.map(p=>initial(p[mode]))));
 const groups=Object.keys(alphabets).filter(g=>g==='latin'||[...letters('first'),...letters('surname')].some(l=>group(l)===g));
 function indexed(state,subset){
  const allowed=subset&&new Set(subset),mode=state.mode,letter=state.letter;
  const ranked=[];
  for(const {row,parts} of records){
   if(allowed&&!allowed.has(row))continue;
   const part=letter?parts.find(p=>initial(p[mode])===letter):parts.find(p=>group(initial(p[mode]))===state.script)||parts[0];
   if(letter&&!part)continue;
   ranked.push({row,key:part?.[mode]||'\uffff',full:part?.full||''});
  }
  const sort=native[state.script]?native[state.script]:collator;
  return ranked.sort((a,b)=>sort.compare(a.key,b.key)||sort.compare(a.full,b.full)).map(r=>r.row);
 }
 return {indexed,letters,groups};
}
export function mountIndex(root,index,state,change){
 const make=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 root.className='name-index';
 const bar=make('div'),strip=make('div');
 bar.className='index-options';strip.className='index-letters';
 strip.setAttribute('role','group');strip.setAttribute('aria-label','Choose a letter');
 const modes=make('div');modes.setAttribute('role','group');modes.setAttribute('aria-label','Index by');
 const select=make('select');select.setAttribute('aria-label','Index alphabet');
 for(const key of index.groups)select.append(new Option(alphabets[key],key));
 select.hidden=index.groups.length<2;
 if(!index.groups.includes(state.script))state.script='latin';
 const chips=[];
 function choice(label,fn){
  const b=make('button',label);b.type='button';b.onclick=fn;return b;
 }
 const first=choice('First name',()=>choose('first')),last=choice('Surname',()=>choose('surname'));
 function choose(mode){
  if(state.mode===mode)return;
  state.mode=mode;state.letter='';draw();change();
 }
 modes.append(make('span','Index by'),first,last);bar.append(modes,select);root.append(bar,strip);
 select.onchange=()=>{state.script=select.value;state.letter='';draw();change();};
 function pressed(){
  for(const [letter,b] of chips)b.setAttribute('aria-pressed',String(letter===state.letter));
 }
 function draw(){
  first.setAttribute('aria-pressed',String(state.mode==='first'));last.setAttribute('aria-pressed',String(state.mode==='surname'));
  select.value=state.script;
  const available=index.letters(state.mode);
  const letters=state.script==='latin'?[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']:[...available].filter(l=>group(l)===state.script).sort((native[state.script]||collator).compare);
  if(!letters.includes(state.letter)||!available.has(state.letter))state.letter='';
  chips.length=0;strip.replaceChildren();
  for(const letter of ['',...letters]){
   const b=choice(letter||'All',()=>{state.letter=letter;pressed();change();});
   b.disabled=!!letter&&!available.has(letter);
   chips.push([letter,b]);strip.append(b);
  }
  pressed();
 }
 draw();return draw;
}
