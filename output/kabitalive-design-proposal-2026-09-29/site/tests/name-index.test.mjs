import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nameIndex,indexLabel} from '../assets/name-index.mjs';
const names=['Dr. Ahimanikya Satapathy / ଅହିମାଣିକ୍ୟ ଶତପଥୀ','Binati Satapathy','Sujit Das','मीरा वर्मा','Kabir'];
const index=nameIndex(names,n=>n);
test('surname, native spellings, first name and subsets retain original identities',()=>{
 const by=(mode,letter,script='latin',subset)=>index.indexed({mode,letter,script},subset);
 assert.deepEqual(by('surname','S'),names.slice(0,2));
 assert.deepEqual(by('first','S'),[names[2]]);
 assert.deepEqual(by('surname','ଶ','or'),[names[0]]);
 assert.deepEqual(by('surname','व','hi'),[names[3]]);
 assert.deepEqual(by('surname','S','latin',[names[1]]),[names[1]]);
 assert.equal(indexLabel('Kabir','surname'),'Kabir');
 assert.equal(indexLabel('Sujit Kumar Das','surname'),'Das, Sujit Kumar');
});
