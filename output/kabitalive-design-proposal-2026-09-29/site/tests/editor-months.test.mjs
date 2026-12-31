import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseMonth, monthlyQuota, poemCount} from '../assets/editor-months.mjs';

test('only poems and legacy entries count toward the January 2027 target', () => {
  const draft = {month: '2027-01', poems: [{kind: 'article'}, {kind: 'unknown'}, ...Array.from({length: 18}, () => ({}))]};
  assert.equal(poemCount(draft), 18);
  assert.equal(monthlyQuota(draft), 'Add 2 poems to reach 20.');
  draft.poems.push({kind: 'poem'});
  assert.equal(monthlyQuota(draft), 'Add 1 poem to reach 20.');
  draft.poems.push({kind: 'poem'});
  assert.equal(monthlyQuota(draft), '');
  draft.poems.push({kind: 'poem'});
  assert.equal(monthlyQuota(draft), 'Remove 1 poem to reach 20.');
  assert.equal(monthlyQuota({...draft, month: '2026-12'}), '');
  assert.equal(monthlyQuota({...draft, month: 'toshali-2027', format: 'kabita-anthology-draft-v1'}), '');
});

const beforeMidnight = new Date('2026-12-31T18:29:59Z');
const afterMidnight = new Date('2026-12-31T18:30:00Z');
const issues = {'2026-12': {issue: 50}, '2027-01': {issue: 51}, '2027-02': {issue: 52}};
const cloud = {load: async key => issues[key]};

test('India month boundary takes precedence over browser time and stale default', async () => {
  assert.equal((await chooseMonth(cloud, '2027-02', beforeMidnight)).month, '2026-12');
  assert.equal((await chooseMonth(cloud, '2026-12', afterMidnight)).month, '2027-01');
});

test('published December stays visible and January takes precedence over February', async () => {
  const loads = [], publications = [];
  const result = await chooseMonth({
    load: async key => { loads.push(key); return issues[key]; },
    publication: async key => { publications.push(key); return {published: key === '2026-12'}; }
  }, '2026-12', beforeMidnight);
  assert.deepEqual(result, {month: '2027-01', options: [
    {month: '2026-12', issue: 50, readOnly: true},
    {month: '2027-01', issue: 51, readOnly: false},
    {month: '2027-02', issue: 52, readOnly: false}
  ]});
  assert.equal(new Set(loads).size, loads.length);
  assert.deepEqual(publications.sort(), Object.keys(issues));
});

test('latest past editable draft wins, then default without creating missing drafts', async () => {
  const now = new Date('2027-03-12T12:00:00Z');
  const saved = {...issues, '2027-02': {issue: 52, stage: 'published'}};
  const service = {load: async key => saved[key]};
  assert.equal((await chooseMonth(service, '2026-12', now)).month, '2027-01');
  assert.deepEqual(await chooseMonth({load: async () => null}, '2026-12', now),
    {month: '2026-12', options: []});
  assert.equal((await chooseMonth({...service, publication: async () => ({published: true})}, '2026-12', now)).month, '2026-12');
});

test('publication read errors never silently unlock a draft', async () => {
  await assert.rejects(chooseMonth({...cloud, publication: async () => { throw Error('Unavailable'); }},
    '2026-12', beforeMidnight), /Unavailable/);
});

import {previousPoets} from '../assets/editor-months.mjs';
test('previous issue poet cannot repeat in another language, but prose is separate',()=>{
 const issues=[{number:50,writer_ids:[37]}];
 const d={month:'2027-01',issue:51,poems:[{kind:'poem',authorId:'writer-37',id:'odia',poet:'ଜୟନ୍ତିକା'},{kind:'article',authorId:'writer-37',id:'review'},{id:'new',poet:'Jayantika',authorId:'new-1'}]};
 assert.deepEqual(previousPoets(d,issues).map(t=>t.id),['odia']);
 assert.deepEqual(previousPoets({...d,issue:52},issues),[]);
 assert.deepEqual(previousPoets({...d,month:'toshali-2027'},issues),[]);
});

import {filterAuthors} from '../assets/editor-months.mjs';
test('directory matches multilingual names, identity numbers and draft membership separately',()=>{
 const rows=[{id:'writer-482',name:'Ahimanikya Satapathy / ଅହିମାଣିକ୍ୟ ଶତପଥୀ'},{id:'writer-48',name:'Other'},{id:'new-a',name:'Other'}];
 const draft=new Map([['new-a',[{}]]]);
 for(const q of ['satapathy ahi','ଅହିମାଣିକ୍ୟ','#482'])assert.deepEqual(filterAuthors(rows,q,'all',draft),[rows[0]]);
 assert.deepEqual(filterAuthors(rows,'48','all',draft),[rows[1]]);
 assert.deepEqual(filterAuthors(rows,'other','draft',draft),[rows[2]]);
 assert.deepEqual(filterAuthors(rows,'other','published',draft),[rows[1]]);
 assert.deepEqual(filterAuthors(rows,'','new',draft),[rows[2]]);
});
