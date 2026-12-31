import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,anthology,newEntry,requestReview,validate,preparationTasks} from '../assets/editor-workspace-model.mjs';
function edition(){
 const poems=Array.from({length:20},(_,i)=>({...newEntry('poem','p'+i),title:'Title '+i,authorId:'writer-'+(i+1),poet:'Author '+i,text:'Private poem body',source:'Private reference'}));
 return {...blank(),issue:51,month:'2027-01',poems};
}
for(const lang of ['or','hi','en']){
 test('Monthly submission drafts a missing editorial in '+lang+' with review required',()=>{
  const d={...edition(),editorialChecked:true,editorialLanguage:lang,editorialText:'   '};
  const out=requestReview(d);
  assert.equal(out.editorialGenerated,true);
  assert.equal(out.editorialChecked,false);
  assert.equal(out.reviewRequested,true);
  assert.equal(d.editorialText,'   ');
  assert.ok(preparationTasks(out).some(t=>t.id==='editorial'));
  assert.equal(out.poems.length,20);
  assert.equal(out.editorialPreparation,undefined);
  assert.equal(preparationTasks(out).filter(t=>t.field?.startsWith('editorial-translation-')).length,2);
  assert.match(out.editorialText,/Title 0/);assert.match(out.editorialText,/Title 19/);assert.doesNotMatch(out.editorialText,/Private/);
  assert.match(out.editorialText,{or:/ପ୍ରିୟ/,hi:/प्रिय/,en:/Dear reader/}[lang]);
  assert.deepEqual(validate(JSON.parse(JSON.stringify(out))),out);
  assert.deepEqual(requestReview(out),out);
 });
 test('Preserve supplied '+lang+' original, title, byline and paragraph breaks',()=>{
  const d={...edition(),editorialLanguage:lang,editorialTitle:'Title',editorialText:'  ପ୍ରଥମ\n\nदूसरी\nThird  ',editorialByline:'Editor'};
  const out=requestReview(d);
  assert.equal(out.editorialText,d.editorialText);assert.equal(out.editorialByline,d.editorialByline);
  assert.equal(out.editorialTitle,d.editorialTitle);assert.equal(out.editorialGenerated,undefined);
  assert.equal(out.editorialPreparation,undefined);
 });
}
test('Preserve translation work, exceptions and anthology introductions',()=>{
 const variant={text:'Partial work',title:'',credit:''};
 const d={...edition(),editorialPreparation:{variants:{hi:variant}}};
 assert.deepEqual(requestReview(d).editorialPreparation.variants.hi,variant);
 d.editorialPreparation.translationException='Original only';
 assert.equal(requestReview(d).editorialPreparation.variants.en,undefined);
 assert.equal(requestReview({...anthology(),poems:d.poems}).editorialText,'');
});
