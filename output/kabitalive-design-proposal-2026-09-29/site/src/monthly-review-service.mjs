import {monthlyReviewData} from './monthly-review-data.mjs';
import {getFunctions,httpsCallable} from 'firebase/functions';
import {initializeApp,deleteApp} from 'firebase/app';
import {initializeAuth,inMemoryPersistence,browserPopupRedirectResolver,GoogleAuthProvider,signInWithPopup,signOut} from 'firebase/auth';
import * as s from 'firebase/firestore';
import {ensureAppCheck} from './app-check.mjs';
import {siteRuntimeAllowed} from './vendor/utkal-responses/firebase-site.mjs';
let app,auth,db;
export async function prepare(config){
 if(!siteRuntimeAllowed(config.firebase,'kabita-live',location))throw Error('Sign-in is available on the published website only.');
 if(app)return;
 app=initializeApp(config.firebase,'monthly-private-review');
 auth=initializeAuth(app,{persistence:inMemoryPersistence,popupRedirectResolver:browserPopupRedirectResolver});
 db=s.getFirestore(app);
 try{await ensureAppCheck(app,config.firebase);}catch(e){await close();throw e;}
}
export async function login(){
 const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
 const {user}=await signInWithPopup(auth,provider);
 try{
  const access=await s.getDocFromServer(s.doc(db,'monthlyReviewers',user.email));
  if(!user.emailVerified||!access.exists()||access.data().enabled!==true)throw Error('Access not enabled');
  return user.email;
 }catch{await signOut(auth);throw Error('This Google account does not have access to the Kabita monthly review desk.');}
}
export async function entries(after){
 const q=s.query(s.collection(db,'monthlySubmissions'),s.where('status','==','received'),s.orderBy(s.documentId()),...(after?[s.startAfter(after)]:[]),s.limit(25));
 const rows=await s.getDocsFromServer(q);return Promise.all(rows.docs.map(async d=>{const decision=await s.getDocFromServer(s.doc(db,'monthlyReviews',d.id));return {id:d.id,...d.data(),decisionStatus:decision.data()?.status||'received',issueMonth:decision.data()?.issueMonth||''};}));
}
export async function close(){if(auth)await signOut(auth);if(db)await s.terminate(db);if(app)await deleteApp(app);app=auth=db=null;}

export async function editorial(data){return (await httpsCallable(getFunctions(app,'asia-south1'),'editorialAction')(data)).data;}

const data=()=>monthlyReviewData({db,auth,app});
export const review=(...args)=>data().review(...args);
export const history=(...args)=>data().history(...args);
export const saveReview=(...args)=>data().saveReview(...args);
export const submissionAsset=(...args)=>data().submissionAsset(...args);
