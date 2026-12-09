(() => {
 const grid=document.getElementById('workflowSkills');if(!grid)return;
 const search=document.getElementById('workflowSearch'),count=document.getElementById('workflowResultCount'),dialog=document.getElementById('workflowSkillDialog');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let items=[],current=null,source='',request=0;
 function render(){
  const q=search.value.trim().toLocaleLowerCase();
  const filtered=items.filter(s=>[s.id,s.title,s.purpose,s.scenario,s.scope,...s.tags].join(' ').toLocaleLowerCase().includes(q));
  count.textContent=`${filtered.length} / ${items.length} 项工作流`;
  grid.innerHTML=filtered.map(s=>`<article class="workflow-card"><div class="workflow-card-head"><span class="workflow-type">skill</span><span class="workflow-scope">${esc(s.scope)}</span></div><div><h2>${esc(s.title)}</h2><code class="workflow-id">${esc(s.id)}</code></div><p>${esc(s.purpose)}</p><div class="workflow-scenario"><strong>适用场景</strong><p>${esc(s.scenario)}</p></div><div class="workflow-tags">${s.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div><div class="workflow-actions"><button type="button" class="workflow-action" data-view-skill="${esc(s.id)}" aria-label="查看 ${esc(s.title)} 的 Skill">查看 Skill</button><a class="workflow-action" href="${esc(s.download)}" download>下载技能包</a></div></article>`).join('')||'<p class="empty">没有匹配的工作流，试试“课程”“审核”或“报告”。</p>';
 }
 async function open(id){
  const skill=items.find(s=>s.id===id);if(!skill)return;
  const token=++request;current=skill;source='';
  document.getElementById('workflowDialogTitle').textContent=skill.title;
  document.getElementById('workflowDialogId').textContent=skill.id;
  document.getElementById('workflowDialogMeta').innerHTML=[['用途',skill.purpose],['适用场景',skill.scenario],['输入',skill.input],['产出',skill.output]].map(([h,t])=>`<div><dt>${esc(h)}</dt><dd>${esc(t)}</dd></div>`).join('');
  const note=document.getElementById('workflowDialogNote');note.hidden=!skill.note;note.textContent=skill.note;
  document.getElementById('workflowDialogDownload').href=skill.download;
  document.getElementById('workflowSkillSource').textContent='正在读取 SKILL.md…';document.getElementById('workflowCopyStatus').textContent='';
  if(!dialog.open)dialog.showModal();
  try{const response=await fetch(skill.document);if(!response.ok)throw Error('Skill 文档读取失败');const value=await response.text();if(token!==request)return;source=value;document.getElementById('workflowSkillSource').textContent=value;}
  catch(error){if(token===request)document.getElementById('workflowSkillSource').textContent='文档暂时无法读取，请下载技能包查看完整内容。';}
 }
 function sync(){const id=location.hash.match(/^#workflows\/([a-z0-9-]+)$/)?.[1];if(id&&items.length){if(current?.id!==id||!dialog.open)open(id);}else if(dialog.open)dialog.close();}
 search.addEventListener('input',render);
 grid.addEventListener('click',e=>{const b=e.target.closest('[data-view-skill]');if(b)location.hash='workflows/'+b.dataset.viewSkill;});
 document.getElementById('workflowCloseSkill').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{request++;current=null;if(/^#workflows\//.test(location.hash))history.replaceState(null,'',location.pathname+location.search+'#workflows');});
 document.getElementById('workflowCopySkill').addEventListener('click',async()=>{const status=document.getElementById('workflowCopyStatus');if(!source){status.textContent='文档尚未读取完成。';return;}try{await navigator.clipboard.writeText(source);status.textContent='已复制 SKILL.md';}catch{status.textContent='当前浏览器无法复制，可下载技能包获取内容。';}});
 addEventListener('hashchange',sync);
 fetch('workflows/catalog.json?v=workflow1209').then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{items=data.items;document.getElementById('workflowSkillCount').textContent=items.length;render();sync();}).catch(()=>{grid.innerHTML='<p class="empty">工作流清单暂时无法读取，请刷新后重试。</p>';count.textContent='读取失败';});
})();
