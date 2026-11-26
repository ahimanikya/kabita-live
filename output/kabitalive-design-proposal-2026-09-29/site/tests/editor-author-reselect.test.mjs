import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../assets/editor-workspace.mjs',import.meta.url),'utf8');
const callback=source.match(/const choose=(a=>\{[^\n]+\});/)[1];
function select(p,a){const noop=()=>{};return Function('p','remember','changed','render','$','a',`(${callback})(a);`)(p,noop,noop,noop,()=>({focus:noop}),a);}
test('reselecting the same author preserves the supplied byline and biography',()=>{
 const p={authorId:'writer-482',poet:'ଅହିମାଣିକ୍ୟ ଶତପଥୀ',authorBio:'Entry-specific biography',profile:true};
 select(p,{id:'writer-482',name:'Ahimanikya Satapathy / ଅହିମାଣିକ୍ୟ ଶତପଥୀ',bio:''});
 assert.equal(p.poet,'ଅହିମାଣିକ୍ୟ ଶତପଥୀ');assert.equal(p.authorBio,'Entry-specific biography');assert.equal(p.profile,false);
});
test('selecting a different author adopts the selected identity',()=>{
 const p={authorId:'writer-1',poet:'Previous',authorBio:'Previous biography'};
 select(p,{id:'writer-482',name:'Selected name',bio:'Selected biography'});
 assert.equal(p.authorId,'writer-482');assert.equal(p.poet,'Selected name');assert.equal(p.authorBio,'Selected biography');
});
