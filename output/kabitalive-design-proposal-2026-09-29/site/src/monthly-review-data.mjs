import * as s from 'firebase/firestore';
import {getStorage,ref,getBlob} from 'firebase/storage';

export function monthlyReviewData({db,auth,app}){
async function review(id){const d=await s.getDocFromServer(s.doc(db,'monthlyReviews',id));return d.exists()?d.data():{status:'received',issueMonth:'',revision:0};}
async function saveReview(id,status,issueMonth,expected){
 if(status==='declined')throw Error('Review the rejection email before sending.');
 const target=s.doc(db,'monthlyReviews',id);
 return s.runTransaction(db,async tx=>{
  const current=await tx.get(target),revision=current.exists()?current.data().revision:0;
  if(revision!==expected)throw Error('Another editor changed this entry. Reopen it to see the latest decision before saving.');
  const data={status,issueMonth,revision:revision+1,updatedAt:s.serverTimestamp(),updatedBy:auth.currentUser.email};
  tx.set(target,data);tx.set(s.doc(target,'history',String(data.revision)),data);
 });
}
async function history(id){const rows=await s.getDocsFromServer(s.query(s.collection(db,'monthlyReviews',id,'history'),s.orderBy('revision','desc'),s.limit(10)));return rows.docs.map(d=>d.data());}
async function submissionAsset(entry,kind){
 if(!['photo','artwork'].includes(kind)||!/^\w{20}$/.test(entry.id)||typeof entry.uid!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(entry.uid)||!entry[kind]?.size)throw Error('Attachment unavailable');
 return getBlob(ref(getStorage(app,'gs://kabita-live.firebasestorage.app'),`monthly-submissions/${entry.uid}/${entry.id}/${kind}`),5242880);
}

 async function entry(id){
  const row=await s.getDocFromServer(s.doc(db,'monthlySubmissions',id));
  if(!row.exists()||row.data().status!=='received')throw Error('Submission unavailable. Refresh the list.');
  return {...row.data(),id:row.id};
 }
 return {entry,review,saveReview,history,submissionAsset};
}
