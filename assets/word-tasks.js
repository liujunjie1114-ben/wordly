(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WordlyWordTasks=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const valid=s=>typeof s==='string'&&/^[\w-]{1,150}$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
  const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function normalizeState(value){
    if(value==null)return {tasks:{}};
    if(!object(value)||!object(value.tasks))throw Error('单词任务记录损坏，请保留备份');
    const tasks={};
    for(const [id,t] of Object.entries(value.tasks)){
      if(!valid(id)||!object(t)||!object(t.items)||!Array.isArray(t.history))throw Error('单词任务格式异常');
      const items={};
      const answer=a=>{if(!object(a)||typeof a.entered!=='string'||a.entered.length>1000||typeof a.correct!=='boolean'||!['auto','self'].includes(a.judgement)||!Number.isFinite(a.at)||a.at<0)throw Error('单词任务答案异常');return {...a};};
      for(const [key,r] of Object.entries(t.items)){if(!valid(key)||!object(r)||!Number.isInteger(r.attempts)||r.attempts<1||!Number.isInteger(r.errors)||r.errors<0||r.errors>r.attempts)throw Error('单词任务次数异常');items[key]={first:answer(r.first),latest:answer(r.latest),attempts:r.attempts,errors:r.errors};}
      const history=t.history.map(e=>{if(!valid(e.key))throw Error('单词任务历史异常');return {key:e.key,...answer(e)};});
      tasks[id]={items,history};
    }
    return {tasks};
  }
  function resolve(task,entries){const byId=new Map(entries.map(e=>[e.id,e]));return task.items.map(item=>{const entry=byId.get(item.entryId);return {...item,entry,available:entry?.kind!=='knowledge'&&entry?.status==='ready'&&!!entry.en&&!!entry.zh};});}
  function queue(task,state,entries,mode='remaining'){const s=state.tasks?.[task.id]?.items||{};return resolve(task,entries).filter(r=>!r.optional&&r.available&&(mode==='all'||(mode==='wrong'?s[r.key]?.latest.correct===false:!s[r.key]||!s[r.key].latest.correct)));}
  function questionRows(task,current,mode){
    const records=current.tasks?.[task.id]?.items||{};
    return task.questions.flatMap(question=>{
      const record=records[question.key];
      if(mode==='wrong'&&record?.latest.correct!==false)return [];
      if(mode==='remaining'&&record?.latest.correct)return [];
      const variant=record?.attempts%2?question.retry:question;
      return [{...question,...variant,lastVariant:record?.attempts%2?question:question.retry,record,available:true}];
    });
  }
  function summary(task,state,entries){
    const rows=task.questions?questionRows(task,state,'all'):resolve(task,entries);
    return summarizeRows(rows,state.tasks?.[task.id]?.items||{});
  }
  function summarizeRows(rows,records){const required=rows.filter(r=>!r.optional);const attempted=required.filter(r=>records[r.key]).length,correct=required.filter(r=>r.available&&records[r.key]?.latest.correct).length,wrong=required.filter(r=>records[r.key]?.latest.correct===false).length,missing=required.filter(r=>!r.available).length;return {total:required.length,attempted,correct,wrong,missing,skipped:rows.length-required.length,complete:required.length>0&&!missing&&correct===required.length};}
  const resultLabel=a=>!a?'未测':`${a.correct?'通过':'待复测'} · ${a.judgement==='auto'?'拼写核对':'自评'}`;
  function review(task,current,library){
    const records=current.tasks?.[task.id]?.items||{},rows=resolve(task,library).map(r=>{const record=records[r.key];return {...r,record,status:r.optional?'不计分':!r.available?r.entry?'资料待核对':'未导入':resultLabel(record?.latest)};});
    const required=rows.filter(r=>!r.optional),passed=required.filter(r=>r.available&&r.record?.latest.correct),p=summarizeRows(rows,records);
    const pending=required.filter(r=>!r.available||!r.record?.latest.correct).length;
    const batches=Array.from({length:Math.ceil(rows.length/20)},(_,i)=>{const group=rows.slice(i*20,i*20+20).filter(r=>!r.optional);return {number:i+1,total:group.length,attempted:group.filter(r=>r.record).length,pending:group.filter(r=>!r.available||!r.record?.latest.correct).length};});
    return {...p,rows,batches,pending,untested:required.filter(r=>!r.record).length,firstCorrect:required.filter(r=>r.record?.first.correct).length,firstWrong:required.filter(r=>r.record?.first.correct===false).length,autoPassed:passed.filter(r=>r.record.latest.judgement==='auto').length,selfPassed:passed.filter(r=>r.record.latest.judgement==='self').length,recovered:passed.filter(r=>r.record.errors>0).length};
  }
  const reportCell=s=>String(s??'').replace(/[&<>|\\`*_\[\]]/g,c=>'&#'+c.charCodeAt(0)+';').replace(/\r\n|\r|\n/g,'<br>');
  function reviewText(task,current,library){
    const p=review(task,current,library),cell=reportCell,answer=a=>a?cell(a.entered||'（未输入）')+' · '+resultLabel(a):'未测';
    const history=(current.tasks?.[task.id]?.history||[]).filter(e=>task.items.some(r=>r.key===e.key));
    return [`# Wordly 单词任务复盘`,`${cell(task.day)} · ${cell(task.title).replace(/<br>/g,' ')}`,`任务编号：${cell(task.id)}`,'',
      `必测 ${p.total} 项 · 已测 ${p.attempted} · 未测 ${p.untested} · 最新待复测 ${p.wrong} · 资料缺失或待核对 ${p.missing}`,
      `拼写核对通过 ${p.autoPassed} · 自评通过 ${p.selfPassed} · 首次通过 ${p.firstCorrect} · 首次未通过 ${p.firstWrong} · 旧错词复测通过 ${p.recovered}`,
      '参考内容来自本任务可用词表；自评通过需结合语境人工核对，拼写一致不代表译法或用法已经审校。',
      '文件仅下载到本机，未自动上传。发送给助手时，请让其逐项核对首次答案、最新答案、参考内容和待复测项。此文件不是完整学习备份，也不包含录音。','',
      '| 组别 | 已测 / 必测 | 待完成 |','| --- | --- | --- |',...p.batches.map(b=>`| 第${b.number}组 | ${b.attempted} / ${b.total} | ${b.pending} |`),'',
      '| 词项 | 当前英文参考 | 当前释义参考 | 首次答案 | 最新答案 | 状态 | 复测次数 |','| --- | --- | --- | --- | --- | --- | --- |',
      ...p.rows.map(r=>`| ${cell(r.label||r.key)} | ${cell(r.entry?.en||'未导入')} | ${cell(r.entry?.zh||'未导入')} | ${answer(r.record?.first)} | ${answer(r.record?.latest)} | ${r.status} | ${r.record?r.record.attempts-1:0} |`),'',
      '## 逐次记录','| 词项 | 原始输入 | 结果 / 判定方式 | 时间 |','| --- | --- | --- | --- |',
      ...history.map(e=>`| ${cell(task.items.find(r=>r.key===e.key)?.label||e.key)} | ${cell(e.entered)} | ${resultLabel(e)} | ${Number.isFinite(new Date(e.at).getTime())?new Date(e.at).toISOString():String(e.at)} |`),''].join('\n');
  }
  function record(state,task,key,result){
    if(!task.items.some(r=>r.key===key)&&!task.questions?.some(q=>q.key===key))throw Error('词项不属于本次任务');
    if(task.strictSpelling&&result.correct&&result.judgement!=='auto')throw Error('本任务须拼写核对通过，不能自评过关');
    const next=normalizeState(state.tasks?state:{tasks:{}}),t=next.tasks[task.id]||{items:{},history:[]};
    if(!valid(task.id))throw Error('任务编号异常');
    const r={entered:result.entered,correct:result.correct,judgement:result.judgement,at:result.at};
    const prev=t.items[key];t.items[key]={first:prev?.first||r,latest:r,attempts:(prev?.attempts||0)+1,errors:(prev?.errors||0)+(r.correct?0:1)};
    t.history.push({key,...r});next.tasks[task.id]=t;return normalizeState(next);
  }
  const spelling=s=>String(s).normalize('NFKC').toLowerCase().trim().replace(/[’‘]/g,"'").replace(/[-–—]/g,' ').replace(/\s+/g,' ');
  function mergeState(current,incoming){
    const next=normalizeState(current),other=normalizeState(incoming);
    for(const [id,t] of Object.entries(other.tasks)){
      if(!next.tasks[id]){next.tasks[id]=t;continue;}
      const seen=new Set(),history=[...next.tasks[id].history,...t.history].filter(e=>{const key=JSON.stringify([e.key,e.entered,e.correct,e.judgement,e.at]);if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>a.at-b.at),items={};
      for(const e of history){const old=items[e.key],a={entered:e.entered,correct:e.correct,judgement:e.judgement,at:e.at};items[e.key]={first:old?.first||a,latest:a,attempts:(old?.attempts||0)+1,errors:(old?.errors||0)+(e.correct?0:1)};}
      next.tasks[id]={items,history};
    }
    return normalizeState(next);
  }
  function checkSpelling(entered,expected,accepted=[]){if(expected.includes('/'))return null;return [expected,...accepted].some(value=>spelling(entered)===spelling(value));}
  let config={getDb:()=>({}),saveState:()=>false,notify:()=>{},speak:()=>{},stop:()=>{},openLibrary:()=>{}},node=null,run=null,learning=null,localAudioURL=null,selectedDay=null;
  const learningPositions=new Map();
  const db=()=>config.getDb();
  const state=()=>db().wordTasks||{tasks:{}};
  const entries=()=>config.getEntries?config.getEntries():db().knowledge?.entries||[];
  let sprintCache=null;
  function sprintReviewTask(day){
    if(!config.examPlan||day>config.today())return null;
    const current=state(),data=db(),stamp=[day,current,data.knowledge?.entries,data.words];
    if(sprintCache&&stamp.every((v,i)=>v===sprintCache.stamp[i]))return sprintCache.task;
    const task=config.examPlan.reviewTask(day,config.tasks||[],current,entries());sprintCache={stamp,task};return task;
  }
  const tasks=()=>{const all=config.tasks||[];if(!config.examPlan)return all;const review=sprintReviewTask(selectedDay||config.today());return review?[...all,review]:all;};
  function configure(value){config={...config,...value};}
  function nextTrackTask(today,all,current,library){if(today>='2026-12-17'&&all.some(t=>t.track==='dec29-2026-v1'))return all.find(t=>t.track==='dec29-2026-v1'&&t.day===today&&t.items.length&&!summary(t,current,library).complete)||null;return all.find(t=>['oct16-19','oct26-plan'].includes(t.track)&&t.items.length&&t.day<=today&&!summary(t,current,library).complete)||null;}
  function nextPage(task,current,library){const pending=queue(task,current,library,'remaining')[0];return Math.max(0,Math.floor(resolve(task,library).findIndex(r=>r.key===pending?.key)/20));}
  function resourceLinks(t){return (t.libraryIds||[]).map(id=>`<button class="btn light small" data-wt-resource="${esc(id)}">查看专项讲解</button>`).join('');}
  function localPlayer(){return '<label class="wt-local">老师原声训练（仅本机播放）<input type="file" accept="audio/*" data-wt-audio></label><audio controls data-wt-player hidden></audio>';}
  const contextAnswers=['原句支持','与原句矛盾','原句没说'];
  function contextCard(task){
    const progress=summary(task,state(),entries()),remaining=progress.total-progress.correct,old=review(task,state(),entries());
    const testButton=progress.attempted<progress.total?
      `<button class="btn small" data-wt-start="${task.id}" data-wt-mode="unseen">${progress.attempted?'继续语境快测':'开始语境快测'}</button>`:'';
    return `<article class="wt-task">
      <span class="wt-label">阅读 · ${progress.complete?'语境快测已完成':'语境快测'}</span>
      <h3>${esc(task.title)}</h3>
      <p>${progress.correct}/${progress.total} 题答对 · ${progress.wrong} 题待复测 · ${progress.total-progress.attempted} 题未测</p>
      <progress max="${progress.total}" value="${progress.correct}" aria-label="语境快测进度"></progress>
      <p class="wt-note">${esc(task.note)}</p>
      <div class="wt-actions">${testButton}
        ${progress.wrong?`<button class="btn ${testButton?'light ':''}small" data-wt-start="${task.id}" data-wt-mode="wrong">错题复测（${progress.wrong}）</button>`:''}
        <button class="btn light small" data-wt-learn="${task.id}">查看词表</button>
        ${!remaining?`<button class="link" data-wt-start="${task.id}" data-wt-mode="all">再练一轮</button>`:''}
      </div>
      ${progress.attempted?contextHistory(task):''}
      ${old.attempted?`<details data-wt-results="${task.id}"><summary>以前的逐词检测记录</summary>${historyMarkup(task)}
        <button class="btn light small" data-wt-export="${task.id}">导出旧复盘</button></details>`:''}
    </article>`;
  }
  function contextHistory(task){
    const answered=questionRows(task,state(),'all').filter(q=>q.record);
    return `<details data-wt-context-results="${task.id}"><summary>语境快测记录</summary><ul>${answered.map(q=>{
      const claim=q.lastVariant;
      return `<li><b>${esc(q.label)}</b><p>首次作答 ${esc(q.record.first.entered)}</p><p>最近作答 ${esc(q.record.latest.entered)}</p><p>${esc(contextAnswers[claim.answer])}。 ${esc(claim.reason)}</p></li>`;
    }).join('')}</ul></details>`;
  }
  function taskCard(t){if(t.questions)return contextCard(t);if(t.reviewGenerated&&!t.items.length)return `<article class="wt-task"><span class="wt-label">到期复测</span><h3>${esc(t.title)}</h3><p>当前没有可复测的已练词项。完成今天的检测后，错词会在这里出现；未练过的旧任务不会整批补堆，也不会自动算完成。</p></article>`;if(!t.items.length)return `<article class="wt-task"><span class="wt-label">听力 · ${t.pendingSource?'待补资料':'专项原声训练'}</span><h3>${esc(t.title)}</h3><p class="wt-note">${esc(t.note)}</p><div class="wt-actions">${resourceLinks(t)}</div>${localPlayer()}<p class="wt-note">此项不按单词检测计分，打开讲解或播放录音不会自动记为完成。</p></article>`;const p=review(t,state(),entries());return `<article class="wt-task"><div><span class="wt-label">${esc(t.subject==='reading'?'阅读':t.subject==='writing'?'写作':t.subject==='speaking'?'口语':t.subject==='review'?'到期复测':'听力')} · ${p.complete?(t.strictSpelling?'拼写过关':'本批练习完成'):(t.strictSpelling?'待听写':'待练习')}</span><h3>${esc(t.title)}</h3><p>${p.correct}/${p.total} 项最新答对 · 已练 ${p.attempted} 项 · ${p.wrong} 项待复测 · ${p.untested} 项未测${p.missing?` · ${p.missing} 项未导入或待核对`:''}${p.skipped?` · ${p.skipped} 项原资料待核对（不计分）`:''}</p><p class="wt-evidence">拼写核对通过 ${p.autoPassed} · 自评通过 ${p.selfPassed} · 旧错词复测通过 ${p.recovered}</p><progress max="${p.total||1}" value="${p.correct}" aria-label="${esc(t.title)}最新答对进度"></progress><p class="wt-note">${esc(t.note)}</p></div><div class="wt-actions"><button class="btn small" data-wt-learn="${t.id}">先学词表</button><button class="btn light small" data-wt-start="${t.id}" data-wt-mode="next20" ${p.total===p.missing||p.complete?'disabled':''}>${t.track==='dec29-2026-v1'?`乱序检测（最多${Math.min(20,p.total)}项）`:p.attempted?'继续检测下一组':'检测前20项'}</button><button class="btn light small" data-wt-start="${t.id}" data-wt-mode="wrong" ${p.wrong?'':'disabled'}>错词复测</button><button class="link" data-wt-start="${t.id}" data-wt-mode="all" ${p.total===p.missing?'disabled':''}>整批再测</button></div><div class="wt-actions"><button class="btn light small" data-wt-export="${t.id}" ${p.attempted?'':'disabled'}>导出复盘（发给助手核对）</button><span class="wt-note">仅下载到本机</span></div><details class="wt-review-copy" data-wt-review="${t.id}"><summary>查看 / 复制复盘</summary><label>复盘文本（只读）<textarea data-wt-review-text readonly rows="12" aria-label="${esc(t.title)}复盘文本" spellcheck="false"></textarea></label><div class="wt-actions"><button type="button" class="btn light small" data-wt-copy>复制复盘</button></div><p class="wt-note" data-wt-copy-status role="status">展开后在本页生成，文本不会上传或保存到学习记录。</p></details>${resourceLinks(t)}${teacherPlayers(t)}<details data-wt-results="${t.id}"><summary>答案、错词与复测记录</summary>${historyMarkup(t)}</details></article>`;}
  function historyMarkup(t){
    const p=review(t,state(),entries());if(!p.attempted)return '<p class="wt-note">还没有练习结果，打开任务不算完成。</p>';
    return `<p class="wt-note">首次答案始终保留。拼写核对只检查与当前参考是否一致；自评通过需结合语境核对。当前参考取自本任务的词表，不代表人工审校。未测与资料缺失项仍保留在下表。</p><div class="wt-table"><table><caption>${esc(t.title)} · 首次与最新结果</caption><thead><tr><th>词项与当前参考</th><th>首次答案</th><th>最新答案</th><th>当前状态</th><th>复测次数</th></tr></thead><tbody>${p.rows.map(r=>{const a=r.record;return `<tr><td>${esc(r.label||r.key)}<br><b>${esc(r.entry?.en||'未导入')}</b><br>${esc(r.entry?.zh||'')}</td><td>${a?esc(a.first.entered||'（未输入）')+'<br>'+resultLabel(a.first):'未测'}</td><td>${a?esc(a.latest.entered||'（未输入）'):'未测'}</td><td>${r.status}${a?.errors&&a.latest.correct?'<br>旧错词已复测通过':''}</td><td>${a?a.attempts-1:0}</td></tr>`;}).join('')}</tbody></table></div>`;
  }
  function teacherPlayers(t){
    if(t.track==='dec29-2026-v1')return t.subject==='speaking'?'<button class="btn light small" data-page="speaking-vocab">完整口语词汇转换练习</button>':'';
    if(t.subject!=='listening')return '';
    const refs=t.audioRefs||[],other=t.items.some(i=>!i.key.startsWith('l-ch6-'));
    return (!refs.length||other?localPlayer():'')+refs.map(ref=>`<div class="wt-local"><button class="btn light small" data-wt-track="chapter6-test-${ref.test}">播放 Cambridge ${ref.test} 原声</button><audio controls hidden></audio><small>${esc(ref.fileName)} · 保存在当前浏览器</small></div>`).join('');
  }
  function audioImportMarkup(){return typeof WordlyTeacherAudio==='undefined'?'':`<div class="wt-actions"><label class="btn light small">导入 Chapter 6 原声<input type="file" data-wt-audio-import accept="audio/mpeg,.mp3" multiple hidden></label><span class="wt-note" data-wt-audio-status role="status">读取本机原声状态…</span></div><p class="wt-note">可一次选择10份 Cambridge MP3，自动按Test编号对应。音频仅保存在当前浏览器，学习备份不包含音频，请保留原文件。</p>`;}
  function markup(today){
    const day=selectedDay||today,all=tasks(),reviewSource=config.reviewDays?.[day],plan=config.plan?.find(p=>p.day===day);
    const sprint=!!config.examPlan&&day>=config.examPlan.start,exam=plan?.kind==='exam';
    const reviewDates=Array.isArray(reviewSource)?reviewSource:reviewSource?[reviewSource]:[];
    const availableDays=[...new Set([...all.flatMap(t=>[t.day,...(t.displayDays||[])]),...(config.plan||[]).map(p=>p.day),...Object.keys(config.reviewDays||{}),today])].sort().reverse();
    const list=all.filter(t=>reviewDates.length?reviewDates.includes(t.day):t.day===day||t.displayDays?.includes(day));
    const overdue=sprint?[]:all.filter(t=>t.items.length&&t.day<today&&!list.includes(t)&&!summary(t,state(),entries()).complete);
    const track=sprint?list.filter(t=>t.track==='dec29-2026-v1'):all.filter(t=>['oct16-19','oct26-plan'].includes(t.track)&&t.day<=today),next=nextTrackTask(sprint?day:today,all,state(),entries());
    const done=track.reduce((n,t)=>n+summary(t,state(),entries()).correct,0),total=track.reduce((n,t)=>n+summary(t,state(),entries()).total,0);
    const path=sprint?(exam?'<div class="wt-path"><h3>考试日：不再安排新词</h3><p>只做5分钟熟悉表达热身，按准考证安排考试，不追补未完成词表。</p></div>':plan?`<div class="wt-path"><span class="wt-label">12月29日备考 · ${day} · ${esc(plan.title)}</span><h3>本日 ${done}/${total} 项检测答对</h3><p>${plan.kind==='taper'?'减量日：听力4、阅读语境2题、写作2、口语5项，另复测最多5项，总量不超过20项。':'早间练习包括听力10词、阅读语境3题和写作10词；晚间口语转换10条，另复测最多10项。只复测已练错词与到期词。'}</p>${next?`<button class="btn small" data-wt-path-next="${esc(next.id)}">开始本日第一组</button>`:'<p>本日已安排的可检测范围已完成；缺失词表不会算通过。</p>'}</div>`:'<p class="wt-review-note">本轮12月17—29日安排已结束，可选择日期回看；不自动追补历史词表。</p>'):(track.length?`<div class="wt-path"><span class="wt-label">老师计划递进学习 · ${done}/${total} 项最新答对</span><h3>${next?`接下来：${esc(next.title)}`:'已完成当前可检测词表'}</h3><p class="wt-note">每天按下方日期安排学习，每组检测最多20项；错词需复测通过。专项原声训练和待补资料另见当天任务。</p>${next?`<button class="btn small" data-wt-path-next="${esc(next.id)}">先看下一组</button>`:''}</div>`:'');
    const note=sprint?(plan?.kind==='taper'?'只回顾之前选过的熟词，下午后休息。':exam?'':plan?'本轮为已排好的复习范围，并非要求每天全背新词；陌生词每日最多新增10个。先尝试提取，发现不熟再学习。未导入或待核对内容会单独标出。':''):reviewDates.length?`${day} · ${plan?.title||'复习单词'}：复习本周 ${reviewDates[0]} 至 ${reviewDates.at(-1)} 的词表，成绩仍保存在原任务中。`:plan?.kind==='intro'?'查收／熟悉单词：先熟悉阅读、写作和听力资料，次日开始按表学习。':plan?`${day} · 按老师安排表学习：阅读重在识义，写作看中文写英文，听力结合原声训练。`:'';
    const calendar=sprint?`<details class="wt-update"><summary>查看12月17—29日每天的安排</summary><div class="wt-table"><table><thead><tr><th>日期</th><th>重点</th><th>固定范围</th><th>到期/错词上限</th></tr></thead><tbody>${(config.plan||[]).filter(p=>p.track==='dec29-2026-v1').map(p=>`<tr><td><button class="link" data-wt-past="${p.day}">${p.day}</button></td><td>${esc(p.title)}</td><td>${p.kind==='exam'?'考前热身':p.kind==='taper'?'听力4词 · 阅读2题 · 写作2词 · 口语5条':'听力10词 · 阅读3题 · 写作10词 · 口语10条'}</td><td>${p.reviewLimit}项</td></tr>`).join('')}</tbody></table></div></details>`:'';
    return `<section class="wt-panel" aria-label="老师布置的单词任务"><div class="wt-heading"><div><span class="eyebrow">DAILY WORD TASKS</span><h2>${sprint?'每日单词 · 12月29日备考':'老师布置的单词任务'}</h2></div><label>任务日期 <select data-wt-day>${availableDays.map(d=>`<option value="${d}" ${day===d?'selected':''}>${d}${d===today?' · 今天':''}${config.plan?.find(p=>p.day===d)?.kind==='dictation'?' · 听写':config.reviewDays?.[d]?' · 复习':''}</option>`).join('')}</select></label></div><p class="wt-note">${sprint?'每天的范围已排好，到日期自动显示。检测乱序出题，首次答案与复测历史分别保留。':'按日期选择单词任务。P1拼写冲刺分核心与扩展，每组20词；先学、听写、错词复测，首次答案保留。'}</p><details class="wt-update"><summary>${sprint?'12月17日更新 · 每日范围与到期复测':'10月22日更新 · 默写复盘与导出'}</summary><p class="wt-note">每项保留首次与最新答案，区分拼写核对和自评。做完可导出复盘发给助手逐项核对；旧日期与原任务记录保留。新日期的任务不会因旧题做对而自动过关。</p></details>${calendar}${path}${sprint?'':audioImportMarkup()}${note?`<p class="wt-review-note">${esc(note)}</p>`:''}${list.length?list.map(taskCard).join(''):exam||sprint||plan?.kind==='intro'?'':'<p>该日没有新增范围，可继续上方已安排的词表。</p>'}${sprint&&day>today&&day<config.examPlan.end?'<p class="wt-note">到期复测范围会在当天根据实际已练记录生成，不预设未来错词。</p>':''}${overdue.length?`<details class="wt-overdue"><summary>${overdue.length} 项往日任务尚未完成</summary>${overdue.map(t=>`<button class="link" data-wt-past="${t.day}">${t.day} · ${esc(t.title)}</button>`).join('')}</details>`:''}<p class="wt-note">${sprint?'历史日期保留在选择器中，旧词表不整套堆入本日。日程自动按日期切换；关闭网页后不会推送提醒。':'任务按所选日期显示，新增P1任务可在11月23日至26日练习。听力目标为会发音、会含义、会词性、会拼写；关闭网页后不会推送。'}</p></section>`;
  }
  function renderContext(row){
    node.innerHTML=`<section class="wt-panel wt-practice" aria-label="阅读语境快测">
      <div class="wt-heading"><h2>语境快测 · ${run.index+1}/${run.rows.length}</h2><button class="link" data-wt-end>结束本轮</button></div>
      <div class="wt-answer"><b>原句</b><p lang="en">${esc(row.source)}</p>
      <b>题干</b><p lang="en" data-wt-claim tabindex="-1">${esc(row.claim)}</p></div>
      <div class="wt-actions" aria-label="判断题干与原句的关系">${[...contextAnswers,'拿不准'].map((label,i)=>
        `<button class="btn light small" data-wt-choice="${i}">${label}</button>`).join('')}</div>
      <div data-wt-context-feedback></div></section>`;
    node.querySelector('[data-wt-end]').onclick=()=>{run=null;draw();};
    node.querySelector('[data-wt-claim]').focus();
    const choices=[...node.querySelectorAll('[data-wt-choice]')];
    const nextQuestion=()=>{run.index++;renderPractice();};
    for(const button of choices)button.onclick=()=>{
      const picked=Number(button.dataset.wtChoice),correct=picked===row.answer;
      const result={entered:row.claim+' · '+button.textContent,correct,judgement:'auto',at:Date.now()};
      if(!config.saveState(record(state(),run.task,row.key,result))){config.notify('保存失败，请重试。');return;}
      if(correct){nextQuestion();return;}
      for(const choice of choices)choice.disabled=true;
      const feedback=node.querySelector('[data-wt-context-feedback]');
      feedback.innerHTML=`<div class="wt-answer"><p role="status"><b>${esc(contextAnswers[row.answer])}</b>。 ${esc(row.reason)}</p><button class="btn small" data-wt-context-next>${run.index+1===run.rows.length?'查看结果':'下一题'}</button></div>`;
      const next=feedback.querySelector('[data-wt-context-next]');next.onclick=nextQuestion;next.focus();
    };
  }
  function renderPractice(){const row=run.rows[run.index];if(!row){const t=run.task;run=null;draw();if(t.questions){node?.querySelector('[data-wt-context-results] summary')?.focus();config.notify('语境快测结果已保存。');return;}const results=node?.querySelector(`[data-wt-results="${t.id}"]`);if(results){results.open=true;results.scrollIntoView?.({block:'nearest'});}node?.querySelector(`[data-wt-export="${t.id}"]`)?.focus();config.notify('本轮结果已保存，可查看首次答案或导出复盘发给助手核对。');return;}
    if(run.task.questions){renderContext(row);return;}
    const e=row.entry,mode=run.task.mode;node.innerHTML=`<section class="wt-panel wt-practice" aria-label="每日单词任务练习"><div class="wt-heading"><div><span class="eyebrow">${esc(run.task.title)}</span><h2>第 ${run.index+1} / ${run.rows.length} 项</h2></div><div class="wt-actions"><button class="btn light small" data-wt-return-learn>返回学习</button><button class="link" data-wt-end>结束本轮</button></div></div><p class="wt-note">${esc(row.label)} · ${mode==='meaning'?'看英文，先回忆中文，再揭晓自评':mode==='audio'?'点击播放，听音写英文':'看中文，写出对应英文表达'}</p>${mode==='audio'?'<button class="btn" data-wt-play>▶ 播放词音</button><p id="studyAudioStatus" class="wt-note" hidden role="status"></p>':`<div class="wt-prompt">${esc(mode==='meaning'?e.en:e.zh)}</div>`}<p class="wt-note">每次判定后自动保存；结束本轮不会把未判定答案算作完成。</p><form data-wt-form><label>${mode==='meaning'?'我的中文回忆':'我的英文答案'}<input data-wt-answer maxlength="1000" autocomplete="off" ${mode==='meaning'?'':'spellcheck="false" autocapitalize="off"'}></label><button class="btn" type="submit">${mode==='meaning'?'揭晓并自评':'检查答案'}</button></form><div data-wt-feedback aria-live="polite"></div></section>`;
    const input=node.querySelector('[data-wt-answer]');input.focus();node.querySelector('[data-wt-end]').onclick=()=>{config.stop();run=null;draw();};node.querySelector('[data-wt-return-learn]').onclick=()=>openLearning(run.task);const play=node.querySelector('[data-wt-play]');if(play)play.onclick=()=>config.speak(e.en);
    let checked=false;node.querySelector('[data-wt-form]').onsubmit=event=>{event.preventDefault();if(checked)return;const entered=input.value.trim();if(!entered){config.notify('请先尝试输入答案；不会的可输入“不会”。');return;}checked=true;config.stop();input.disabled=true;node.querySelector('button[type="submit"]').disabled=true;
      const auto=mode==='meaning'?null:checkSpelling(entered,e.en,e.accepted||[]),feedback=node.querySelector('[data-wt-feedback]');feedback.innerHTML=`<div class="wt-answer"><b>${esc(e.en)}</b><p>${esc(e.zh)}</p>${e.correction?`<p class="wt-note">资料纠正：${esc(e.correction)}</p>`:''}<p>${auto===null?'请核对核心义或并列表达，自评本次回忆。':auto?'拼写一致。':run.task.strictSpelling?'拼写不同，记录错词后复测。本组不使用自评通过。':'拼写不同，请核对；其他正确表达可选自评通过。'}</p><div class="wt-actions"><button class="btn" data-wt-result="true" ${run.task.strictSpelling&&auto!==true?'disabled':''}>${auto===null?'记得 / 自评通过':auto?'保存并继续':run.task.strictSpelling?'拼写一致后才能通过':'我的表达正确（自评）'}</button><button class="btn light" data-wt-result="false">${auto===null?'还不熟':'记录错词'}</button></div></div>`;
      for(const b of feedback.querySelectorAll('[data-wt-result]'))b.onclick=()=>{const correct=b.dataset.wtResult==='true';if(run.task.strictSpelling&&correct&&auto!==true)return;const judgement=auto!==null&&auto===correct?'auto':'self';const result={entered,correct,judgement,at:Date.now()},next=config.examPlan?config.examPlan.recordResult(state(),run.task,row.key,result,config.tasks||[],record):record(state(),run.task,row.key,result);if(!config.saveState(next)){config.notify('保存失败，答案仍留在这里，请重试或导出备份。');return;}run.index++;renderPractice();};
    };
  }
  function learningMarkup(task,all,{page=0,hidden=''}={}){
    const rows=resolve(task,all),pages=Math.max(1,Math.ceil(rows.length/20)),current=Math.min(pages-1,Math.max(0,Math.floor(page)||0)),start=current*20,slice=rows.slice(start,start+20),pending=new Set(queue(task,state(),all,'remaining').map(r=>r.key)),batch=review(task,state(),all).batches[current]||{attempted:0,total:0,pending:0};
    return `<section class="wt-panel wt-learning" aria-label="每日单词任务学习"><div class="wt-heading"><div><span class="eyebrow">先学 · 再测</span><h2>${esc(task.title)}</h2></div><button class="btn light small" data-wt-learn-back>返回任务</button></div><p class="wt-note">可以反复看词、听音，再遮住一侧试着回忆。看过不计入自测成绩，也不会修改熟练度或复习日期。</p><div class="wt-actions"><button class="btn light small" data-wt-hide="english" aria-pressed="${hidden==='english'}">${hidden==='english'?'显示英文':'遮住英文'}</button><button class="btn light small" data-wt-hide="meaning" aria-pressed="${hidden==='meaning'}">${hidden==='meaning'?'显示释义':'遮住释义'}</button><button class="btn small" data-wt-learn-test ${(task.questions?!summary(task,state(),all).complete:slice.some(r=>pending.has(r.key)))?'':'disabled'}>${task.questions?'开始语境快测':'检测本组（最多20项）'}</button></div><p class="wt-note">第 ${rows.length?start+1:0}–${start+slice.length} / ${rows.length} 项${task.questions?'':` · 本组已测 ${batch.attempted}/${batch.total} · 待完成 ${batch.pending} 项（含未导入 / 待核对）`}</p><ol class="wt-learn-list" aria-label="本次任务词表" start="${start+1}">${slice.map(r=>{const e=r.entry;return `<li class="wt-learn-row"><div class="wt-learn-index">${esc(r.label)}</div>${e?`<div class="wt-learn-content"><strong>${hidden==='english'?'••••••':esc(e.en)}</strong><p>${hidden==='meaning'?'释义已遮住':esc(e.zh)}</p>${e.example||e.collocations||e.correction?`<details><summary>例子与用法</summary>${e.example?`<p>${esc(typeof e.example==='string'?e.example:e.example.en||'')}</p>`:''}${e.collocations?`<p>搭配：${esc(e.collocations)}</p>`:''}${e.correction?`<p>资料纠正：${esc(e.correction)}</p>`:''}</details>`:''}${!r.available?`<p class="wt-note">${esc(r.note||'此项待核对')}，暂不进入自测。</p>`:r.optional?`<p class="wt-note">${esc(r.note||'原资料待核对')}（不计分）</p>`:''}</div>${r.available?`<button class="btn light small" data-wt-learn-play="${esc(r.key)}" aria-label="播放${esc(r.label)}的发音">▶ 听发音</button>`:''}`:`<p>${esc(r.optional?r.note||'原资料待核对，暂不进入自测': '此项未导入，请从资料复习导入原资料包。')}</p>`}</li>`;}).join('')}</ol><div class="wt-actions wt-learn-pager"><button class="btn light small" data-wt-learn-page="${current-1}" ${current===0?'disabled':''}>上一组</button><span>第 ${current+1} / ${pages} 组</span><button class="btn light small" data-wt-learn-page="${current+1}" ${current===pages-1?'disabled':''}>下一组</button><button class="link" data-wt-learn-back>返回任务</button></div><p id="studyAudioStatus" role="status" class="wt-note"></p></section>`;
  }
  function openLearning(task){if(!task)return;config.stop();node?.querySelectorAll('audio').forEach(a=>a.pause());releaseAudio();run=null;learning={task,...(learningPositions.get(task.id)||{page:0,hidden:''})};renderLearning();}
  function shuffleRows(rows,random=Math.random){const out=[...rows];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
  function startPractice(task,mode='all',page=null){
    if(!task)return;
    let rows=task.questions?questionRows(task,state(),mode):queue(task,state(),entries(),mode==='next20'?'remaining':mode);
    if(task.questions&&mode==='unseen')rows=rows.filter(r=>!r.record);
    if(page!==null&&!task.questions){const keys=new Set(resolve(task,entries()).slice(page*20,page*20+20).map(r=>r.key));rows=rows.filter(r=>keys.has(r.key));}
    if(mode==='next20')rows=rows.slice(0,20);
    if(task.shuffle)rows=shuffleRows(rows);
    if(!rows.length){config.notify('没有可练词项；未导入或待核对内容不会算作完成。');return;}
    config.stop();node?.querySelectorAll('audio').forEach(a=>a.pause());releaseAudio();learning=null;run={task,rows,index:0};renderPractice();
  }
  function renderLearning(){
    if(!node||!learning)return;learningPositions.set(learning.task.id,{page:learning.page,hidden:learning.hidden});node.innerHTML=learningMarkup(learning.task,entries(),learning);
    node.querySelectorAll('[data-wt-learn-back]').forEach(b=>b.onclick=()=>{config.stop();learning=null;draw();});
    node.querySelector('[data-wt-learn-test]').onclick=()=>startPractice(learning.task,'remaining',learning.page);
    node.querySelectorAll('[data-wt-hide]').forEach(b=>b.onclick=()=>{learning.hidden=learning.hidden===b.dataset.wtHide?'':b.dataset.wtHide;renderLearning();});
    node.querySelectorAll('[data-wt-learn-page]').forEach(b=>b.onclick=()=>{config.stop();learning.page=+b.dataset.wtLearnPage;renderLearning();node.querySelector('.wt-learning')?.scrollIntoView?.({block:'start'});});
    const rows=resolve(learning.task,entries());node.querySelectorAll('[data-wt-learn-play]').forEach(b=>b.onclick=()=>{b.insertAdjacentElement('afterend',node.querySelector('#studyAudioStatus'));config.speak(rows.find(r=>r.key===b.dataset.wtLearnPlay).entry.en);});
  }

  function releaseAudio(){if(localAudioURL){URL.revokeObjectURL(localAudioURL);localAudioURL=null;}}
  function draw(){if(!node)return;if(run){renderPractice();return;}if(learning){renderLearning();return;}releaseAudio();node.innerHTML=markup(config.today());
    node.querySelector('[data-wt-day]').onchange=e=>{selectedDay=e.target.value;draw();};
    node.querySelectorAll('[data-wt-past]').forEach(b=>b.onclick=()=>{selectedDay=b.dataset.wtPast;draw();});
    node.querySelector('[data-wt-path-next]')?.addEventListener('click',e=>{const task=tasks().find(t=>t.id===e.currentTarget.dataset.wtPathNext);if(task?.questions){startPractice(task,'remaining');return;}if(task){learningPositions.set(task.id,{page:nextPage(task,state(),entries()),hidden:''});openLearning(task);}});
    const sourceStatus=node.querySelector('[data-wt-audio-status]');
    const refreshSources=()=>{if(sourceStatus&&typeof WordlyTeacherAudio!=='undefined')WordlyTeacherAudio.list().then(keys=>{if(sourceStatus.isConnected)sourceStatus.textContent='已保存 '+keys.length+'/10 份原声';}).catch(error=>{if(sourceStatus.isConnected)sourceStatus.textContent=error.message;});};refreshSources();
    const importAudio=node.querySelector('[data-wt-audio-import]');if(importAudio)importAudio.onchange=async()=>{if(!importAudio.files.length)return;importAudio.disabled=true;try{await WordlyTeacherAudio.importFiles(importAudio.files);config.notify('原声已保存在本机，可按Test编号播放。');refreshSources();}catch(error){config.notify(error.message);}finally{importAudio.disabled=false;importAudio.value='';}};
    node.querySelectorAll('[data-wt-track]').forEach(b=>b.onclick=async()=>{try{const saved=await WordlyTeacherAudio.get(b.dataset.wtTrack);if(!saved){config.notify('请先用上方“导入 Chapter 6 原声”选择对应MP3。');return;}node.querySelectorAll('audio').forEach(a=>a.pause());config.stop();releaseAudio();localAudioURL=URL.createObjectURL(saved.blob);const audio=b.nextElementSibling;audio.src=localAudioURL;audio.hidden=false;audio.play().catch(()=>config.notify('原声已加载，请点击播放器开始播放。'));}catch(error){config.notify(error.message);}});
    node.querySelectorAll('[data-wt-resource]').forEach(b=>b.onclick=()=>config.openLibrary({subject:'listening',entryId:b.dataset.wtResource}));
    node.querySelectorAll('[data-wt-learn]').forEach(b=>b.onclick=()=>openLearning(tasks().find(t=>t.id===b.dataset.wtLearn)));
    node.querySelectorAll('[data-wt-review]').forEach(panel=>{
      const text=panel.querySelector('[data-wt-review-text]'),status=panel.querySelector('[data-wt-copy-status]'),button=panel.querySelector('[data-wt-copy]');
      const fill=()=>{const task=tasks().find(t=>t.id===panel.dataset.wtReview);if(!task)return false;text.value=reviewText(task,state(),entries());return true;};
      panel.ontoggle=()=>{if(panel.open&&fill())status.textContent='复盘已在本页生成。可复制发给助手核对；未上传或写入学习记录。';};
      button.onclick=async()=>{if(!fill())return;button.disabled=true;status.textContent='正在复制…';try{if(typeof navigator==='undefined'||!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(text.value);status.textContent='复盘已复制，可粘贴发给助手核对；未自动发送。';}catch{status.textContent='自动复制不可用。文本已选中，请按 Ctrl+C；也可点击文本框，按 Ctrl+A 全选，再按 Ctrl+C 复制。';text.focus();text.select();}finally{button.disabled=false;}};
    });
    node.querySelectorAll('[data-wt-export]').forEach(b=>b.onclick=()=>{let url;try{const task=tasks().find(t=>t.id===b.dataset.wtExport);if(!task)return;const blob=new Blob([reviewText(task,state(),entries())],{type:'text/markdown;charset=utf-8'});url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='Wordly-'+task.id+'-review.md';link.click();config.notify('复盘已生成并交给浏览器下载；可将文件发给助手核对，未自动上传。');}catch(error){config.notify('复盘导出失败：'+error.message);}finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),1000);}});
    node.querySelectorAll('[data-wt-start]').forEach(b=>b.onclick=()=>startPractice(tasks().find(t=>t.id===b.dataset.wtStart),b.dataset.wtMode));
    node.querySelectorAll('[data-wt-audio]').forEach(input=>input.onchange=()=>{const file=input.files?.[0];if(!file)return;node.querySelectorAll('audio').forEach(a=>a.pause());config.stop();releaseAudio();localAudioURL=URL.createObjectURL(file);const audio=input.parentElement.nextElementSibling;audio.src=localAudioURL;audio.hidden=false;});
  }
  function mount(target){node=target;draw();}
  function beforeNavigate(){if(run){config.notify('请先结束本轮单词任务，再切换页面。');return false;}node?.querySelectorAll('audio').forEach(a=>a.pause());config.stop();releaseAudio();learning=null;return true;}
  function beforeRender(){node=null;}
  return {normalizeState,resolve,queue,summary,questionRows,shuffleRows,review,reviewText,nextTrackTask,nextPage,record,mergeState,checkSpelling,learningMarkup,configure,mount,markup,beforeNavigate,beforeRender,isPracticing:()=>!!run||!!learning};
});
