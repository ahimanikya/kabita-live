import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {blank,anthology,validate,newEntry,visualReview,preparationTasks,requestReview,hasPortrait,requiresIssueArt} from '../assets/editor-workspace-model.mjs';
const draft=()=>({...blank(),month:'2027-02',issue:52,poems:[{...newEntry('poem','p1'),authorId:'new-test',poet:'A Writer',title:'River',text:'Verse',profile:true,art:true}]});
const version='12345678-1234-1234-1234-123456789abc';
const image={path:'editor-artwork/2027-02/editorial-1/'+version,size:3,type:'image/png',permission:true,credit:'Artist',alt:'River'};
const portrait={...image,path:'editor-portraits/new-test/'+version};
const author={id:'new-test',portrait,name:'A Writer'};
test('monthly review distinguishes editorial, portrait, and entry art',()=>{
 const d=draft();d.editorialChecked=true;d.poems[0].preparation={textOnlyReason:'Poem only'};
 assert.deepEqual(visualReview(d).tasks.map(t=>t.field),['editorial-art','portrait-review']);
 assert.ok(preparationTasks(d).some(t=>t.field==='portrait-review'));
 assert.equal(visualReview({...d,month:'2027-01'}).tasks.length,0);
 assert.equal(visualReview(anthology()).tasks.length,0);
});
test('photographs require a matching identity and private permission',()=>{
 const d=draft();
 for(const a of [{id:'other',photo:'assets/writers/1.webp'},{...author,portrait:{...portrait,permission:false}},{...author,portrait:{...portrait,path:portrait.path.replace('new-test','new-other')}}])assert.equal(visualReview(d,[a]).tasks.length,2);
 for(const a of [author,{id:'new-test',photo:'assets/writers/test.webp'}])assert.equal(visualReview(d,[a]).tasks.length,1);
});
test('round-trip all slots and reject misplaced artwork',()=>{
 const d=draft();d.editorialPreparation={illustrations:Object.fromEntries([1,2,3].map(n=>['editorial-'+n,{...image,path:image.path.replace('editorial-1','editorial-'+n)}]))};
 const copy=validate(JSON.parse(JSON.stringify(d)));
 assert.deepEqual(copy.editorialPreparation.illustrations,d.editorialPreparation.illustrations);
 assert.deepEqual(visualReview(copy,[author]).tasks,[]);
 for(const bad of [image.path.replace('2027-02','2027-01'),image.path.replace('editorial-1','editorial-2'),image.path.replace('editorial-1','cover')]){
  d.editorialPreparation.illustrations['editorial-1'].path=bad;assert.throws(()=>validate(d));
 }
});
test('exceptions must be separate, visible, nonblank and bounded',()=>{
 const d=draft();d.editorialPreparation={translationException:'No translation',illustrationException:' '};d.poems[0].portraitException=' ';
 assert.equal(visualReview(validate(d)).tasks.length,2);
 d.editorialPreparation.illustrationException='Letter without imagery';d.poems[0].portraitException='Poet declined';
 const r=visualReview(validate(d));assert.equal(r.tasks.length,0);assert.equal(r.exceptions.length,2);assert.match(r.exceptions[1],/Poet declined/);
 d.poems[0].portraitException='x'.repeat(1001);assert.throws(()=>validate(d));
});
test('editors may request feedback with generated editorial and missing images',()=>{
 const d=draft();d.poems=Array.from({length:20},(_,i)=>({...d.poems[0],id:'p'+i,authorId:'new-'+i}));
 const review=requestReview(d);assert.ok(review.reviewRequested);assert.ok(review.editorialGenerated);assert.equal(visualReview(review).tasks.length,21);
});
test('approval rechecks author records and private image availability',async()=>{
 const d=draft(),ctx=vm.createContext({publishedAuthors:[],hasPortrait,requiresIssueArt,visualReview,s:{doc:()=>1},db:{},artworkBlob:async()=>new Blob(['abc']),portraitBlob:async()=>new Blob(['abc']),URL,Image:class{async decode(){}}});
 const source=readFileSync('src/editor-workspace-service.mjs','utf8').split('export async function issueAuthors')[1];
 vm.runInContext('async function issueAuthors'+source.replaceAll('export ',''),ctx);
 assert.throws(()=>ctx.assertReviewIdentity({...d,month:'2027-01'},d.month,d),/does not match/);
 assert.throws(()=>ctx.assertReviewIdentity(d,d.month,{...d,issue:51}),/does not match/);
 ctx.assertReviewIdentity(d,d.month,d);
 const lookup=async()=>({exists:()=>true,data:()=>author});
 await assert.rejects(ctx.verifyIssueImages(d,lookup),/illustration/);
 d.editorialPreparation={illustrations:{'editorial-1':image}};
 await assert.rejects(ctx.verifyIssueImages(d,async()=>({exists:()=>false})),/needs a portrait/);
 await ctx.verifyIssueImages(d,lookup);
 ctx.portraitBlob=async()=>new Blob(['']);
 await assert.rejects(ctx.verifyIssueImages(d,lookup),/verify the portrait/);
 ctx.artworkBlob=async()=>{throw Error()};
 await assert.rejects(ctx.verifyIssueImages(d,lookup),/illustration unavailable/);
});
