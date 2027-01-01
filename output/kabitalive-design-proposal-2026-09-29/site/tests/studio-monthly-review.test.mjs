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
import {authorDirectory} from '../assets/editor-workspace-model.mjs';
test('review includes draft-only poets and prefers saved portraits for the same author ID',()=>{
 const poem={authorId:'new-1',poet:'Sample Poet'},entry={name:poem.poet};
 const list=shared=>candidates(entry,authorDirectory([],shared,[poem]));
 assert.equal(list([])[0].id,poem.authorId);
 const saved={id:poem.authorId,name:poem.poet,portrait:{credit:'Author'}};
 assert.equal(list([saved]).length,1);
 assert.equal(list([saved])[0].portrait.credit,'Author');
});
