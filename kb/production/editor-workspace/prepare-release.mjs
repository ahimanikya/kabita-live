// Read-only production access. Writes a private local candidate; never pushes or publishes.
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
import {verifyRevision,contentPackage,digest,checkedCover,coverDestination} from './release-package.mjs';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../../..'),site=resolve(root,'projects/site'),require=createRequire(import.meta.url);
const decode=v=>v.stringValue??(v.integerValue!==undefined?Number(v.integerValue):v.booleanValue??v.timestampValue??null);
const fields=d=>Object.fromEntries(Object.entries(d.fields||{}).map(([k,v])=>[k,decode(v)]));
async function download(art,token) {
 const response=await fetch('https://storage.googleapis.com/storage/v1/b/kabita-live.firebasestorage.app/o/'+encodeURIComponent(art.path)+'?alt=media',{headers:{Authorization:'Bearer '+token}});
 if(!response.ok)throw Error('Private artwork download failed.');
 return Buffer.from(await response.arrayBuffer());
}
async function cleanImage(data,art){
 if(data.length!==art.size || data.length>5242880) throw Error('Artwork size changed.');
 const image=require(resolve(site,'node_modules/sharp'))(data,{failOn:'warning'});
 const meta=await image.metadata();
 if(!['jpeg','png','webp'].includes(meta.format)||art.type!=='image/'+meta.format||!meta.width||!meta.height||meta.pages>1)throw Error('Unsupported or mismatched artwork.');
 // Rotate before stripping EXIF. Preserve full dimensions, lettering and composition.
 return image.rotate().webp({lossless:true}).toBuffer({resolveWithObject:true});
}
export async function prepareCover(draft,revision,bytes){
 const art=checkedCover(draft);
 if(!art)throw Error('Expected a private cover.');
 const {data,info}=await cleanImage(bytes,art),sha256=digest(data);
 return {src:coverDestination(draft.month,revision,sha256),data,sha256,sourcePath:art.path,sourceSha256:digest(bytes),width:info.width,height:info.height};
}
export async function prepare(month,revision){
 if(!/^(20\d{2}-(0[1-9]|1[0-2])|toshali-2027)$/.test(month)||!Number.isInteger(revision)||revision<1)throw Error('Use a publication key and positive saved revision.');
 const h=require('../toshali-mail/cloud-helper.cjs');const account=h.dep('firebase-tools/lib/auth').getGlobalDefaultAccount();if(account?.user?.email!=='ahimanikya@gmail.com')throw Error('Use the existing owner account.');const token=await h.ownerToken(),api='https://firestore.googleapis.com/v1/'+h.db;
 const fetchDoc=async path=>fields((await h.request(api+'/'+path,{token})).data);
 const path=(month==='toshali-2027'?'editorAnthologies/':'editorIssues/')+month;
 if((await h.request(api+'/editorPublications/'+month,{token,allowed:[404]})).status!==404)throw Error('This edition is already published.');
 const current=await fetchDoc(path),approval=await fetchDoc('editorReleaseReviews/'+month+'-'+revision);
 const draft=verifyRevision(current,approval,month,revision);
 if(month!=='toshali-2027' && month>='2027-01'){
  const issues=JSON.parse(readFileSync(resolve(site,'content/editions/index.json')));
  const previous=issues.find(i=>i.number===draft.issue-1);
  if(!previous)throw Error('Publish the preceding issue before checking returning poets.');
  const ids=new Set((previous.listed_poem_ids||previous.poem_ids).map(i=>'writer-'+JSON.parse(readFileSync(resolve(site,'content/editions/issue-'+previous.number,'poem-'+i+'.json'))).writer_id));
  if(draft.poems.some(p=>p.kind==='poem'&&ids.has(p.authorId)))throw Error('A selected poet appeared in the preceding edition. Recheck the author before production.');
 }
 const output=resolve(root,'kb/artifacts/editor-releases',month,'revision-'+revision);if(existsSync(output))throw Error('This candidate already exists. Preserve it and compare its recorded hashes before preparing another.');
 if(!draft.coverArtwork && !existsSync(resolve(site,draft.coverReference)))throw Error('The complete cover file is missing.');
 const writers=JSON.parse(readFileSync(resolve(site,'data/writer-profiles.json')));const numbers=[];const scan=p=>{for(const e of readdirSync(p,{withFileTypes:true})){const name=join(p,e.name);if(e.isDirectory())scan(name);else if(/^poem-\d+\.json$/.test(e.name))numbers.push(Number(e.name.match(/\d+/)[0]));else if(p.endsWith('anthologies')&&e.name.endsWith('.json')){const d=JSON.parse(readFileSync(name));numbers.push(...(d.poems||[]).map(p=>p.id));}}};scan(resolve(site,'content'));
 const art={},files=[];
 const original=draft.coverArtwork?await download(draft.coverArtwork,token):null;
 const cover=original?await prepareCover(draft,revision,original):undefined;
 if(cover)files.push(cover);
 for(const p of draft.poems){
  const a=p.preparation?.artwork;if(!a)continue;
  if(!a.path.startsWith('editor-artwork/'+month+'/'+p.id+'/'))throw Error('Poem artwork scope differs.');
  const {data,info}=await cleanImage(await download(a,token),a);
  const src=`assets/poem-art/studio/${month}/revision-${revision}/${p.id}.webp`;
  art[p.id]={src,width:info.width,height:info.height};files.push({src,data,sha256:digest(data)});
 }
 const pkg=contentPackage(draft,{poemStart:Math.max(0,...numbers)+1,writerStart:Math.max(0,...writers.map(w=>w.id))+1,knownWriters:writers.map(w=>w.id),artwork:art,cover,revision});
 // Recheck after downloads. A concurrent edit invalidates the entire handoff.
 verifyRevision(await fetchDoc(path),approval,month,revision);
 mkdirSync(output,{recursive:true});for(const f of files){const dest=resolve(output,'site',f.src);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,f.data,{flag:'wx'});}
 if(original)writeFileSync(resolve(output,'private-cover-original'),original,{flag:'wx',mode:0o600});
 const save=(name,data)=>writeFileSync(resolve(output,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 save('integration-package.json',pkg);save('private-reviewed-draft.json',draft);save('receipt.json',{month,revision,sourceDraftSha256:digest(current.draftJson),approval,packageSha256:digest(JSON.stringify(pkg)),assets:files.map(({src,sha256})=>({src,sha256})),cover:cover?{path:cover.src,sha256:cover.sha256,sourceSha256:cover.sourceSha256}:{path:draft.coverReference,sha256:digest(readFileSync(resolve(site,draft.coverReference)))},published:false});
 console.log(JSON.stringify({candidate:output,revision,files:files.length,published:false}));
}
if(process.argv[1]===fileURLToPath(import.meta.url))prepare(process.argv[2],Number(process.argv[3])).catch(e=>{console.error(e.message);process.exitCode=1;});
