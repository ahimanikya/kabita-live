import {editImage,showImage} from './editor-image-field.mjs';
import {languages,validatePreparation,proofVariants,validateArtwork,validateEditorialPreparation,editorialProofVariants} from './editor-preparation.mjs';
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
