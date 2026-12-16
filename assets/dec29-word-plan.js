(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WordlyDec29Words=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const start='2026-12-17',end='2026-12-29',track='dec29-2026-v1';
 const rows=[
  ['17','预热摸底','teacher-2026-10-13-writing','环境强化'],
  ['18','方法巩固','teacher-2026-10-14-writing-sprint','环境冲刺'],
  ['19','定位与选择','teacher-2026-11-02-writing','教育强化'],
  ['20','阶段检测一','teacher-2026-11-03-writing','教育表达'],
  ['21','修复首测','teacher-2026-10-16-writing','犯罪与社会'],
  ['22','地图与标题','teacher-2026-10-28-writing','科技强化'],
  ['23','难句与抗干扰','teacher-2026-10-29-writing','科技应用'],
  ['24','阶段检测二','teacher-2026-11-09-writing','社会话题'],
  ['25','复测与迁移','teacher-2026-10-21-writing','文化话题'],
  ['26','综合提取','teacher-2026-10-26-writing','政府与环境'],
  ['27','最后整场检测','teacher-2026-11-13-writing','媒体话题'],
  ['28','考前减量','teacher-2026-10-13-writing','熟词回顾'],
  ['29','考试日','','']
 ];
 const dayOf=at=>Number.isFinite(at)?new Date(at+8*3600000).toISOString().slice(0,10):'';
 const dayDiff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
 const unique=items=>{const seen=new Set();return items.filter(i=>i&&!i.optional&&i.entryId&&!seen.has(i.entryId)&&seen.add(i.entryId));};
 function build(old,p1,wang,vocab){
  const reading=unique(old.filter(t=>t.subject==='reading').flatMap(t=>t.items)),listening=wang.filter(w=>!w.needsReview&&w.en&&w.zh&&!w.en.includes('/'));
  const tasks=[],days=[];
  rows.forEach(([d,focus,writingSource,topic],i)=>{
   const day='2026-12-'+d,reduced=d==='28',exam=d==='29';
   days.push({day,track,kind:exam?'exam':reduced?'taper':'study',title:focus,wordCount:exam?0:reduced?15:40,reviewLimit:exam?0:reduced?5:10});
   if(exam)return;
   const sliceIndex=reduced?0:i;
   const listenCount=reduced?2:5,readingCount=reduced?4:10,writingCount=reduced?2:10,oralCount=reduced?5:10;
   const add=(subject,title,mode,items,note,strictSpelling=false)=>tasks.push({id:'dec29-'+day+'-'+subject,day,track,subject,title,mode,items:items.map((item,n)=>({key:subject+'-'+(n+1),entryId:item.entryId,label:item.label})),note,strictSpelling,shuffle:true});
   const listen=[...p1.slice(sliceIndex*5,sliceIndex*5+listenCount).map((e,n)=>({entryId:e.id,label:'P1答案词 · 第'+(sliceIndex*5+n+1)+'词'})),...listening.slice(sliceIndex*5,sliceIndex*5+listenCount).map((e,n)=>({entryId:'exam-807-'+e.id,label:'807复习 · 第'+(sliceIndex*5+n+1)+'词'}))];
   add('listening','听力复习 · P1＋807 · '+listen.length+'词','audio',listen,'先听音写英文，再核对含义与词性。乱序检测，保留首次答案；只练本日小组，不补整套旧任务。',true);
   add('reading','阅读同替 · 复习组'+(i+1)+' · '+readingCount+'词','meaning',reading.slice(sliceIndex*10,sliceIndex*10+readingCount),'看英文回忆中文核心义，再核对同义替换；不要求把全部阅读词默写。沿用本机原词表，缺失项会标明，不能当作已掌握。');
   const write=unique(old.find(t=>t.id===writingSource)?.items||[]).slice(0,writingCount);
   add('writing','写作复习 · '+topic+' · '+write.length+'词','spelling',write,'先中文→英文，再口头造一个相关句子。其他正确表达可自评，原输入始终保留；不把拼写一致自动当作写作会用。');
   const oral=vocab.slice(sliceIndex*10,sliceIndex*10+oralCount).map((e,n)=>({entryId:'exam-oral-'+e.id,label:'口语转换 · 第'+(sliceIndex*10+n+1)+'条'}));
   add('speaking','晚间口语转换 · '+oral.length+'条','spelling',oral,'先看中文直接口述，再输入英文表达核对。简单正确表达也可以；可用替换表达自评。此处记录本日提取，原口语词汇转换记录保留。');
  });
  return {tasks,days};
 }
 function library(existing,words,vocab,canonical=words){
  const seen=new Set(existing.map(e=>e.id)),out=[...existing];
  const append=e=>{if(!seen.has(e.id)){seen.add(e.id);out.push(e);}};
  const byEnglish=new Map(words.map(w=>[String(w.en).toLowerCase(),w]));
  for(const original of canonical.filter(w=>w.book==='wang807-public-v1')){const w=byEnglish.get(original.en.toLowerCase())||original;append({id:'exam-807-'+original.id,kind:'vocabulary',status:w.needsReview?'needs-check':'ready',en:w.en,zh:w.zh,accepted:w.accepted||[]});}
  for(const v of vocab)append({id:'exam-oral-'+v.id,kind:'vocabulary',status:'ready',en:v.en,zh:v.zh,accepted:v.alternatives||[],correction:v.tip||''});
  return out;
 }
 function reviewTask(day,all,current,entries){
  if(day<start||day>=end)return null;
  const limit=day==='2026-12-28'?5:10,id='dec29-review-'+day,known=new Map(entries.map(e=>[e.id,e])),refs=new Map(),records=new Map();
  const merge=(entryId,record)=>{
   if(!record?.first||!record.latest)return;
   const old=records.get(entryId);records.set(entryId,{first:!old||record.first.at<old.first.at?record.first:old.first,latest:!old||record.latest.at>old.latest.at?record.latest:old.latest});
  };
  for(const t of all){if(t.day>day)continue;for(const item of t.items){if(item.optional)continue;refs.set(item.entryId,item);merge(item.entryId,current.tasks?.[t.id]?.items?.[item.key]);}}
  for(const [taskId,t] of Object.entries(current.tasks||{}))if(/^dec29-review-\d{4}-\d{2}-\d{2}$/.test(taskId)&&taskId.slice(-10)<=day){for(const [key,r] of Object.entries(t.items||{}))if(key.startsWith('due-'))merge(key.slice(4),r);}
  const selected=[],seen=new Set();
  const add=(entryId)=>{if(seen.has(entryId)||selected.length>=limit)return;seen.add(entryId);selected.push({key:'due-'+entryId,entryId,label:'到期复测 · '+(refs.get(entryId)?.label||'已练词项')});};
  // Keep this day's answered scope stable even as other work creates new mistakes.
  for(const key of Object.keys(current.tasks?.[id]?.items||{}))if(key.startsWith('due-'))add(key.slice(4));
  const candidates=[];
  for(const [entryId,r] of records){
   const e=known.get(entryId);if(!e||e.kind==='knowledge'||e.status!=='ready'||!e.en||!e.zh)continue;
   const first=dayOf(r.first.at),last=dayOf(r.latest.at);if(first>day||last>day)continue;
   const elapsed=dayDiff(day,first),lastOffset=dayDiff(last,first),due=[1,2,6].some(n=>n<=elapsed&&n>lastOffset);
   if(!r.latest.correct||due)candidates.push({entryId,wrong:!r.latest.correct,at:r.latest.at});
  }
  candidates.sort((a,b)=>Number(b.wrong)-Number(a.wrong)||a.at-b.at||a.entryId.localeCompare(b.entryId));
  for(const c of candidates)add(c.entryId);
  return {id,day,track,subject:'review',title:'到期与错词复测 · 最多'+limit+'项',mode:'spelling',items:selected,note:'只从已练过的记录生成：先错词，再按首次练习后第1、2、6天复习；漏做的到期词仍可进入后续复测。未练过的旧任务不整批堆入。复测会更新本轮已练源词项的最新结果，首次答案保留；历史老师任务不改动。',shuffle:true,reviewGenerated:true};
 }
 function recordResult(current,task,key,result,all,record){
  let next=record(current,task,key,result);if(!task.reviewGenerated)return next;
  const entryId=task.items.find(i=>i.key===key)?.entryId;
  for(const source of all){if(source.track!==track||source.reviewGenerated||source.day>task.day)continue;
   for(const item of source.items)if(item.entryId===entryId&&current.tasks?.[source.id]?.items?.[item.key]){
    if(source.strictSpelling&&result.correct&&result.judgement!=='auto')continue;
    next=record(next,source,item.key,result);
   }
  }return next;
 }
 return {start,end,track,rows,build,library,reviewTask,recordResult,dayOf};
});
