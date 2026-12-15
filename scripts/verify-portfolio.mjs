// Run against the source tree or the built Pages output.
import {readFile,access} from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {resolve} from 'node:path';
const root=resolve(process.argv[2]||'.'),dir=resolve(root,'workflows/portfolio');
const load=file=>readFile(resolve(root,file),'utf8');
const src=await load('workflows/portfolio/folio.js');
const {items,pitch}=vm.runInNewContext(src.split('const tree=')[0]+';({items,pitch})');
assert.doesNotMatch(await load('catalog.html'), /href=["'][^"']*workflows\/portfolio/);
const home=await load('workflows/portfolio/index.html');
for(const file of ['folio.js','folio.css','overview.js','cases.js']){
  assert(home.replace(/\?v=[a-z0-9]+/gi,"").includes('"'+file+'"'));
  await access(resolve(dir,file));
}
const skills=new Set(JSON.parse(await load('workflows/catalog.json')).items.map(s=>s.id));
const ids=new Set(items.map(t=>t.id));
assert.equal(ids.size,items.length);
for(const g of [0,1,2])assert(items.some(t=>t.group===g));
for(const t of items){
  assert(t.method&&t.example&&t.limit&&t.action);
  if(t.art)await access(resolve(dir,pitch,'pitch-assets/innovation-'+t.art+'.png'));
  for(const href of [t.url,...Object.values(t.links)]){
    if(href.startsWith('https://')) continue;
    const [path,hash]=href.split('#');
    if(!path)assert(ids.has(hash),href);
    else await access(resolve(dir,path,path.endsWith('/')?'index.html':''));
    if(hash?.startsWith('workflows/'))assert(skills.has(hash.split('/')[1]),href);
  }
}
console.log('Portfolio references OK',ids.size);
const cases=vm.runInNewContext(await load('workflows/portfolio/cases.js')+';cases');
assert.equal(new Set(cases.map(c=>c.id)).size,cases.length);
for(const c of cases){
  assert(c.choice&&c.ai&&c.check&&c.question&&c.name);
  assert.equal(c.refs.length,groupsCount());
  c.refs.forEach((id,i)=>assert(items.some(t=>t.id===id&&t.group===i),id));
  for(const [file,alt,text] of [c.before,c.after]){
    assert(alt&&text);
    await access(resolve(dir,pitch,'pitch-assets/'+file+'.png'));
  }
}
function groupsCount(){return new Set(items.map(t=>t.group)).size}
console.log('Case comparisons OK',cases.length);
