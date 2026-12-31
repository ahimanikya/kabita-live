import {editableIssue} from './editorial-policy.mjs';

export function poemCount(draft) {
  return draft.poems.filter(entry => entry.kind === 'poem' || entry.kind === undefined).length;
}

export function monthlyQuota(draft) {
  if (draft.format === 'kabita-anthology-draft-v1' || draft.month === 'toshali-2027' ||
      draft.month < '2027-01') return '';
  const difference = 20 - poemCount(draft);
  if (!difference) return '';
  const count = Math.abs(difference);
  return `${difference > 0 ? 'Add' : 'Remove'} ${count} poem${count === 1 ? '' : 's'} to reach 20.`;
}

// Use year/month only. No browser-local midnight or date-of-month rollover.
function indiaMonthIndex(now) {
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: 'numeric'
  }).formatToParts(now);
  const number = type => Number(parts.find(part => part.type === type).value);
  return number('year') * 12 + number('month') - 1;
}

function monthKey(index) {
  return `${Math.floor(index / 12)}-${String(index % 12 + 1).padStart(2, '0')}`;
}

export async function chooseMonth(cloud, defaultMonth, now = new Date()) {
  const index = indiaMonthIndex(now);
  const current = monthKey(index);
  const keys = new Set([defaultMonth, ...[-2, -1, 0, 1, 2].map(offset => monthKey(index + offset))]);
  const rows = await Promise.all([...keys].sort().map(async month => {
    const saved = await cloud.load(month);
    if (!saved) return null;
    const publication = await cloud.publication?.(month);
    return {month, issue: saved.issue, readOnly: !editableIssue(month, saved, publication)};
  }));
  const options = rows.filter(Boolean);
  const editable = options.filter(row => !row.readOnly);
  const choice = editable.find(row => row.month >= current) || editable[editable.length - 1];
  return {month: choice?.month || defaultMonth, options};
}

// Only confirmed central identities establish a repeat across scripts.
export function previousPoets(draft, issues) {
  if (!draft || draft.month < '2027-01' || draft.month === 'toshali-2027') return [];
  const previous = issues.find(x => x.number === draft.issue - 1);
  const ids = new Set((previous?.writer_ids || []).map(id => 'writer-' + id));
  return draft.poems.filter(p => p.kind !== 'article' && ids.has(p.authorId)).map(p => ({
    id:p.id, field:'author-search', kind:'content',
    message:p.poet+' appeared in issue '+previous.number+'. Check the credit or choose another poet for this month.'
  }));
}

export function filterAuthors(rows,query,filter,work){
 const key=s=>s.normalize('NFC').toLocaleLowerCase().replace(/[\u200b-\u200d]/g,'').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
 const words=key(query).split(/\s+/);
 return rows.filter(a=>{
  if(filter==='draft'&&!work.has(a.id))return false;
  if(filter==='new'&&!a.id.startsWith('new-'))return false;
  if(filter==='published'&&!a.id.startsWith('writer-'))return false;
  const name=key(a.name);
  return words.every(w=>/^\d+$/.test(w)?a.id==='writer-'+w:name.includes(w));
 });
}
