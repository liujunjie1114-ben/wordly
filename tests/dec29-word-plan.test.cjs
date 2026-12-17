const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const plan=require('../assets/dec29-word-plan.js'),core=require('../assets/word-tasks.js'),p1=require('../assets/p1-spelling.js'),oral=require('../assets/speaking-vocab-data.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/teacher-word-tasks.js'),'utf8'),ctx);
const old=ctx.window.WordlyTeacherTasks,html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),wang=JSON.parse(html.match(/const WANG807=(\[[^\n]*\]);/)[1]);
const built=plan.build(old,p1.entries,wang,oral.items);
test('Dec 17–29 has complete dated scopes, a taper day and no new exam-day tasks',()=>{
 assert.equal(built.days.length,13);assert.equal(built.tasks.length,48);assert.equal(new Set(built.tasks.map(t=>t.id)).size,48);
 for(let n=17;n<=27;n++){const day='2026-12-'+n,ts=built.tasks.filter(t=>t.day===day);assert.equal(ts.length,4);assert.deepEqual(ts.map(t=>t.items.length),[10,10,10,10]);assert.ok(ts.every(t=>t.shuffle));}
 assert.equal(built.tasks.filter(t=>t.day==='2026-12-28').reduce((a,t)=>a+t.items.length,0),15);assert.equal(built.days.at(-2).reviewLimit,5);assert.equal(built.days.at(-1).kind,'exam');assert.equal(built.tasks.filter(t=>t.day==='2026-12-29').length,0);
 const sourceIds=new Set([...old.flatMap(t=>t.items.map(i=>i.entryId)),...p1.entries.map(e=>e.id),...wang.map(e=>'exam-807-'+e.id),...oral.items.map(e=>'exam-oral-'+e.id)]);
 for(const t of built.tasks){assert.equal(new Set(t.items.map(i=>i.entryId)).size,t.items.length);for(const i of t.items){assert.ok(sourceIds.has(i.entryId),i.entryId);assert.deepEqual(Object.keys(i).sort(),['entryId','key','label']);}}
 assert.ok(old.every(t=>t.day<'2026-12-17'));
});
test('807 aliases keep edited meanings and canonical references when a pre-existing word used a personal ID',()=>{
 const original=wang[0],personal={...original,id:'personal-original-id',zh:'我的个人释义'},entries=plan.library([], [personal],[],[original]);assert.equal(entries[0].id,'exam-807-'+original.id);assert.equal(entries[0].zh,'我的个人释义');
 const custom={...entries[0],zh:'已导入的释义'};assert.deepEqual(plan.library([custom],[personal],[],[original]),[custom]);
});
const time=d=>Date.parse('2026-12-'+d+'T09:00:00+08:00');
const library=Array.from({length:30},(_,i)=>({id:'e'+i,en:'word'+i,zh:'词'+i,status:'ready',kind:'vocabulary'}));
const sample={id:'sample-day17',day:'2026-12-17',mode:'spelling',items:library.map(e=>({key:e.id,entryId:e.id,label:e.id}))};
test('reviews take only attempted words, keep wrong words first and cap daily load',()=>{
 assert.equal(plan.reviewTask('2026-12-17',[sample],{tasks:{}},library).items.length,0);
 let s={tasks:{}};for(const e of library)s=core.record(s,sample,e.id,{entered:'try',correct:false,judgement:'auto',at:time('17')});
 const due=plan.reviewTask('2026-12-18',[sample],s,library);assert.equal(due.items.length,10);assert.equal(new Set(due.items.map(i=>i.entryId)).size,10);
 s=core.record(s,due,due.items[0].key,{entered:'correct',correct:true,judgement:'auto',at:time('18')});
 const again=plan.reviewTask('2026-12-18',[sample],s,library);assert.equal(again.items[0].entryId,due.items[0].entryId);assert.equal(again.items.length,10);assert.equal(plan.reviewTask('2026-12-28',[sample],s,library).items.length,5);
 assert.equal(plan.reviewTask('2026-12-29',[sample],s,library),null);
});
test('successful words recur at 1, 2, 6 days and missed intervals remain due',()=>{
 let s=core.record({},sample,'e0',{entered:'word0',correct:true,judgement:'auto',at:time('17')});
 let r=plan.reviewTask('2026-12-18',[sample],s,library);assert.equal(r.items.length,1);s=core.record(s,r,r.items[0].key,{entered:'word0',correct:true,judgement:'auto',at:time('18')});
 r=plan.reviewTask('2026-12-19',[sample],s,library);assert.equal(r.items.length,1);s=core.record(s,r,r.items[0].key,{entered:'word0',correct:true,judgement:'auto',at:time('19')});
 assert.equal(plan.reviewTask('2026-12-20',[sample],s,library).items.length,0);assert.equal(plan.reviewTask('2026-12-23',[sample],s,library).items.length,1);assert.equal(plan.reviewTask('2026-12-24',[sample],s,library).items.length,1);
});
test('new daily tasks do not inherit old passes; history and first input survive reviews and backups',()=>{
 const oldTask=old[0],entry=oldTask.items[0],dated={id:'dec29-2026-12-17-reading',day:'2026-12-17',items:[{key:'reading-1',entryId:entry.entryId}],mode:'meaning'};
 const lib=[{id:entry.entryId,status:'ready',en:'term',zh:'词义'}];let s=core.record({},oldTask,entry.key,{entered:'original',correct:true,judgement:'self',at:1});const original=JSON.stringify(s);
 assert.equal(core.summary(dated,s,lib).attempted,0);s=core.record(s,dated,'reading-1',{entered:'first new answer',correct:false,judgement:'self',at:time('17')});s=core.record(s,dated,'reading-1',{entered:'second answer',correct:true,judgement:'self',at:time('18')});
 assert.deepEqual(s.tasks[oldTask.id],JSON.parse(original).tasks[oldTask.id]);assert.equal(s.tasks[dated.id].items['reading-1'].first.entered,'first new answer');assert.deepEqual(core.normalizeState(JSON.parse(JSON.stringify(s))),s);
});
test('test order shuffles a copy and daily navigation never falls back to October or future tasks',()=>{
 const rows=[1,2,3,4],result=core.shuffleRows(rows,()=>0);assert.deepEqual(rows,[1,2,3,4]);assert.notDeepEqual(result,rows);assert.deepEqual([...result].sort(),rows);
 const all=[...old,...built.tasks],entries=[];assert.equal(core.nextTrackTask('2026-12-17',all,{tasks:{}},entries).day,'2026-12-17');assert.equal(core.nextTrackTask('2026-12-29',all,{tasks:{}},entries),null);assert.equal(core.nextTrackTask('2026-12-30',all,{tasks:{}},entries),null);
});
test('a capped retest appends to attempted sprint words without overwriting first answers or passing unattempted rows',()=>{
 const source={...sample,id:'dec29-2026-12-17-reading',track:plan.track},legacy={...sample,id:'legacy',track:'oct26-plan'};
 let s=core.record({},legacy,'e0',{entered:'old answer',correct:false,judgement:'self',at:1});s=core.record(s,source,'e0',{entered:'first answer',correct:false,judgement:'self',at:time('17')});
 const before=JSON.stringify(s.tasks.legacy),review=plan.reviewTask('2026-12-18',[source,legacy],s,library),key=review.items.find(i=>i.entryId==='e0').key;
 s=plan.recordResult(s,review,key,{entered:'word0',correct:true,judgement:'auto',at:time('18')},[source,legacy],core.record);
 assert.equal(s.tasks[source.id].items.e0.first.entered,'first answer');assert.equal(s.tasks[source.id].items.e0.latest.correct,true);assert.equal(s.tasks[source.id].items.e0.attempts,2);assert.equal(s.tasks[source.id].items.e1,undefined);assert.equal(JSON.stringify(s.tasks.legacy),before);
});

test('reading uses short contextual assessments with fresh claims for missed answers',()=>{
 const reading=built.tasks.filter(t=>t.subject==='reading');
 assert.deepEqual(reading.map(t=>t.questions.length),[3,3,3,3,3,3,3,3,3,3,3,2]);
 assert.ok(reading.every(t=>new Set(t.questions.map(q=>q.key)).size===t.questions.length));
 const task=reading[0],word=task.items[0],question=task.questions[0];
 let state=core.record({},task,word.key,{entered:'旧答案',correct:true,judgement:'self',at:1});
 assert.equal(core.summary(task,state,[]).correct,0);
 assert.equal(core.summary(task,state,[]).missing,0);
 assert.equal(core.questionRows(task,state,'wrong').length,0);
 const first=question.claim+' · 拿不准';
 state=core.record(state,task,question.key,{entered:first,correct:false,judgement:'auto',at:2});
 assert.equal(core.questionRows(task,state,'wrong')[0].claim,question.retry.claim);
 for(const q of core.questionRows(task,state,'remaining')){
  state=core.record(state,task,q.key,{entered:q.claim+' · 正确选项',correct:true,judgement:'auto',at:3});
 }
 assert.equal(core.summary(task,state,[]).complete,true);
 assert.equal(core.questionRows(task,state,'wrong').length,0);
 assert.equal(core.questionRows(task,state,'all')[0].lastVariant.claim,question.retry.claim);
 assert.equal(state.tasks[task.id].items[question.key].first.entered,first);
 assert.equal(state.tasks[task.id].items[word.key].first.entered,'旧答案');
 assert.deepEqual(core.normalizeState(JSON.parse(JSON.stringify(state))),state);
 assert.equal(plan.reviewTask('2026-12-18',[task],state,[]).items.length,0);
});
