#!/usr/bin/env node
/** Validates workflow definitions, not execution success. */
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const catalog=JSON.parse(await readFile(new URL('workflows/catalog.json',root),'utf8'));
const model=JSON.parse(await readFile(new URL('workflows/flows.json',root),'utf8'));
assert.equal(model.execution,'definition-only');
const skills=new Map(catalog.items.map(s=>[s.id,s]));assert.equal(skills.size,catalog.items.length,'Duplicate skill id');
const covered=new Set();
for(const group of model.groups){
 for(const id of group.skillIds){assert(skills.has(id),'Unknown skill '+id);assert(!covered.has(id),'Multiple primary groups: '+id);covered.add(id);assert.equal(skills.get(id).primaryWorkflow,group.id);}
}
assert.equal(covered.size,skills.size,'Unclassified skill');
const workflowIds=new Set();let stages=0;
for(const flow of model.workflows){
 assert(!workflowIds.has(flow.id),'Duplicate workflow');workflowIds.add(flow.id);
 const byId=new Map(flow.stages.map(s=>[s.id,s]));assert.equal(byId.size,flow.stages.length,'Duplicate stage');
 const visiting=new Set(),done=new Set(),ancestors=new Map();
 function visit(id){assert(byId.has(id),'Missing dependency '+id);assert(!visiting.has(id),'Cycle at '+id);if(done.has(id))return;visiting.add(id);const all=new Set();for(const dep of byId.get(id).dependsOn){visit(dep);all.add(dep);for(const x of ancestors.get(dep))all.add(x);}ancestors.set(id,all);visiting.delete(id);done.add(id);}
 for(const stage of flow.stages){visit(stage.id);stages++;
  assert(stage.input.length&&stage.output.length&&stage.gate.trim(),'Missing handoff/gate');
  assert(['sequence','parallel','choose-one'].includes(stage.mode));
  assert(['agent','review','script','external','authorized-action'].includes(stage.automation));
  if(stage.mode!=='sequence')assert(stage.skills.length>=2,'Branch must name alternatives');
  for(const id of stage.skills)assert(skills.has(id),'Unknown skill '+id);
  if(stage.skills.includes('commit-and-publish'))assert.equal(stage.automation,'authorized-action');
 }
 const producers=new Map();for(const s of flow.stages)for(const out of s.output){assert(!producers.has(out),'Ambiguous artifact producer '+out);producers.set(out,s.id);}
 for(const s of flow.stages)for(const input of s.input){const source=producers.get(input);if(source)assert(ancestors.get(s.id).has(source),`${flow.id}/${s.id}: input ${input} not produced by a dependency`);}
 for(const id of flow.support)assert(skills.has(id),'Unknown support skill');
}
console.log(JSON.stringify({status:'passed',validation:'definitions-only',workflows:workflowIds.size,skills:skills.size,stages,groups:model.groups.length,checks:['full skill classification','known references','acyclic dependencies','artifact handoffs','explicit alternatives','authorized release stage']}));
