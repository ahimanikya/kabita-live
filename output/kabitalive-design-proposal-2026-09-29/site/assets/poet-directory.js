import {nameIndex,mountIndex,indexLabel} from './name-index.mjs';
export function startDirectory(document,window,history,requestAnimationFrame){
const input=document.getElementById('poet-find'),clear=document.getElementById('poet-clear'),more=document.getElementById('poet-more'),status=document.getElementById('poet-results'),progress=document.getElementById('poet-progress'),empty=document.getElementById('poet-empty'),cards=[...document.querySelectorAll('.poet-card')];
const normalize=s=>s.normalize('NFC').toLocaleLowerCase().trim();
let limit=12,matched=cards;
const stateIndex={mode:'first',letter:'',script:'latin'};
const index=nameIndex(cards,c=>c.dataset.indexName||c.querySelector('.poet-profile').textContent||c.dataset.search);
const grid=document.getElementById('poet-cards'),strip=document.getElementById('poet-index');
let refreshIndex,lastOrder='',compact=false;
try{compact=window.localStorage.getItem('kabita.poets.view')==='index';}catch{}
const views=[];
if(grid){
 for(const card of cards){
  const link=card.querySelector('.poet-profile');
  const label=document.createElement('span');
  label.className='index-label';
  const original=document.createElement('span');
  original.className='card-label';original.textContent=link.textContent;
  link.replaceChildren(original,label);
 }
}
function save(scroll=false){
 const state={query:input.value,limit,compact,...stateIndex};
 if(scroll)state.scrollY=window.scrollY;
 else if(Number.isFinite(history.state?.poetDiscovery?.scrollY))state.scrollY=history.state.poetDiscovery.scrollY;
 try{history.replaceState({...history.state,poetDiscovery:state},'');}catch{/* Search remains usable if history storage is unavailable. */}
}
function restore(){
 const state=history.state?.poetDiscovery;if(!state)return;
 input.value=typeof state.query==='string'?state.query:'';
 limit=Number.isInteger(state.limit)&&state.limit>=12?Math.min(state.limit,Math.max(12,cards.length)):12;
 if(typeof state.compact==='boolean')compact=state.compact;
 stateIndex.mode=state.mode==='surname'?'surname':'first';
 stateIndex.script=index.groups.includes(state.script)?state.script:'latin';
 stateIndex.letter=typeof state.letter==='string'?state.letter:'';
 refreshIndex?.();
 return state;
}
function render(){
 const q=normalize(input.value);
 grid?.classList.toggle('compact-index',compact);
 views.forEach((b,i)=>b.setAttribute('aria-pressed',String(Boolean(i)===compact)));
 const order=JSON.stringify([stateIndex,compact]);
 const sorted=index.indexed(stateIndex);
 if(grid&&lastOrder!==order){
  for(const card of sorted){
   if(compact){
    const names=(card.dataset.indexName||'').split('/');
    names[0]=card.querySelector('.card-label').textContent;
    card.querySelector('.index-label').textContent=indexLabel(names.join('/'),stateIndex.mode);
   }
   grid.append(card);
  }
  lastOrder=order;
 }
 matched=sorted.filter(c=>normalize(c.dataset.search).includes(q));
 const visible=new Set(matched.slice(0,limit));
 cards.forEach(c=>c.hidden=!visible.has(c));
 const n=Math.min(limit,matched.length);
 const label=stateIndex.mode==='surname'?'Surname':'First name';
 status.textContent=label+(stateIndex.letter?' · '+stateIndex.letter:'')+' · '+matched.length+(matched.length===1?' poet':' poets');
 progress.textContent=matched.length?`Showing ${n} of ${matched.length}`:'';
 more.hidden=n>=matched.length;empty.hidden=matched.length>0;clear.hidden=!input.value&&!stateIndex.letter;save();
}
function resetPage(){limit=12;render();}
restore();
if(strip){
 refreshIndex=mountIndex(strip,index,stateIndex,resetPage);
 const group=document.createElement('div');
 group.setAttribute('role','group');group.setAttribute('aria-label','Directory view');
 for(const label of ['Cards','Index']){
  const b=document.createElement('button');b.type='button';b.textContent=label;
  b.onclick=()=>{
   compact=label==='Index';
   try{window.localStorage.setItem('kabita.poets.view',compact?'index':'cards');}catch{}
   render();
  };
  views.push(b);group.append(b);
 }
 strip.querySelector('.index-options').append(group);
}
input.addEventListener('input',resetPage);
clear.addEventListener('click',()=>{input.value='';stateIndex.letter='';refreshIndex?.();resetPage();input.focus()});
more.addEventListener('click',()=>{const firstNew=matched[limit];limit+=12;render();if(firstNew)firstNew.querySelector('.poet-profile').focus({preventScroll:true});});
render();
window.addEventListener('pagehide',()=>save(true));
window.addEventListener('pageshow',()=>{const state=restore();render();if(Number.isFinite(state?.scrollY))requestAnimationFrame(()=>window.scrollTo(0,state.scrollY));});
}
if(typeof document!=='undefined')startDirectory(document,window,history,requestAnimationFrame);
