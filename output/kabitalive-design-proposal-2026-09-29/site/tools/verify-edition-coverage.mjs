// Validate Studio's published issue index against the exact aggregate manifest
// being released. Export public routes only, never drafts or contributor data.
import {readFileSync} from 'node:fs';
import {publishedIssues} from '../assets/editor-workspace-data.mjs';
const {audience}=JSON.parse(readFileSync(process.argv[2]||'dist/runtime-config.json','utf8'));
if(!audience.enabled||!audience.policyReviewed)throw Error('Audience counter disabled');
const published=Object.keys(audience.publicPages);
const latest=Math.max(...published.map(p=>Number(/^\/issue-(\d+)\.html$/.exec(p)?.[1]||0)));
const issue=publishedIssues.find(i=>i.number===latest);
if(!issue)throw Error('Latest published issue missing from Studio statistics');
const poems=issue.poem_routes||issue.poem_ids.map(id=>'poem-'+id+'.html');
const paths=['/issue-'+latest+'.html',...poems.map(route=>'/'+route)];
if(!poems.length||new Set(paths).size!==paths.length)throw Error('Missing or duplicate statistics routes');
for(const path of paths){
 if(!/^\/(issue-\d+|poem-[A-Za-z0-9-]+)\.html$/.test(path)||!Object.hasOwn(audience.publicPages,path))
  throw Error('Missing public statistics route: '+path);
}
console.log(paths.join(' '));
