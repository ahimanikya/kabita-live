import {test} from 'node:test';
import assert from 'node:assert/strict';
import {editImage, showImage} from '../assets/editor-image-field.mjs';

const month='2027-01', id='cover';
const file=new Blob(['png'],{type:'image/png'});
const artwork={path:'editor-artwork/2027-01/cover/12345678-1234-1234-1234-123456789abc',
  type:file.type,size:file.size,credit:'Painter',alt:'Fields',permission:true};
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.value='';}
  get isConnected(){return this.tag==='root'||!!this.parent?.isConnected;}
  append(...items){for(const item of items){item.parent=this;this.children.push(item);}}
  prepend(item){item.parent=this;this.children.unshift(item);}
  replaceChildren(...items){for(const item of this.children)item.parent=null;this.children=[];this.append(...items);}
  setAttribute(k,v){this.attrs[k]=v;}
  removeAttribute(k){delete this.attrs[k];}
  focus(){this.focused=true;}
  all(tag){return [...(this.tag===tag?[this]:[]),...this.children.flatMap(c=>c.all(tag))];}
  async decode(){this.naturalWidth=120;this.naturalHeight=80;}
}
function setup(t,options={}) {
  globalThis.document={createElement:tag=>new Element(tag),createTextNode:()=>new Element('text')};
  t.after(()=>delete globalThis.document);
  const root=new Element('root'), changes=[], uploads=[];
  const group=editImage(root,{month,id,blob:async()=>file,upload:async(...args)=>{uploads.push(args);return artwork;},
    onChange:a=>changes.push(a),...options});
  const [picker,credit,permission]=group.all('input'), [alt]=group.all('textarea');
  const [apply,cancel,remove]=group.all('button');
  const choose=f=>{picker.files=[f];return picker.onchange();};
  return {root,group,changes,uploads,picker,credit,permission,alt,apply,cancel,remove,choose};
}
test('private preview renders alt and credit; URLs released even for invalid dimensions',async t=>{
  const {root}=setup(t);
  const revoke=t.mock.method(URL,'revokeObjectURL');
  await showImage(root,artwork,async()=>file);
  assert.equal(root.all('img')[0].alt,artwork.alt);
  assert.equal(root.all('figcaption')[0].textContent,artwork.credit);
  t.mock.method(Element.prototype,'decode',async function(){this.naturalWidth=0;});
  await showImage(root,artwork,async()=>file);
  assert.equal(root.all('img').length,1);
  assert.equal(revoke.mock.callCount(),2);
});
test('validates file, description, credit and permission before upload',async t=>{
  const x=setup(t);
  for (const item of [{type:'image/svg+xml',size:32},{type:'image/jpeg',size:5242881},new Blob([])]) {
    await x.choose(item);
    assert.equal(x.root.all('img').length,0);
  }
  await x.choose(file);
  assert.equal(x.root.all('img').length,1);
  await x.apply.onclick();assert(x.alt.focused);
  x.alt.value='Fields';await x.apply.onclick();assert(x.credit.focused);
  x.credit.value='Painter';await x.apply.onclick();assert(x.permission.focused);
  assert.equal(x.uploads.length,0);
  x.permission.checked=true;await x.apply.onclick();
  assert.deepEqual(x.uploads,[[month,id,file,'Painter','Fields']]);
  assert.deepEqual(x.changes,[artwork]);
});
test('details edit reuses private file; replacement needs fresh permission and can be cancelled',async t=>{
  const x=setup(t,{artwork});
  x.alt.value='  Harvest  ';await x.apply.onclick();
  assert.deepEqual(x.changes,[{...artwork,alt:'Harvest'}]);
  await x.choose(file);assert(!x.permission.checked);
  x.cancel.onclick();assert.equal(x.alt.value,'Harvest');
  await x.remove.onclick();assert.equal(x.changes[1],null);
  assert.equal(x.uploads.length,0);
});
test('navigation during upload, detached field and wrong destination do not change draft',async t=>{
  for (const mode of ['navigate','detach','wrong']) {
    let active=true;
    const x=setup(t,{artwork,active:()=>active,upload:async()=>{
      if(mode==='navigate')active=false;
      if(mode==='detach')x.root.replaceChildren();
      return mode==='wrong'?{...artwork,path:artwork.path.replace('cover','other')}:artwork;
    }});
    await x.choose(file);x.permission.checked=true;await x.apply.onclick();
    assert.deepEqual(x.changes,[]);
  }
});
test('stale private preview cannot replace a newer file selection',async t=>{
  let resolve;
  const wait=new Promise(done=>{resolve=done;});
  const x=setup(t,{artwork,blob:()=>wait});
  await x.choose(file);
  resolve(file);
  await new Promise(done=>setImmediate(done));
  assert.equal(x.root.all('img').length,1);
  assert.equal(x.root.all('img')[0].alt,'New image preview');
});
test('image status reports the source dimensions even in a smaller preview',async t=>{
  const {root,choose}=setup(t);
  const append=Element.prototype.append;
  t.mock.method(Element.prototype,'append',function(...nodes){
    append.apply(this,nodes);
    for(const n of nodes)if(n.tag==='img'){n.width=30;n.height=20;}
  });
  await choose(file);
  assert.equal(root.all('img')[0].width,30);
  assert(root.all('p').some(n=>n.textContent?.startsWith('120 × 80 pixels.')));
});
test('a rejected file preserves typed alt text and credit and supports retry',async t=>{
  const x=setup(t);
  x.alt.value='A boat on the Mahanadi';
  x.credit.value='Artist';
  await x.choose({type:'image/jpeg',size:5242881});
  assert.equal(x.alt.value,'A boat on the Mahanadi');
  assert.equal(x.credit.value,'Artist');
  assert.equal(x.picker.attrs['aria-invalid'],'true');
  assert.equal(x.changes.length,0);
  await x.choose(file);
  assert.equal(x.picker.attrs['aria-invalid'],undefined);
  assert.equal(x.permission.checked,false);
  assert.equal(x.cancel.textContent,'Cancel selection');
});
