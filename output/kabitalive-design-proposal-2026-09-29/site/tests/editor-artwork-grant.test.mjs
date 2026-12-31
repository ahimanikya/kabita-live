import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateArtwork} from '../assets/editor-preparation.mjs';
import vm from 'node:vm';
const f=readFileSync('src/editor-workspace-service.mjs','utf8').split('export async function uploadArtwork')[1].split('export async function artworkBlob')[0].replace("const {validateArtwork}=await import('../assets/editor-preparation.mjs');",'');
const version='12345678-1234-1234-1234-123456789abc';
function fixture({uid='test-uid',deny=false}={}){
 const events=[];
 const s={doc:(db,k,id)=>[db,k,id],serverTimestamp:()=>'<server>',setDoc:async(...args)=>{events.push(['set',...args]);if(deny)throw Error('Denied')}};
 const ctx=vm.createContext({auth:{currentUser:uid?{uid}:null},storage:'bucket',db:'db',s,crypto:{randomUUID:()=>version},validateArtwork,ref:(b,p)=>[b,p],uploadBytes:async(...args)=>events.push(['upload',...args])});
 vm.runInContext('async function uploadArtwork'+f,ctx);
 return {events,request:(month='2027-01',entry='cover',type='image/webp')=>ctx.uploadArtwork(month,entry,{size:100,type},'Credit','Alt')};
}
for(const entry of ['cover','jan27-or-01','submission-ab123']){
 test('exact per-file grant before upload '+entry,async()=>{const x=fixture(),m=await x.request('2027-01',entry);assert.deepEqual(JSON.parse(JSON.stringify(x.events)),[['set',['db','editorArtworkGrants',version],{uid:'test-uid',month:'2027-01',entry,type:'image/webp',size:100,createdAt:'<server>'}],['upload',['bucket','editor-artwork/2027-01/'+entry+'/'+version],{size:100,type:'image/webp'},{contentType:'image/webp'}]]);assert.equal(m.path,x.events[1][1][1]);});
}
test('failed grant prevents upload',async()=>{const x=fixture({deny:true});await assert.rejects(x.request(),/Denied/);assert.deepEqual(x.events.map(e=>e[0]),['set'])});
test('invalid file prevents grant',async()=>{const x=fixture();await assert.rejects(x.request('2027-01','cover','text/html'));assert.equal(x.events.length,0)});
test('sign-out prevents grant and upload',async()=>{const x=fixture({uid:null});await assert.rejects(x.request(),/Sign in/);assert.equal(x.events.length,0)});
test('anthology unchanged',async()=>{const x=fixture();await x.request('toshali-2027');assert.deepEqual(x.events.map(e=>e[0]),['upload'])});
test('private artwork preserves the response MIME type and rejects wrong size or type',async()=>{
 const source=readFileSync('src/editor-workspace-service.mjs','utf8').split('export async function artworkBlob')[1].split('export async function reviewQueue')[0].replace("const {validateArtwork}=await import('../assets/editor-preparation.mjs');",'');
 const data={path:'editor-artwork/2027-01/cover/'+version,size:3,type:'image/png',alt:'Cover',credit:'Studio',permission:true};
 const blob=new Blob(['abc'],{type:data.type});
 const getBlob=async(path,limit)=>limit===undefined?blob:blob.slice(0,limit);
 const load=vm.runInNewContext('(async function artworkBlob'+source+')',{storage:'bucket',validateArtwork,getBlob,ref:(b,p)=>p});
 assert.equal(await load(data),blob);
 await assert.rejects(load({...data,type:'image/webp'}));await assert.rejects(load({...data,size:4}));
});
