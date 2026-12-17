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

 const readingQuestions=[
  [
   ['Bus fares rose after the subsidy ended.','Bus travel became more expensive.',0,'票价上涨就是乘车费用增加。','The council raised the fares.',2,'原句说票价上涨，未交代由谁调价。'],
   ['The grant was set up to foster local business growth.','The grant led to an increase in the number of local firms.',2,'目的是促进增长，原句没有交代实际结果。','The grant was intended to help local businesses develop.',0,'foster growth 和 help businesses develop 都表达设立补助的目的。'],
   ['Online sales boomed while shop sales fell.','Sales increased both online and in shops.',1,'线上销售猛增，但门店销售下降。','Online sales grew rapidly.',0,'boomed 在这里表示快速增长。']
  ],
  [
   ['River levels soared overnight.','The river rose sharply overnight.',0,'soar 表示大幅上升，sharply 保留了幅度。','The river level increased only slightly overnight.',1,'soared 与 only slightly 冲突。'],
   ['The library added two study rooms without renovating the existing ones.','The library upgraded its existing study rooms.',1,'added two 是增设，原来的房间明确没有翻修。','Two additional study rooms became available.',0,'added two 与 two additional 表达同一增量。'],
   ['Complaints prompted the council to initiate a review.','The review showed that the service had improved.',2,'原句给出了启动审查的原因，没交代审查结果。','The council launched a review in response to complaints.',0,'prompted 是促使，initiate a review 等于启动审查。']
  ],
  [
   ['Travel vouchers were offered to encourage staff to cycle to work.','Staff were offered an incentive to commute by bike.',0,'代金券是鼓励骑车通勤的激励。','More staff cycled after receiving the vouchers.',2,'原句只有激励措施，没有公布行为变化。'],
   ['Lower interest rates stimulated demand for new homes.','Demand fell after interest rates were reduced.',1,'stimulated demand 表示需求受到拉动，与 fell 冲突。','Lower borrowing costs drove demand for new homes.',0,'文中是降息拉动住房需求，题干用 borrowing costs 转述。'],
   ['A motion sensor activates the lights when someone enters.','The lights are activated by sound.',1,'触发条件是有人进来时检测到动作。','The lights turn on when motion is detected.',0,'activate the lights 在这里就是开灯。']
  ],
  [
   ['The retailer reduced its prices, but its sales continued to decline.','The retailer lowered its prices and sales recovered.',1,'降价属实，但销售仍在下滑。','The retailer cut prices while sales were still falling.',0,'cut prices 对应 reduced its prices，falling 对应 decline。'],
   ['The grant paid for equipment. The report gave no employment figures.','The grant reduced job losses.',2,'设备获得资金，但报告没有就业数据。','The report included the number of jobs lost.',1,'原句明确说没有就业数据。'],
   ['A tax deduction reduced the amount of income subject to tax.','Less of the income was taxable after the deduction.',0,'这里 deduction 减少的是应税收入。','The deduction increased taxable income.',1,'减少与增加方向相反。']
  ],
  [
   ['The new shelter alleviated overcrowding, but some families still had nowhere to stay.','The shelter eliminated the housing problem.',1,'alleviate 是缓解，仍有人没有住处。','The shelter eased some of the pressure on housing.',0,'eased some of the pressure 保留了部分缓解的程度。'],
   ['After treatment, the symptoms vanished within a week.','The symptoms disappeared within seven days.',0,'vanished 和 disappeared 在这里都指症状完全消失。','The symptoms diminished but were still present after a week.',1,'原句说明一周内已经消失。'],
   ['A sea wall was built to mitigate the impact of storms.','The sea wall reduced storm damage by half.',2,'mitigate 描述建设目的，原句没有量化效果。','The wall was designed to lessen the effects of storms.',0,'designed to 和 was built to 都在说明目的。']
  ],
  [
   ['The disease was eradicated on the island, but cases remained on the mainland.','The disease disappeared from both areas.',1,'岛上根除和大陆仍有病例同时成立。','No cases of the disease remained on the island.',0,'eradicated 的适用范围只有岛上。'],
   ['The software uses a sophisticated model, but users only click one button.','The software is difficult for users to operate.',1,'模型复杂，操作却只需点一个按钮。','The software runs a sophisticated model developed by a university.',2,'原句没有交代开发者。'],
   ['The animals survive in harsh winters with little food.','The animals can live through difficult winter conditions.',0,'harsh 指环境严酷，difficult winter conditions 保留原义。','The animals find more food in winter than in summer.',2,'原句没有对比冬夏的食物数量。']
  ],
  [
   ['The new booking system makes it easier to arrange an appointment.','The system facilitates appointment booking.',0,'facilitate 意为使某事更容易。','The system reduced waiting times by two weeks.',2,'预约更容易，等待时间变化没有说明。'],
   ['The report covers every region but leaves out earlier years.','The report is comprehensive in both geography and time.',1,'覆盖全部地区，但缺少早期年份。','Every region is included in the report.',0,'covers every region 和 every region is included 对应。'],
   ['Despite months of observation, a reliable pattern remained elusive.','By the end of the study, researchers had found a clear pattern.',1,'remained elusive 表示研究结束时仍难以找到。','The observations took place at several sites.',2,'原句没有交代观测地点数量。']
  ],
  [
   ['The application was straightforward and most people completed it unaided.','Most applicants needed help with the application.',1,'most ... unaided 表示多数人独立完成。','For most people, the application could be completed without help.',0,'without help 是 unaided 的转述。'],
   ['The scheme benefited residents by lowering their energy bills.','One advantage of the scheme was lower household energy costs.',0,'benefited residents 的具体方式是降低能源开支。','The scheme made a profit in its first year.',2,'居民受益，项目是否盈利和时间范围均未提及。'],
   ['The museum described the donated maps as valuable to researchers.','The maps could be sold for a high price.',2,'对研究有价值不能推出市场售价。','The museum regarded the maps as useful for research.',0,'valuable to researchers 在此表达研究用途。']
  ],
  [
   ['The treatment was effective at relieving pain, but it did not cure the illness.','The treatment was useful for reducing pain.',0,'effective 的范围是止痛；减少疼痛是同义转述。','The treatment cured the illness.',1,'原句明确说没有治愈。'],
   ['A strength of the system is its low cost, but it fails in wet weather.','The system has no significant disadvantages in wet weather.',1,'潮湿天气下失效就是具体缺点。','One shortcoming of the system is poor performance in wet conditions.',0,'shortcoming 对应题中 fails in wet weather。'],
   ['The village treasures the building for its historical associations.','The building is the most expensive property in the village.',2,'treasure 在这里是珍视，未提价格或排名。','Residents value the building because of its links to the past.',0,'its links to the past 对应 historical associations。']
  ],
  [
   ['A shortage of nurses forced the hospital to close one ward.','The hospital closed a ward because it had too few nurses.',0,'a shortage of nurses 就是护士数量不足。','The ward closed because the hospital lacked equipment.',1,'原句给出的原因是缺少护士。'],
   ['The main drawback of the plan is the extra paperwork it creates.','Extra paperwork places a financial burden on families.',2,'只说增加文书工作，没有提到家庭承担费用。','One disadvantage is the additional paperwork.',0,'drawback 和 disadvantage 在此处都指方案缺点。'],
   ['Obtaining a permit was the final hurdle before construction could start.','Construction began before the permit was obtained.',1,'before construction could start 表明许可是开工的前提。','The builders had to get permission before starting work.',0,'get permission 转述 obtaining a permit。']
  ],
  [
   ['The fee proved a barrier to entry for smaller firms.','The fee made it harder for smaller firms to enter the market.',0,'barrier to entry 指阻碍进入。','The fee prevented every small firm from entering.',2,'存在阻碍，无法判断是不是所有小企业都被挡在外面。'],
   ['The defect was found in the battery, while all other components passed inspection.','The inspection revealed flaws in several components.',1,'只有电池发现缺陷，其余部件明确通过检查。','The battery was the only component found to be faulty.',0,'faulty 对应 found a defect。'],
   ['The survey found a significant fall in sales but did not ask managers about their expectations.','Managers were pessimistic about future sales.',2,'销量显著下降，调查没有询问管理者的预期。','Sales declined substantially.',0,'significant fall 在这里转述为 substantial decline。']
  ],
  [
   ['Demand grew even though retailers kept prices unchanged.','Retailers raised prices as demand rose.',1,'需求增长，零售商没有改价。','Demand increased without a price rise.',0,'grew 对应 increased，kept prices unchanged 对应 without a price rise。'],
   ['The campaign was launched to promote wider use of public transport.','The campaign boosted passenger numbers.',2,'promote 表明目标，没有公布乘客数量的变化。','The campaign aimed to encourage people to use public transport.',0,'to promote 转述为 aimed to encourage，保留了目的。']
  ]
 ];
 function contextItems(group){
  return readingQuestions[group].map(([source,claim,answer,reason,retryClaim,retryAnswer,retryReason],i)=>({
   key:'context-v1-'+(i+1),label:'语境题 '+(i+1),source,claim,answer,reason,
   retry:{claim:retryClaim,answer:retryAnswer,reason:retryReason}
  }));
 }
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
   add('reading','阅读同替 · 复习组'+(i+1),'meaning',reading.slice(sliceIndex*10,sliceIndex*10+readingCount),'读原句和题干，判断意思是否一致。词表可随时查阅。');
   tasks.at(-1).questions=contextItems(i);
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
  for(const t of all){if(t.day>day||t.questions)continue;for(const item of t.items){if(item.optional)continue;refs.set(item.entryId,item);merge(item.entryId,current.tasks?.[t.id]?.items?.[item.key]);}}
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
  for(const source of all){if(source.track!==track||source.questions||source.reviewGenerated||source.day>task.day)continue;
   for(const item of source.items)if(item.entryId===entryId&&current.tasks?.[source.id]?.items?.[item.key]){
    if(source.strictSpelling&&result.correct&&result.judgement!=='auto')continue;
    next=record(next,source,item.key,result);
   }
  }return next;
 }
 return {start,end,track,rows,build,library,reviewTask,recordResult,dayOf};
});
