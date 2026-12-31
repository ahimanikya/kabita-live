import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {blank,newEntry} from '../../../projects/site/assets/editor-workspace-model.mjs';
import {contentPackage,verifyRevision,digest} from './release-package.mjs';
import {prepareCover} from './prepare-release.mjs';
import {checkPackageCover} from './apply-release.mjs';
const sharp=createRequire(import.meta.url)('../../../projects/site/node_modules/sharp');
const bytes=await sharp({create:{width:30,height:20,channels:3,background:'blue'}}).jpeg().withMetadata({orientation:6}).toBuffer();
const art={path:'editor-artwork/2027-01/cover/12345678-1234-1234-1234-123456789abc',type:'image/jpeg',permission:true,alt:'A blue sky',credit:'Artist',size:bytes.length};
const entry={...newEntry('poem','one'),title:'Title',authorId:'writer-1',poet:'Poet',source:'Internal',text:'Original',selected:true,rights:true,proofread:true,profile:true,art:true,preparation:{textOnlyReason:'Original only',variants:{en:{title:'Variant',text:'Private version',credit:'Private credit'}}}};
delete entry.translations;
const draft={...blank(),month:'2027-01',issue:51,poems:Array.from({length:20},(_,i)=>({...entry,id:'work-'+i,title:'Title '+i})),reviewRequested:true,coverChecked:true,editorialChecked:true,coverArtwork:art};
const cover=await prepareCover(draft,2,bytes);
const params={poemStart:900,writerStart:500,knownWriters:[1],cover,revision:2};
test('lossless derivative respects orientation and strips metadata, source hash retained',async()=>{
 const meta=await sharp(cover.data).metadata();
 assert.equal(meta.format,'webp');assert.equal(meta.width,20);assert.equal(meta.height,30);
 assert.equal(meta.exif,undefined);assert.equal(cover.sourceSha256,digest(bytes));
 assert.deepEqual(await sharp(cover.data).raw().toBuffer(),await sharp(bytes).rotate().raw().toBuffer());
 await assert.rejects(prepareCover(draft,2,bytes.subarray(1)));
 await assert.rejects(prepareCover({...draft,coverArtwork:{...art,type:'image/png'}},2,bytes));
});
test('exact approval carries the cover, credit and alt without private storage path or reading translations',()=>{
 const current={month:draft.month,revision:2,stage:'preparation',draftJson:JSON.stringify(draft)};
 const approved=verifyRevision(current,{...current,approvedBy:'ahimanikya@gmail.com',purpose:'production-handoff'},draft.month,2);
 assert.equal(approved.coverReference,'');assert.deepEqual(approved.coverArtwork,art);
 const pkg=contentPackage(approved,params);
 checkPackageCover(approved,pkg,cover.src);
 assert.doesNotMatch(JSON.stringify(pkg),/editor-artwork|poem-translations|Private version/);
 assert.throws(()=>checkPackageCover(approved,pkg,'assets/stale.webp'));
});
test('no stale fallback, article conversion, incomplete review or mismatched uploads',()=>{
 for(const change of [{coverReference:'assets/old.webp'},{coverChecked:false},{poems:[{...entry,kind:'article'}]},
    {coverArtwork:{...art,path:art.path.replace('cover','poem')}},{coverArtwork:{...art,permission:false}},
    {coverArtwork:{...art,path:art.path.replace('2027-01','2026-12')}}])
   assert.throws(()=>contentPackage({...draft,...change},params));
 for(const change of [{cover:null},{revision:3},{cover:{...cover,src:'assets/stale.webp'}}])
   assert.throws(()=>contentPackage(draft,{...params,...change}));
});

test('prose with an image survives production separately from all 20 poem IDs',()=>{
 const article={...entry,id:'essay',kind:'article',category:'Book review',notes:'private note',text:'Body\n\nSecond',
  preparation:{artwork:{...art,path:art.path.replace('/cover/','/essay/')}}};
 const mixed={...draft,poems:[draft.poems[0],article,...draft.poems.slice(1)]};
 const image={src:'assets/poem-art/studio/2027-01/revision-2/essay.webp',width:500,height:600};
 assert.throws(()=>contentPackage(mixed,params),/article image/);
 const {operations}=contentPackage(mixed,{...params,artwork:{essay:image}});
 const prose=operations.find(o=>o.path.endsWith('issue-51-article-1.json')).value;
 assert.equal(prose.text,article.text);assert.equal(prose.artwork.credit,art.credit);
 assert.doesNotMatch(JSON.stringify(operations),/private note|editor-artwork/);
 assert.deepEqual(operations.find(o=>o.path.endsWith('edition.json')).value.poem_ids,Array.from({length:20},(_,i)=>900+i));
});
