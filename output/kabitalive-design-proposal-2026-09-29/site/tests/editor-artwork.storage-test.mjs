import test,{before,after,beforeEach} from 'node:test';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,deleteDoc,serverTimestamp,Timestamp} from 'firebase/firestore';
import {ref,uploadBytes,getBytes,deleteObject,listAll} from 'firebase/storage';
let env;
const email='pbiswal804@gmail.com',month='2027-01';
const ctx=(uid='a',mail=email,verified=true)=>env.authenticatedContext(uid,{email:mail,email_verified:verified,firebase:{sign_in_provider:'google.com'}});
const admin=(path,d)=>env.withSecurityRulesDisabled(c=>setDoc(doc(c.firestore(),path),d));
const grant=(c,id)=>doc(c.firestore(),'editorArtworkGrants',id);
const data=()=>({month,entry:'cover',type:'image/png',size:3,uid:'a',createdAt:serverTimestamp()});
const file=(c,id,entry='cover',m=month)=>ref(c.storage(),['editor-artwork',m,entry,id].join('/'));
const put=(r,n=3,type='image/png')=>uploadBytes(r,new Uint8Array(n),{contentType:type});
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-kabita-live',firestore:{rules:fs.readFileSync('firestore.rules','utf8')},storage:{rules:fs.readFileSync('storage.rules','utf8')}})});
beforeEach(async()=>{await env.clearFirestore();await env.clearStorage();await admin('monthlyReviewers/'+email,{enabled:true});await admin('editorWorkspace/config',{enabled:true});await admin('editorIssues/'+month,{stage:'preparation'})});
after(async()=>env.cleanup());
test('one scoped draft grant allows immutable upload, no access to grants',async()=>{
 const c=ctx(),id=randomUUID(),g=grant(c,id),f=file(c,id);
 await assertFails(put(f));await assertSucceeds(setDoc(g,data()));
 await assertFails(getDoc(g));await assertFails(setDoc(g,data()));await assertFails(deleteDoc(g));
 for(const other of [file(ctx('b'),id),file(c,id,'poem-2'),file(c,id,'cover','2027-02'),file(env.unauthenticatedContext(),id)])await assertFails(put(other));
 await assertFails(put(f,4));await assertFails(put(f,3,'image/webp'));await assertSucceeds(put(f));
 await assertSucceeds(getBytes(f));await assertFails(put(f));await assertFails(deleteObject(f));await assertFails(listAll(ref(c.storage(),'editor-artwork/'+month)));
 await assertFails(getBytes(file(env.unauthenticatedContext(),id)));
});
test('invalid grant, editor, workspace or publication fails closed',async()=>{
 const c=ctx();
 for(const x of [ctx('a',email,false),ctx('a','nobody@example.org'),env.unauthenticatedContext()])await assertFails(setDoc(grant(x,randomUUID()),data()));
 for(const patch of [{uid:'b'},{entry:'../x'},{month:'2027-02'},{type:'text/plain'},{size:5242881},{extra:true},{createdAt:Timestamp.fromMillis(1)}])await assertFails(setDoc(grant(c,randomUUID()),{...data(),...patch}));
 for(const p of ['monthlyReviewers/'+email,'editorWorkspace/config']){await admin(p,{enabled:false});await assertFails(setDoc(grant(c,randomUUID()),data()));await admin(p,{enabled:true})}
 for(const dt of [-180000,180000]){const id=randomUUID();await admin('editorArtworkGrants/'+id,{...data(),createdAt:Timestamp.fromMillis(Date.now()+dt)});await assertFails(put(file(c,id)))}
 const id=randomUUID();await assertSucceeds(setDoc(grant(c,id),data()));await admin('editorPublications/'+month,{published:true});await assertFails(put(file(c,id)));await assertFails(setDoc(grant(c,randomUUID()),data()));
});
