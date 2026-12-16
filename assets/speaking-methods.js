(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./speaking-methods-data.js'):root.WordlySpeakingMethodsData);if(typeof module==='object'&&module.exports)module.exports=api;else root.WordlySpeakingMethods=api;})(typeof globalThis!=='undefined'?globalThis:this,function(builtins){
 'use strict';
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x),text=(x,max=20000)=>typeof x==='string'?x.slice(0,max):'',num=x=>Number.isFinite(+x)?Math.max(0,+x):0;
 const safe=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fields=['question','keywords','firstAnswer','problems','correction','reKeywords','reAnswer','transfer','checks','step','started','submitted'];
 const checks=['我回答的是这道题，重点没有跑偏','我给了具体细节或例子','我检查了时态、人称和单复数','我回听了重复、停顿和重音','我已尝试脱稿重答'];
 const stepNames=['看方法','列关键词','首次录音','回听检查','脱稿重答','迁移与保存'];
 function lesson(value){
  if(!obj(value)||!safe(value.id)||![1,2,3].includes(value.part)||!text(value.title,200).trim())return null;
  const out={id:value.id,part:value.part,title:text(value.title,200),origin:text(value.origin,300),focus:text(value.focus,4000),warning:text(value.warning,3000)};
  for(const k of ['method','stems','questions'])out[k]=(Array.isArray(value[k])?value[k]:[]).slice(0,k==='questions'?30:20).map(x=>text(x,3000)).filter(Boolean);
  return out.method.length&&out.questions.length?out:null;
 }
 function normalize(value){
  const v=obj(value)?value:{},out={lessons:{},progress:{}};
  for(const [id,row] of Object.entries(obj(v.lessons)?v.lessons:{})){const l=lesson(row);if(l&&id===l.id)out.lessons[id]={...l,updated:num(row.updated)};}
  for(const [id,p] of Object.entries(obj(v.progress)?v.progress:{})){
   if(!safe(id)||!obj(p))continue;const draft={};
   for(const k of fields){const f=p.draft?.[k];if(obj(f))draft[k]={value:text(f.value),at:num(f.at)};}
   const attempts=new Map();
   for(const a of Array.isArray(p.attempts)?p.attempts:[]){if(!obj(a)||!safe(a.id))continue;const snapshot={};for(const k of fields)snapshot[k]=text(a.snapshot?.[k]);
    attempts.set(a.id,{id:a.id,at:num(a.at),snapshot,recordings:(Array.isArray(a.recordings)?a.recordings:[]).filter(safe),selfReported:true});}
   out.progress[id]={draft,attempts:[...attempts.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))};
  }
  return out;
 }
 const choose=(a,b)=>!a?b:!b?a:b.at>a.at?b:b.at<a.at?a:JSON.stringify(a).localeCompare(JSON.stringify(b))>=0?a:b;
 function mergeState(left,right){
  const a=normalize(left),b=normalize(right),out=normalize(a);
  for(const [id,l] of Object.entries(b.lessons)){const old=out.lessons[id];if(!old||l.updated>old.updated)out.lessons[id]=l;}
  for(const [id,p] of Object.entries(b.progress)){
   const old=out.progress[id]||{draft:{},attempts:[]},draft={};for(const k of fields){const x=choose(old.draft[k],p.draft[k]);if(x)draft[k]=x;}
   const attempts=new Map();for(const x of [...old.attempts,...p.attempts])if(!attempts.has(x.id))attempts.set(x.id,x);
   out.progress[id]={draft,attempts:[...attempts.values()].sort((x,y)=>x.at-y.at||x.id.localeCompare(y.id))};
  }return out;
 }
 function patch(value,id,updates,at=Date.now()){
  if(!safe(id))throw Error('练习标识无效。');const s=normalize(value),p=s.progress[id]||{draft:{},attempts:[]};
  for(const [k,v] of Object.entries(updates)){if(fields.includes(k))p.draft[k]={value:text(String(v??'')),at};}
  s.progress[id]=p;return s;
 }
 function submit(value,id,attemptId,recordings=[],at=Date.now()){
  if(!safe(attemptId))throw Error('练习记录标识无效。');const s=normalize(value),p=s.progress[id];if(!p)throw Error('请先开始练习。');
  const snapshot={};for(const k of fields)snapshot[k]=p.draft[k]?.value||'';
  if(snapshot.submitted==='yes')throw Error('这一轮已保存，返回列表可开始新一轮。');
  if(!snapshot.firstAnswer.trim()&&!snapshot.reAnswer.trim()&&!recordings.length)throw Error('请先录音并确认入库，或留下自己的回答/转写，再保存练习。');
  if(!p.attempts.some(x=>x.id===attemptId))p.attempts.push({id:attemptId,at,snapshot,recordings:recordings.filter(safe),selfReported:true});
  p.draft.submitted={value:'yes',at};return normalize(s);
 }
 function importPack(value,pack){
  if(!obj(pack)||pack.schema!=='wordly-speaking-methods'||pack.version!==1||!Array.isArray(pack.lessons)||pack.lessons.length>200)throw Error('请选择有效的口语方法练习包。');
  const incoming={lessons:{},progress:{}};
  for(const row of pack.lessons){const l=lesson(row);if(!l)throw Error('练习包中存在无效题目，未导入。');incoming.lessons[l.id]={...l,updated:num(row.updated)};}
  if(pack.progress!==undefined){if(!obj(pack.progress))throw Error('练习记录格式无效。');incoming.progress=pack.progress;}
  return mergeState(value,incoming);
 }
 function exportPack(value){const s=normalize(value);return {schema:'wordly-speaking-methods',version:1,lessons:Object.values(s.lessons),progress:s.progress,exportedAt:new Date().toISOString()};}
 function allLessons(value){return [...builtins,...Object.values(normalize(value).lessons)];}
 let config={getState:()=>({}),setState:()=>false,notify:()=>{},recordMarkup:()=>'',startRecording:async()=>false,stopRecording:()=>{},isBusy:()=>false,getEvidence:async()=>[],navigate:()=>false},node=null,active=null,selectedPart=0,timer=null,remaining=0,recordTimer=false,concealed=false;
 const state=()=>normalize(config.getState()),draft=()=>state().progress[active?.id]?.draft||{},val=k=>draft()[k]?.value||'';
 function configure(value){config={...config,...value};}
 function status(message,error=false){const e=node?.querySelector('[data-sm-status]');if(e){e.textContent=message;e.classList.toggle('sm-error',error);}else config.notify(message);}
 function persist(value){const ok=config.setState(value);status(ok?'已保存到当前浏览器':'保存失败，请复制笔记或导出备份后再离开。',!ok);return ok;}
 function capture(){
  if(!node?.isConnected||!active)return true;const updates={};
  for(const e of node.querySelectorAll('[data-sm-field]'))if(val(e.dataset.smField)!==e.value)updates[e.dataset.smField]=e.value;
  const boxes=[...node.querySelectorAll('[data-sm-check]')];if(boxes.length){const value=JSON.stringify(boxes.map(e=>e.checked));if(val('checks')!==value)updates.checks=value;}
  return !Object.keys(updates).length||persist(patch(state(),active.id,updates));
 }
 function stopClock(){if(timer)clearInterval(timer);timer=null;if(recordTimer)config.stopRecording();recordTimer=false;}
 function beforeNavigate(){if(!capture())return false;if(timer||config.isBusy()){status('请先停止计时和录音。',true);return false;}node=null;return true;}
 function beforeRender(){if(!node?.isConnected)return true;if(timer||config.isBusy())return false;return capture();}
 function context(){if(!active)return null;return {part:active.part,topicId:active.id,topic:active.title,question:val('question')||active.questions[0],methodStage:+val('step')===4?'retake':'first',methodStarted:num(val('started'))};}
 function mount(target){node=target;active=null;draw();}
 function textarea(key,label,placeholder=''){return `<label>${esc(label)}<textarea data-sm-field="${key}" placeholder="${esc(placeholder)}">${esc(val(key))}</textarea></label>`;}
 function recording(){return '<div data-recorder-host>'+config.recordMarkup()+'</div>';}
 function timerMarkup(){const step=+val('step');return '<div class="sm-controls"><strong class="sm-timer" role="timer" aria-live="off" data-sm-timer>00:00</strong>'+(step!==2?'<button class="btn light" data-sm-action="prepare">准备计时60秒</button>':'')+(step!==1?'<button class="btn" data-sm-action="record">计时并录音（'+(active.part===2?'120':active.part===1?'30':'60')+'秒）</button>':'')+'<button class="btn light" data-sm-action="stop">停止计时/录音</button></div>';}
 function draw(){
  if(!node)return;let content='<div class="sm-layout"><div class="heading"><div><div class="eyebrow">METHOD → PRACTICE → RETRY</div><h1>口语方法跟练</h1><p>方法、题目、关键词与录音放在一起。练习记录保留首答与重答；浏览不会自动算练过。</p></div></div>';
  content+='<div class="sm-toolbar"><button class="btn light" data-sm-action="home">← 全部方法</button><div class="sm-controls"><label class="sm-file">导入我的练习包<input type="file" accept=".json,application/json" data-sm-import></label><button class="btn light" data-sm-action="export">导出方法与练习记录</button></div></div><p role="status" class="sm-status" data-sm-status></p>';
  if(!active){
   content+='<div class="sm-controls">'+[0,1,2,3].map(p=>`<button class="btn ${selectedPart===p?'':'light'}" data-sm-part="${p}">${p?'Part '+p:'全部'}</button>`).join('')+'</div><div class="sm-cards">';
   for(const l of allLessons(state()).filter(l=>!selectedPart||l.part===selectedPart)){const p=state().progress[l.id],count=p?.attempts.length||0;content+=`<article class="sm-card"><span class="sm-tag">PART ${l.part} · ${l.id.startsWith('personal-')?'我的素材':'方法训练'}</span><h3>${esc(l.title)}</h3><p>${esc(l.method[0])}</p><small>${count?'已保存'+count+'轮 · 自报练习，不等于自动评分':'尚未保存练习'}</small><button class="btn" data-sm-open="${esc(l.id)}">${p&&p.draft.submitted?.value!=='yes'?'继续本轮':'开始跟练'}</button></article>`;}
   content+='</div><p class="sm-muted">通用方法为重新整理的训练支架。私人素材导入后只存在当前浏览器；备份JSON不含录音。Part 1/3计时用于练习，不是固定考试答题时限。</p>';
  }else{
   const step=Math.max(0,Math.min(5,+val('step')||0));
   content+=`<div class="sm-steps" aria-label="练习步骤">${stepNames.map((n,i)=>`<button data-sm-step="${i}" ${i===step?'aria-current="step"':''}>${i+1} ${n}</button>`).join('')}</div><article class="sm-work"><span class="sm-tag">PART ${active.part} · ${esc(active.title)}</span><h2>${esc(val('question')||active.questions[0])}</h2>`;
   if(step===0){content+=`<label>选择本轮题目<select data-sm-question>${active.questions.map(q=>`<option ${q===(val('question')||active.questions[0])?'selected':''}>${esc(q)}</option>`).join('')}</select></label><h3>回答路线</h3><ol>${active.method.map(x=>'<li>'+esc(x)+'</li>').join('')}</ol><p class="sm-example">${esc(active.focus)}</p><details><summary>常用表达支架</summary><ul>${active.stems.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></details><p>${esc(active.warning)}</p><small>${esc(active.origin)}</small>`;}
   if(step===1){content+='<h3>只列关键词，不写完整稿</h3><p>合适的时间线、两三个具体细节、一个结果。想不起复杂词就换简单表达。</p>'+timerMarkup()+textarea('keywords','本轮关键词','例如：时间 / 人物 / 行动 / 细节 / 结果。请填自己的真实内容。');}
   if(step===2){content+='<h3>第一次完整说完</h3><p>少量停顿可以继续。不要因为一个词卡住就重启；停止后先试听，再确认入库或下载。</p><details open><summary>本轮关键词</summary><p class="sm-keyword-list">'+esc(val('keywords'))+'</p></details>'+timerMarkup()+recording()+textarea('firstAnswer','首答原话或转写（可选）','有录音可以不填全文；文字练习请留下自己的首次回答。');}
   if(step===3){let chosen=[];try{chosen=JSON.parse(val('checks')||'[]');}catch{}content+='<h3>回听：只抓最影响表达的三个问题</h3>'+recording()+'<div class="sm-checks">'+checks.map((x,i)=>`<label><input type="checkbox" data-sm-check ${chosen[i]?'checked':''}>${esc(x)}</label>`).join('')+'</div>'+textarea('problems','哪里跑题、哪里卡住、哪句语法需要改？')+textarea('correction','修正表达与理由','只改关键句；保留首次回答原样。');}
   if(step===4){content+='<h3>合上原提纲，重新组织</h3><p>先用一分钟重列关键词，再脱稿讲；方法和首答在这一步收起。Part 2以约1分40秒至2分钟为训练目标，不为凑时长加废话。</p>'+timerMarkup()+'<div data-sm-rekeywords class="'+(concealed?'sm-hide':'')+'">'+textarea('reKeywords','一分钟重列关键词')+'</div>'+recording()+textarea('reAnswer','重答原话或转写（可选）');}
   if(step===5){content+='<h3>换题检验能不能迁移</h3><p>换一道相关题，只保留能支持新题的细节。Part 3可间隔约10分钟后脱稿重答；不把熟练背诵当作迁移。</p><p class="sm-example">可选换题：'+esc(active.questions.find(q=>q!==val('question'))||active.questions[0])+'</p>'+textarea('transfer','换题重点 / 今天带走的两条表达')+'<button class="btn" data-sm-action="submit" '+(val('submitted')==='yes'?'disabled':'')+'>'+(val('submitted')==='yes'?'本轮已保存':'保存本轮练习')+'</button><p class="sm-muted">只记实际完成的内容；没有口述证据或回答文本时不会生成练习记录。不自动评雅思分数。</p>';}
   content+='<div class="sm-controls">'+(step?'<button class="btn light" data-sm-step="'+(step-1)+'">← 上一步</button>':'')+(step<5?'<button class="btn" data-sm-step="'+(step+1)+'">下一步 →</button>':'')+'</div></article>';
   const attempts=state().progress[active.id]?.attempts||[];if(attempts.length)content+='<section class="sm-history"><h3>之前的练习（'+attempts.length+'轮）</h3>'+attempts.map((a,i)=>'<details><summary>'+esc(new Date(a.at).toLocaleString('zh-CN'))+' · 第'+(i+1)+'轮</summary><pre>'+esc('题目：'+a.snapshot.question+'\n首答：'+a.snapshot.firstAnswer+'\n回听问题：'+a.snapshot.problems+'\n修正：'+a.snapshot.correction+'\n重答：'+a.snapshot.reAnswer+'\n迁移：'+a.snapshot.transfer+'\n录音标识：'+a.recordings.join(', '))+'</pre><button class="btn light" data-sm-audio="'+esc(a.id)+'">回听本轮已入库录音</button><div data-sm-history-audio="'+esc(a.id)+'"></div></details>').join('')+'</section>';
  }
  node.innerHTML=content+'</div>';node.onclick=handleClick;node.oninput=()=>capture();node.onchange=handleChange;
 }
 async function countdown(seconds,record){
  if(timer||config.isBusy()){status('请先停止当前计时或录音。',true);return;}if(!capture())return;
  if(record){const started=await config.startRecording();if(!started){status('录音未开始，请查看麦克风提示。',true);return;}concealed=+val('step')===4;if(concealed)node.querySelector('[data-sm-rekeywords]')?.classList.add('sm-hide');}
  recordTimer=record;const end=Date.now()+seconds*1000;remaining=seconds;
  const update=()=>{remaining=Math.max(0,Math.ceil((end-Date.now())/1000));const target=node?.querySelector('[data-sm-timer]');if(target)target.textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');if(!remaining){stopClock();status(record?'本段录音已结束，请试听后确认入库。':'准备结束，可以开始完整回答。');}};
  timer=setInterval(update,250);update();
 }
 async function handleClick(event){
  const target=event.target.closest('[data-sm-action],[data-sm-open],[data-sm-step],[data-sm-part],[data-sm-audio]');if(!target||!node?.contains(target))return;
  try{
   if(target.dataset.smAction==='stop'){stopClock();if(config.isBusy())config.stopRecording();status('计时已停止。');return;}
   if(timer||config.isBusy()){status('请先停止计时和录音。',true);return;}if(!capture())return;
   if(target.dataset.smPart!==undefined){selectedPart=+target.dataset.smPart;draw();return;}
   if(target.dataset.smOpen){active=allLessons(state()).find(x=>x.id===target.dataset.smOpen);if(!active)return;const p=state().progress[active.id];if(!p||p.draft.submitted?.value==='yes'){const initial=Object.fromEntries(fields.map(k=>[k,'']));Object.assign(initial,{step:'0',question:active.questions[0],started:String(Date.now())});if(!persist(patch(state(),active.id,initial)))return;}concealed=false;draw();return;}
   if(target.dataset.smStep!==undefined){if(persist(patch(state(),active.id,{step:target.dataset.smStep})))draw();return;}
   if(target.dataset.smAudio){const a=state().progress[active.id]?.attempts.find(x=>x.id===target.dataset.smAudio);const host=node.querySelector('[data-sm-history-audio="'+target.dataset.smAudio+'"]');if(config.showRecordings)await config.showRecordings(host,a?.recordings||[]);return;}
   const action=target.dataset.smAction;
   if(action==='home'){active=null;draw();}
   if(action==='prepare')await countdown(60,false);
   if(action==='record')await countdown(active.part===2?120:active.part===1?30:60,true);
   if(action==='submit'){
    let evidence=[];try{evidence=await config.getEvidence(active.id,num(val('started')));}catch(error){if(!val('firstAnswer').trim()&&!val('reAnswer').trim())throw error;}
    const id=globalThis.crypto?.randomUUID?.()||'a-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    if(persist(submit(state(),active.id,id,evidence))){draw();status('本轮已保存。首答、修正、重答分别保留。');}
   }
   if(action==='export'){const blob=new Blob([JSON.stringify(exportPack(state()),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Wordly-口语方法与练习记录.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }catch(error){status(error.message,true);}
 }
 async function handleChange(event){
  const file=event.target.closest('[data-sm-import]');
  if(file){try{if(timer||config.isBusy())throw Error('请先停止计时和录音。');if(!capture())return;const f=file.files?.[0];if(!f)return;if(f.size>2*1024*1024)throw Error('练习包超过2MB，请选择口语方法专用JSON。');const pack=JSON.parse(await f.text());if(persist(importPack(state(),pack))){active=null;draw();status('练习包已导入；重复导入不会重置已有练习。');}}catch(error){status(error.message,true);}return;}
  if(event.target.matches('[data-sm-question]')){if(persist(patch(state(),active.id,{question:event.target.value})))draw();}else capture();
 }
 return {normalize,mergeState,patch,submit,importPack,exportPack,allLessons,configure,mount,beforeNavigate,beforeRender,context};
});
