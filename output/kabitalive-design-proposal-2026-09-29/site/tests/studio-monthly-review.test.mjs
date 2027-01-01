import {test} from 'node:test';
import assert from 'node:assert/strict';
import {candidates} from '../assets/editor-review.mjs';
import {monthlyReviewData} from '../src/monthly-review-data.mjs';
test('possible author matches include shared records, aliases and claimed IDs without linking namesakes',()=>{
 const rows=[{id:'new-1',name:'Author One'},{id:'writer-2',name:'Editor / Author One'},{id:'writer-3',name:'Another Author'}];
 assert.deepEqual(candidates({name:' AUTHOR   ONE '},rows),rows.slice(0,2));
 assert.deepEqual(candidates({name:'Author'},rows),[]);
 assert.deepEqual(candidates({authorId:'3'},rows),[rows[2]]);
});
test('Studio cannot reject by saving a normal review decision',async()=>{
 const desk=monthlyReviewData({});
 await assert.rejects(desk.saveReview('test','declined','',0),/email/);
 await assert.rejects(desk.submissionAsset({id:'../private'},'photo'),/unavailable/);
});
