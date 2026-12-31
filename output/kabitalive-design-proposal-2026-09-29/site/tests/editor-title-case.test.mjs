import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,newEntry,validate,titleTasks,titleChecks,isCapsTitle,portraitInitial,preparationTasks,requestReview,anthology} from '../assets/editor-workspace-model.mjs';
const draft=()=>({...blank(),issue:52,month:'2027-02',editorialTitle:'WINTER',editorialLanguage:'or',editorialPreparation:{variants:{en:{title:'NEW YEAR',text:'Essay',credit:'Editors'}}},poems:[{...newEntry('poem','a'),title:'A POEM'},{...newEntry('article','b'),title:'MY ESSAY'}]});
test('case detection ignores uncased writing and checks accented titles',()=>{
 for(const s of ['','ମନ','नदी','2027 !!','A Poem','River of ICE','I Am'])assert.equal(isCapsTitle(s),false);
 for(const s of ['OH GOD, I AM CONFUSED !!','ÉTÉ','WARRIOR\'S MISSIVE','2027 — ICE','AI'])assert.ok(isCapsTitle(s));
});
test('all monthly title fields have a destination including blank translations',()=>{
 const d=draft();assert.deepEqual(titleTasks(d).map(t=>t.field),['field-title','field-title','field-editorialTitle','editorial-translation-en']);
 assert.ok(titleChecks(d).some(c=>c.field==='editorial-translation-hi'));
 assert.equal(preparationTasks(d).filter(t=>t.message.includes('all caps')).length,4);
 assert.deepEqual(titleTasks({...d,month:'2027-01'}),[]);assert.deepEqual(titleTasks({...anthology(),poems:d.poems}),[]);
});
test('intentional case applies to the exact title and survives a saved revision',()=>{
 const d=draft();for(const c of titleChecks(d))if(c.flag)c.owner[c.key]=c.title;
 const saved=validate(JSON.parse(JSON.stringify(d)));assert.deepEqual(titleTasks(saved),[]);
 saved.poems[0].title='ANOTHER TITLE';saved.editorialPreparation.variants.en.title='JANUARY';
 assert.equal(titleTasks(validate(saved)).length,2);assert.equal(validate(saved).poems[0].keepCapsTitle,undefined);
 assert.equal(saved.poems[1].title,'MY ESSAY');
});
test('capitalization checks allow feedback without silently rewriting a submission',()=>{
 const d=draft();d.poems=Array.from({length:20},(_,i)=>({...newEntry('poem','p'+i),poet:'A Poet',authorId:'new-'+i,title:'LOVE',text:'Verse'}));
 const review=requestReview(d);assert.ok(review.reviewRequested);assert.equal(review.poems[0].title,'LOVE');assert.ok(titleTasks(review).length>=20);
});
test('portrait badges have two English letters without changing the byline',()=>{
 for(const [name,initial] of [
  [' “alice Brown”','AB'],['ସୌଭାଗିନୀ ପରିଡା','SP'],['ପ୍ରତିମା','PR'],['श्रेया राय','SR'],['émile','EM'],['ß','SS'],['',''],
  ['Dr. Rashmi Rekha Behera','RB'],['Nirbhay','NI'],['ନିର୍ଭୟ','NI'],['X','XX'],['श्री राम कुमार','RK'],
  ['अक्षय / Akshay B.','AB'],['ବିନୋଦ (Vinod Mishra)','VM'],['ଡଃ ଅକ୍ଷୟ ବେହେରା','AB'],['P. D. James','PJ']
 ])assert.equal(portraitInitial(name),initial,name);
});
