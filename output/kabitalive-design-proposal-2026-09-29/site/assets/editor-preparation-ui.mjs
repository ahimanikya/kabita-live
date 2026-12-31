import {editImage,showImage} from './editor-image-field.mjs';
import {languages,validatePreparation,proofVariants,validateArtwork,validateEditorialPreparation,editorialProofVariants} from './editor-preparation.mjs?v=visual1';
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
function button(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b;}
function input(parent,id,label,value,update,area=false){const l=el('label',label),n=el(area?'textarea':'input');l.htmlFor=n.id=id;n.name=id;n.value=value;n.maxLength=area?30000:500;n.oninput=()=>{try{update(n.value);n.setCustomValidity('');n.removeAttribute('aria-invalid');}catch(e){n.setCustomValidity(e.message);n.setAttribute('aria-invalid','true');n.reportValidity();}};parent.append(l,n);return n;}
export function editPreparation(root,p,{change,upload,month,blob,active}){
 const art=el('section');art.id='artwork-editor';art.tabIndex=-1;root.append(art);
 const get=()=>validatePreparation(p.preparation);
 const update=fn=>change(()=>{const data=get();fn(data);p.preparation=validatePreparation(data);p.art=false;});
 const choices=el('div'), request=el('input'),label=el('label');
 request.type='checkbox';request.name='request-artwork';request.checked=!!get().requestArtwork;
 label.className='choice';label.append(request,document.createTextNode(' Ask production to create an image'));
 choices.append(label);
 const reason=input(choices,'text-only-reason','Or leave this entry text-only and explain why',get().textOnlyReason,value=>update(d=>{d.textOnlyReason=value;if(value.trim())delete d.requestArtwork;}),true);
 reason.maxLength=1000;
 function sync(){
   const data=get();choices.hidden=!!data.artwork;request.checked=!!data.requestArtwork;
   request.disabled=!!data.textOnlyReason.trim();reason.disabled=request.checked;reason.value=data.textOnlyReason;
 }
 reason.addEventListener('input',sync);
 request.onchange=()=>{update(d=>{d.requestArtwork=request.checked;});sync();};
 editImage(art,{month,id:p.id,artwork:get().artwork,upload,blob,active,label:p.kind==='article'?'Article image':'Poem image',
   onChange:image=>{update(d=>{delete d.requestArtwork;if(image){d.artwork=image;d.textOnlyReason='';}else delete d.artwork;});sync();}});
 art.append(choices);sync();
}
export function appendPoemProof(root,p,{blob,active=()=>true}={}){
 const prep=validatePreparation(p.preparation);
 if(prep.artwork)showImage(root,prep.artwork,blob,active);
 else root.append(el('p',prep.requestArtwork?'Image requested from production':prep.textOnlyReason?'Text-only: '+prep.textOnlyReason:'No image supplied'));
 for(const v of proofVariants(p)){const section=el('section');section.lang=v.language;section.append(el('p',v.label+(v.original?' · Original':'')));if(v.text){section.append(el('h3',v.title));const text=el('div',v.text);text.className='verse';section.append(text);if(v.credit)section.append(el('p',v.credit));}else section.append(el('p',v.exception?'Exception: '+v.exception:'Text not prepared'));root.append(section);}
}

const illustrationSlots=['editorial-1','editorial-2','editorial-3'];
export function editEditorialArt(root,d,{change,...options}){
 const section=el('section');
 section.id='editorial-art';section.tabIndex=-1;
 const hint=el('p','Add one to three illustrations for the editorial. All language versions share these images.');
 hint.className='hint';
 const status=el('p');status.setAttribute('role','status');status.className='hint';
 section.append(el('h3','Editorial illustrations'),hint,status);root.append(section);
 const get=()=>validateEditorialPreparation(d.editorialPreparation);
 const update=fn=>change(()=>{
  const data=get();fn(data);
  d.editorialPreparation=validateEditorialPreparation(data);
  d.editorialChecked=false;
 });
 const summaries=[];
 for(const [i,id] of illustrationSlots.entries()){
  const slot=el('details'),summary=el('summary');
  slot.className='poem-preparation';
  slot.open=i===0&&!get().illustrationException?.trim()&&!Object.keys(get().illustrations||{}).length;
  slot.append(summary);section.append(slot);summaries.push(summary);
  editImage(slot,{...options,id,label:'Editorial illustration '+(i+1),artwork:get().illustrations?.[id],
   onChange:image=>{
    update(data=>{
     const illustrations={...data.illustrations};
     if(image){illustrations[id]=validateArtwork(image);delete data.illustrationException;}
     else delete illustrations[id];
     if(Object.keys(illustrations).length)data.illustrations=illustrations;
     else delete data.illustrations;
    });
    sync();
   }});
 }
 const exception=el('div');
 const reason=input(exception,'editorial-art-exception','If the editorial will run without illustrations, explain why',get().illustrationException||'',value=>{
  update(data=>{data.illustrationException=value;});sync();
 },true);
 reason.maxLength=1000;section.append(exception);
 function sync(){
  const {illustrations={},illustrationException=''}=get();
  const count=Object.keys(illustrations).length;
  status.textContent=count?count+' illustration'+(count===1?'':'s')+' attached.':illustrationException.trim()?'Text-only exception recorded.':'No editorial illustration attached.';
  summaries.forEach((summary,i)=>{
   summary.textContent='Illustration '+(i+1)+(illustrations[illustrationSlots[i]]?' · Attached':' · Add image');
  });
  exception.hidden=count>0;
  if(count)reason.value='';
 }
 sync();
}
export function appendEditorialArt(root,d,{blob,active=()=>true}={}){
 const {illustrations={},illustrationException=''}=validateEditorialPreparation(d.editorialPreparation);
 const section=el('section');section.append(el('h3','Editorial illustrations'));root.append(section);
 if(!Object.keys(illustrations).length){
  section.append(el('p',illustrationException.trim()?'Text-only exception: '+illustrationException:'No editorial illustration attached.'));
 }
 for(const id of illustrationSlots)if(illustrations[id])showImage(section,illustrations[id],blob,active);
}

export function editEditorialPreparation(root,d,{change}){
 const section=el('details');section.className='poem-preparation';section.append(el('summary','Translations'));root.append(section);
 const get=()=>validateEditorialPreparation(d.editorialPreparation);
 const update=fn=>change(()=>{const data=get();fn(data);d.editorialPreparation=validateEditorialPreparation(data);d.editorialChecked=false;});
 for(const [lang,label] of Object.entries(languages)){
  if(lang===d.editorialLanguage)continue;
  const form=el('form');form.method='post';form.action='#';form.onsubmit=e=>e.preventDefault();form.append(el('h3',label));section.append(form);
  const v=get().variants[lang]||{title:'',text:'',credit:''};
  for(const [key,label,area] of [['title','Title',false],['text','Editorial text',true],['credit','Translator credit',false]]){
   const field=input(form,'editorial-translation-'+lang+(key==='title'?'':'-'+key),label,v[key],value=>update(data=>{data.variants[lang]={...(data.variants[lang]||v),[key]:value};}),area);field.lang=lang;field.maxLength=area?30000:300;
  }
 }
 input(section,'editorial-translation-exception','Translation exception · optional',get().translationException,value=>update(data=>data.translationException=value),true).maxLength=1000;
}
export function appendEditorialProof(root,d){
 for(const v of editorialProofVariants(d)){
  const section=el('section');section.lang=v.language;section.append(el('p',v.label+(v.original?' · Original':'')));
  if(v.text){section.append(el('h3',v.title));const text=el('div',v.text);text.className='verse';section.append(text);if(v.credit)section.append(el('p',v.credit));}
  else section.append(el('p',v.exception?'Exception: '+v.exception:'Translation not prepared'));
  root.append(section);
 }
}
