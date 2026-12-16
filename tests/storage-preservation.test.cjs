const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');

test('speaking vocabulary rounds keep original storage, concurrent learning changes and backup history',async()=>{
 const site=app(fixture()),vocab=require('../assets/speaking-vocab.js');
 site.run('save();');const before=site.saved();
 let state=vocab.start(vocab.empty(),{limit:2},100,()=>0);
 state=vocab.grade(vocab.reveal(state,'my first answer',150),'stuck',{now:200,id:'sv-first'});
 assert.equal(site.run(`saveSpeakingVocabState(${JSON.stringify(state)})`),true);
 site.run(`(()=>{const fresh=JSON.parse(localStorage.getItem(KEY));fresh.words[0].correctCount=99;fresh.speaking.drafts['other-tab']={notes:'其他标签的新草稿'};localStorage.setItem(KEY,JSON.stringify(fresh));})()`);
 state=vocab.grade(vocab.reveal(state,'my next answer',250),'smooth',{now:300,id:'sv-next'});
 assert.equal(site.run(`saveSpeakingVocabState(${JSON.stringify(state)})`),true);
 assert.equal(site.run(`saveSpeakingVocabState(${JSON.stringify(state)})`),true);
 site.run('db=load();downloadBackup(db);');const exported=JSON.parse(await site.downloads[0].text());
 assert.equal(exported.words[0].correctCount,99);assert.equal(exported.speaking.drafts['other-tab'].notes,'其他标签的新草稿');
 const history=exported.speaking.drafts['vocab-recall-v1'];assert.equal(history.attempts.length,2);assert.equal(history.attempts[0].answer,'my first answer');assert.equal(history.draft.index,2);
 for(const key of ['logs','mistakes','daily','reading','memoryTyping','review'])assert.deepEqual(exported[key],before[key]);
 assert.deepEqual(exported.speaking.logs,before.speaking.logs);assert.deepEqual(exported.speaking.drafts.cue,before.speaking.drafts.cue);
 const restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(exported)})`),true);
 assert.deepEqual(restored.saved().speaking,exported.speaking);
});

test('type-based recall saves first answers and retests in the original database and full backup',async()=>{
 const original=fixture(),core=require('../assets/study-core.js');
 original.knowledge=core.normalizeState({entries:[{id:'recall-card',title:'地图题方法',question:'怎样确定参照物？',summary:'先定参照物，再看方位关系。',kind:'knowledge',categories:['listening'],status:'ready',sources:[{path:'lesson.md',locator:'第1节'}]}]});
 const site=app(original);let s=core.saveRecallDrafts(original.knowledge,{'recall-card':'首次独立答案'},10);assert.equal(site.run(`saveStudyLearning(${JSON.stringify(s)})`),true);
 s=core.submitRecall(s,'recall-card','again',{id:'recall-first',at:10});assert.equal(site.run(`saveStudyLearning(${JSON.stringify(s)})`),true);
 s=core.saveRecallDraft(s,'recall-card','复测独立答案',20);s=core.submitRecall(s,'recall-card','remembered',{id:'recall-second',at:21});assert.equal(site.run(`saveStudyLearning(${JSON.stringify(s)})`),true);
 site.run('db=load();downloadBackup(db);');const exported=JSON.parse(await site.downloads[0].text()),p=exported.knowledge.learning['recall-card'];
 assert.equal(p.recallAttempts[0].entered,'首次独立答案');assert.equal(p.recallAttempts[1].entered,'复测独立答案');assert.equal(p.recallDraft,'');assert.deepEqual(p.attempts,[]);
 const restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(exported)})`),true);assert.deepEqual(restored.saved().knowledge,site.saved().knowledge);
 for(const word of site.saved().words)assert.deepEqual(restored.saved().words.find(w=>w.id===word.id),word);
 for(const key of ['logs','mistakes','daily','reading','memoryTyping','review','speaking'])assert.deepEqual(restored.saved()[key],site.saved()[key]);
});

// Compile actual application functions, without starting the UI or using private user data.
function functionSource(name) {
  const start = html.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `Missing ${name}`);
  for (let end = html.indexOf('}', start); end >= 0; end = html.indexOf('}', end + 1)) {
    const source = html.slice(start, end + 1);
    try { new vm.Script(`(async ${source})`); return source; } catch {}
  }
  throw Error(`Cannot parse ${name}`);
}
function arraySource(name) {
  return JSON.parse(html.match(new RegExp(`const ${name}=(\\[[^\\n]*\\]);`))[1]);
}
function fixture() {
  const time = 1791330000000;
  return {
    words: [{id:'existing-word', en:'major', zh:'我的专业释义', book:'wang807-public-v1', page:1, created:time, appearances:11, correctCount:4, mastered:true, dismissed:false, example:{en:'My own example.',zh:'我的例句。'}}, {id:'personal-word',en:'my expression',zh:'个人表达',created:time,appearances:3,correctCount:1,mastered:false,dismissed:false}],
    logs: [{id:'old-log',date:time,title:'旧听写',results:[{en:'major',zh:'专业',entered:'majer',correct:false,imported:false}]}],
    mistakes: {major:{en:'major',zh:'专业',errors:3,last:time,addedAt:time}},
    settings:{mode:'audio',feedback:'end',plays:3,interval:4,auto:false,voice:''},
    daily:{'2026-10-06':{writing:true,listening1:true,listening2:false}},
    review:{major:{stage:3,due:time+604800000,last:time,lastDay:'2026-10-06',lapses:2,reviews:7,relearning:false,lastResult:'correct'},'my expression':{stage:1,due:time+172800000,last:time,lastDay:'2026-10-06',lapses:0,reviews:1,relearning:false,lastResult:'correct'}},
    memoryTyping:{major:{copies:6,recalls:4,errors:2,last:time}},
    vocabPractice:{'existing-word':{attempts:8,correct:6,last:time}},
    reading:{listening:{page:7,completed:[1,2,6],assignments:{'2026-10-06':[6,7]}},writing:{page:9,completed:[4,5],assignments:{'2026-10-06':9}}},
    lessonImports:{'first-dictation-2026-10-06':true},
    speaking:{bank:{},drafts:{cue:{notes:'保留口语草稿'}},logs:[{id:'speaking-log',topic:'My study',date:time,duration:87,notes:'旧复盘',next:'再次练习',checks:[true,false]}],custom:null}
  };
}
function app(initial) {
  const memory = new Map([['wordly_app_v1',JSON.stringify(initial)]]);
  const downloads=[];
  const context = vm.createContext({structuredClone,console,Blob,URL:{createObjectURL(blob){downloads.push(blob);return 'blob:test';},revokeObjectURL(){}},setTimeout(){},document:{createElement(){return {click(){}};}},WordlySpeakingCoach:require('../assets/speaking-coach.js'),WordlyStudyCore:require('../assets/study-core.js'),WordlyMonthPlan:require('../assets/month-plan-core.js'),localStorage:{getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)},renderNav(){},toast(){},WANG807:arraySource('WANG807'),FIRST_DICTATION:arraySource('FIRST_DICTATION'),FIRST_LESSON_ID:'first-dictation-2026-10-06',FIRST_LESSON_TIME:1791244800000});
  const names = ['uid','validCalendarDay','safeReviewNumber','normalizeReview','normalizeMemory','normalizeVocabPractice','normalizeListening','normalizeReading','normalizeSpeakingBank','normalizeSpeakingMaterial','normalizeSpeakingMaterials','normalizeSpeakingMaterialDraft','normalizeStudy','normalizeDb','load','save','seed807','seedFirstDictation','migrateReview'];
  context.WordlyWordTasks=require('../assets/word-tasks.js');
  context.WordlySpeakingStructure=require('../assets/speaking-structure.js');
  context.WordlySpeakingMethods=require('../assets/speaking-methods.js');
  names.push('saveSpeakingStructures');
  names.push('saveSpeakingMethods');
  context.WordlySpeakingVocab=require('../assets/speaking-vocab.js');
  names.push('saveSpeakingVocabState');
  context.WordlyWritingCoach=require('../assets/writing-coach.js');
  if(html.includes('function saveTeacherWordTasks('))names.push('saveTeacherWordTasks');
  if(html.includes('function saveStudyLearning('))names.push('saveStudyLearning');
  if(html.includes('function saveStudyMaterials('))names.push('saveStudyMaterials');
  for(const name of ['restoreLearningBackup','downloadRecoveryBackup','downloadBackup','saveStudyPlan','importWritingCoachPack','saveWritingLessonProgress'])if(html.includes(`function ${name}(`))names.push(name);
  vm.runInContext(`let storageReadFailed=false;const KEY='wordly_app_v1';const defaults={words:[],logs:[],mistakes:{},settings:{mode:'meaning',feedback:'instant',plays:2,interval:3,auto:false,voice:''}};${names.map(functionSource).join('\n')}let db=load();`,context);
  return {run:code=>vm.runInContext(code,context),saved:()=>JSON.parse(memory.get('wordly_app_v1')),downloads};
}

test('private writing coach import is idempotent and preserves unrelated learning and schedules',()=>{
 const site=app(fixture());site.run('save();');const before=site.saved();
 const pack={schema:'wordly-study-pack',version:1,batch:{id:'coach-test',title:'写作教练'},entries:[{id:'coach-test-one',title:'让步与回应',explanation:'先承认顾虑，再回应顾虑。',kind:'knowledge',categories:['writing'],status:'ready',sources:[{path:'private-review.md',locator:'第1节'}]}]};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)})`),true);
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)})`),true);
 const after=site.saved();assert.equal(after.knowledge.entries.filter(e=>e.id==='coach-test-one').length,1);
 for(const field of ['words','logs','mistakes','daily','review','reading','speaking','studyPlan','memoryTyping','wordTasks'])assert.deepEqual(after[field],before[field],field);
 site.run('localStorage.setItem=()=>{throw Error("quota");};');const snapshot=site.run('JSON.stringify(db)');
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify({...pack,batch:{id:'coach-test-2',title:'extra'},entries:[{...pack.entries[0],id:'coach-test-two',title:'第二条'}]})})`),false);
 assert.equal(site.run('JSON.stringify(db)'),snapshot);
});

test('interactive course progress and new lessons survive old imports, stale saves and full backup',async()=>{
 const site=app(fixture());site.run('save();');const before=site.saved();
 const card={id:'interactive-card',title:'写作方法',kind:'knowledge',categories:['writing'],sources:[{path:'private.md'}]};
 const pack={schema:'wordly-study-pack',version:1,batch:{id:'interactive-course',title:'写作'},entries:[card]};
 const oldCourse={title:'原课程',sections:[{id:'first',title:'原课',html:'<p>原课正文</p>'}],entryIds:[card.id]};
 const course={...oldCourse,sections:[...oldCourse.sections,{id:'lesson-2026-11-18',title:'11月18日互动课',type:'interactive',html:'fixture'}]};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)},${JSON.stringify(course)})`),true);
 assert.equal(site.run(`saveWritingLessonProgress('lesson-2026-11-18',{answers:[1,null],quiz:1})`),true);
 const progress=site.saved().writingCoach.lessonProgress;
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)},${JSON.stringify(oldCourse)})`),true);
 assert.equal(site.saved().writingCoach.sections.length,2);assert.deepEqual(site.saved().writingCoach.lessonProgress,progress);
 site.run('const other=JSON.parse(localStorage.getItem(KEY));other.writingCoach.lessonProgress["lesson-2026-11-18"].updated+=100;other.writingCoach.lessonProgress["lesson-2026-11-18"].state.answers=[1,0];localStorage.setItem(KEY,JSON.stringify(other));save();');
 assert.deepEqual(site.saved().writingCoach.lessonProgress['lesson-2026-11-18'].state.answers,[1,0]);
 site.run('downloadBackup(db);');const backup=JSON.parse(await site.downloads[0].text()),restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(backup)})`),true);
 assert.deepEqual(restored.saved().writingCoach,site.saved().writingCoach);
 for(const key of ['words','logs','mistakes','daily','reading','review','speaking','wordTasks','memoryTyping','studyPlan'])assert.deepEqual(site.saved()[key],before[key],key);
 const snapshot=site.run('JSON.stringify(db)');site.run('localStorage.setItem=()=>{throw Error("quota")};');
 assert.equal(site.run(`saveWritingLessonProgress('lesson-2026-11-18',{answers:[0],quiz:0})`),false);assert.equal(site.run('JSON.stringify(db)'),snapshot);
});

test('two interactive lesson tabs preserve independent answers and reject conflicting edits',()=>{
 const site=app(fixture()),card={id:'concurrent-card',title:'方法',kind:'knowledge',categories:['writing'],sources:[{path:'lesson.md'}]},pack={schema:'wordly-study-pack',version:1,batch:{id:'concurrent-lesson',title:'课程'},entries:[card]};
 const course={title:'课程',sections:[{id:'lesson-2026-11-18',title:'互动课',type:'interactive',html:'fixture'}],entryIds:[card.id]};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)},${JSON.stringify(course)})`),true);
 assert.equal(site.run(`saveWritingLessonProgress('lesson-2026-11-18',{answers:[1,null],quiz:0},{answers:[null,null],quiz:0})`),true);
 assert.equal(site.run(`saveWritingLessonProgress('lesson-2026-11-18',{answers:[null,0],quiz:1},{answers:[null,null],quiz:0})`),true);
 assert.deepEqual(site.saved().writingCoach.lessonProgress['lesson-2026-11-18'].state.answers,[1,0]);
 assert.equal(site.run(`saveWritingLessonProgress('lesson-2026-11-18',{answers:[null,0],quiz:0},{answers:[null,0],quiz:1})`),true);
 assert.deepEqual(site.saved().writingCoach.lessonProgress['lesson-2026-11-18'].state.answers,[1,0]);
 const before=site.saved();assert.equal(site.run(`saveWritingLessonProgress('lesson-2026-11-18',{answers:[0,0],quiz:0},{answers:[null,0],quiz:0})`),false);
 assert.deepEqual(site.saved(),before);
});

test('complete writing coach lessons survive reload and backup without losing existing learning',async()=>{
 const site=app(fixture());site.run('save();');const before=site.saved();
 const pack={schema:'wordly-study-pack',version:1,batch:{id:'coach-complete',title:'写作教练'},entries:[{id:'coach-complete-one',title:'双语课',kind:'knowledge',categories:['writing'],sources:[{path:'private.md'}]}]};
 const course={title:'完整教练',subtitle:'中英对照',sections:[{id:'first',title:'第一课',html:'<p>中文意思</p><p>English expression.</p>'}]};
 for(let i=0;i<2;i++)assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)},${JSON.stringify(course)})`),true);
 site.run('db=load();');assert.deepEqual(JSON.parse(site.run('JSON.stringify(db.writingCoach)')),course);
 site.run('downloadBackup(db);');const backup=JSON.parse(await site.downloads[0].text());
 const restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(backup)})`),true);
 assert.deepEqual(restored.saved().writingCoach,course);assert.equal(restored.saved().knowledge.entries.filter(e=>e.id==='coach-complete-one').length,1);
 for(const field of ['logs','mistakes','daily','reading','review','speaking','studyPlan','memoryTyping','wordTasks'])assert.deepEqual(site.saved()[field],before[field],field);
 const snapshot=site.run('JSON.stringify(db)');site.run('localStorage.setItem=()=>{throw Error("quota");};');
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)},${JSON.stringify({...course,title:'未保存版本'})})`),false);
 assert.equal(site.run('JSON.stringify(db)'),snapshot);
});

test('a stale tab saving old learning preserves the latest complete writing coach',()=>{
 const site=app(fixture()),course={title:'最新课程',subtitle:'',sections:[{id:'first',title:'第一课',html:'<p>完整正文</p>'}]};
 site.run('save();');site.run(`const other=JSON.parse(localStorage.getItem(KEY));other.writingCoach=${JSON.stringify(course)};localStorage.setItem(KEY,JSON.stringify(other));`);
 assert.equal(site.run('save();'),true);assert.deepEqual(site.saved().writingCoach,course);
});

test('a stale tab preserves newly imported coach cards, edits and review progress',()=>{
 const site=app(fixture()),core=require('../assets/study-core.js');site.run('save();');
 const card={id:'new-coach-card',title:'新课程资料',kind:'knowledge',categories:['writing'],summary:'用户已经修改的讲解',sources:[{path:'private.md'}]};
 const course={title:'新课程',subtitle:'',entryIds:[card.id],sections:[{id:'first',title:'第一课',html:'<p>完整正文</p>'}]};
 const knowledge=core.normalizeState({entries:[card],review:{[card.id]:{stage:3,due:900,last:800,reviews:4,lapses:1}}});
 site.run(`const other=JSON.parse(localStorage.getItem(KEY));other.writingCoach=${JSON.stringify(course)};other.knowledge=${JSON.stringify(knowledge)};localStorage.setItem(KEY,JSON.stringify(other));`);
 assert.equal(site.run('save();'),true);
 assert.deepEqual(site.saved().writingCoach,course);
 assert.deepEqual(site.saved().knowledge.entries,knowledge.entries);
 assert.deepEqual(site.saved().knowledge.review,knowledge.review);
});

test('another tab saving unrelated records cannot silently undo a coach card edit',()=>{
 const site=app(fixture()),core=require('../assets/study-core.js');
 const card={id:'editable-coach-card',title:'课程资料',kind:'knowledge',categories:['writing'],summary:'原讲解',sources:[{path:'private.md'}]};
 const course={title:'课程',subtitle:'',entryIds:[card.id],sections:[{id:'first',title:'第一课',html:'<p>正文</p>'}]};
 site.run(`db.knowledge=${JSON.stringify(core.normalizeState({entries:[card]}))};db.writingCoach=${JSON.stringify(course)};save();`);
 site.run('const other=JSON.parse(localStorage.getItem(KEY));other.settings.plays=7;localStorage.setItem(KEY,JSON.stringify(other));');
 assert.equal(site.run('const edited=structuredClone(db.knowledge);edited.entries[0].summary="我的新讲解";saveStudyMaterials(edited);'),true);
 assert.equal(site.saved().knowledge.entries[0].summary,'我的新讲解');
});

test('conflicting coach edits stop the save and retain the version already in storage',()=>{
 const site=app(fixture()),core=require('../assets/study-core.js');
 const card={id:'conflicting-coach-card',title:'课程资料',kind:'knowledge',categories:['writing'],summary:'原讲解',sources:[{path:'private.md'}]};
 const course={title:'课程',subtitle:'',entryIds:[card.id],sections:[{id:'first',title:'第一课',html:'<p>正文</p>'}]};
 site.run(`db.knowledge=${JSON.stringify(core.normalizeState({entries:[card]}))};db.writingCoach=${JSON.stringify(course)};save();`);
 site.run('const other=JSON.parse(localStorage.getItem(KEY));other.knowledge.entries[0].summary="另一标签的新讲解";localStorage.setItem(KEY,JSON.stringify(other));');
 assert.equal(site.run('const edited=structuredClone(db.knowledge);edited.entries[0].summary="当前标签的新讲解";saveStudyMaterials(edited);'),false);
 assert.equal(site.saved().knowledge.entries[0].summary,'另一标签的新讲解');
});

test('failed coach imports keep records loaded from another tab before the failure',()=>{
 const site=app(fixture()),pack={schema:'wordly-study-pack',version:1,batch:{id:'coach-race',title:'写作教练'},entries:[{id:'coach-race-one',title:'第一课',kind:'knowledge',categories:['writing'],sources:[{path:'lesson.md'}]}]};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)})`),true);
 site.run('const other=JSON.parse(localStorage.getItem(KEY));other.logs.push({id:"other-tab-log",date:1,title:"另一标签的新日志",results:[]});localStorage.setItem(KEY,JSON.stringify(other));');
 const conflicting={...pack,entries:[{...pack.entries[0],title:'编号冲突的其他内容'}]};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(conflicting)})`),false);
 assert.equal(site.run('save();'),true);assert.ok(site.saved().logs.some(l=>l.id==='other-tab-log'));
});

test('coach course links use retained existing IDs when an imported card merges by identity',()=>{
 const site=app(fixture()),pack={schema:'wordly-study-pack',version:1,batch:{id:'coach-alias',title:'写作教练'},entries:[{id:'existing-card',title:'同一张卡',kind:'knowledge',categories:['writing'],sources:[{path:'lesson.md'}]}]};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(pack)})`),true);
 const incoming={...pack,entries:[{...pack.entries[0],id:'incoming-card'}]},course={title:'完整教练',subtitle:'',sections:[{id:'first',title:'第一课',html:'<p>正文</p>'}],entryIds:['incoming-card']};
 assert.equal(site.run(`importWritingCoachPack(${JSON.stringify(incoming)},${JSON.stringify(course)})`),true);
 assert.deepEqual(site.saved().writingCoach.entryIds,['existing-card']);assert.equal(site.saved().knowledge.entries.length,1);
});
test('task review export stays read-only and preserves all learning fields through complete backup and restore',async()=>{
  const original=fixture(),core=require('../assets/word-tasks.js');
  const task={id:'review-backup',day:'2026-10-22',title:'复盘保护',items:[{key:'review-one',entryId:'review-entry'}]};
  original.wordTasks=core.record({},task,'review-one',{entered:'original attempt',correct:false,judgement:'auto',at:1});
  original.wordTasks=core.record(original.wordTasks,task,'review-one',{entered:'alternative answer',correct:true,judgement:'self',at:2});
  const site=app(original);site.run('save();');const before=JSON.stringify(site.saved());
  const report=core.reviewText(task,site.saved().wordTasks,[{id:'review-entry',status:'ready',en:'sample expression',zh:'测试参考'}]);
  assert.match(report,/original attempt/);assert.match(report,/alternative answer/);assert.equal(JSON.stringify(site.saved()),before);
  site.run('downloadBackup(db);');const backup=JSON.parse(await site.downloads[0].text()),restored=app(fixture());
  assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(backup)})`),true);
  for(const key of ['wordTasks','logs','mistakes','daily','reading','memoryTyping','review','speaking'])assert.ok(JSON.stringify(restored.saved()[key])===JSON.stringify(site.saved()[key]),key+' preserved');
  for(const word of site.saved().words)assert.deepEqual(restored.saved().words.find(w=>w.id===word.id),word);
});

test('deployment continues using existing learning and recording storage identities',()=>{
  assert.match(html,/const KEY='wordly_app_v1'/);
  assert.match(html,/indexedDB\.open\('wordly_audio_v1',1\)/);
  assert.doesNotMatch(html,/localStorage\.clear\s*\(|indexedDB\.deleteDatabase\s*\(/);
});

test('knowledge read state, familiarity, failed checks and drafts survive backup, import and restore',async()=>{
 const original=fixture(),core=require('../assets/study-core.js'),quiz=require('../assets/knowledge-checks.js')['supp-cause-direction'];
 original.knowledge=core.normalizeState({entries:[{id:quiz.entryId,title:'因果搭配',kind:'knowledge',categories:['writing'],summary:'个人解释',example:'My own sentence.',sources:[{path:'my-note.md',locator:'第一节'}]}],review:{[quiz.entryId]:{stage:2,due:123456,last:100,reviews:2,lapses:0}}});
 let next=core.markViewed(original.knowledge,quiz.entryId,200);next=core.setFamiliarity(next,quiz.entryId,'partial',201);
 next=core.submitCheck(next,quiz.entryId,quiz,{'cause-in':'from','effect-from':'from',contribution:'b'},{at:202,id:'original-failed'});
 next=core.saveCheckDraft(next,quiz.entryId,quiz,{'cause-in':'in'},203,['cause-in']);
 next=core.setLibraryView(next,{subject:'writing',kind:'knowledge',phase:'practiced',query:'因果',limit:36,lastId:quiz.entryId,scroll:900},204);
 const site=app(original);assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),true);site.run('db=load();downloadBackup(db);');
 assert.deepEqual(site.saved().knowledge.learning,next.learning);assert.deepEqual(site.saved().knowledge.review,original.knowledge.review);
 for(const key of ['words','logs','mistakes','daily','reading','memoryTyping','review'])assert.deepEqual(site.saved()[key],original[key]);
 const backup=JSON.parse(await site.downloads[0].text()),restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(backup)})`),true);
 assert.deepEqual(restored.saved().knowledge,next);
 site.run('localStorage.setItem=()=>{throw Error("quota");};');const before=site.run('JSON.stringify(db)');assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),false);assert.equal(site.run('JSON.stringify(db)'),before);
});
test('ordinary saves merge knowledge progress written in another tab without replacing private content',()=>{
 const original=fixture(),core=require('../assets/study-core.js');original.knowledge=core.normalizeState({entries:[{id:'existing-kp',title:'我的私人解释',summary:'不覆盖这段',categories:['reading'],sources:[{path:'private.md',locator:'第一节'}]}]});
 const site=app(original);site.run('const other=structuredClone(db);other.knowledge=WordlyStudyCore.markViewed(other.knowledge,"existing-kp",777);other.knowledge=WordlyStudyCore.setFamiliarity(other.knowledge,"existing-kp","partial",778);localStorage.setItem(KEY,JSON.stringify(WordlyStudyCore.writeDb(other)));save();db=load();');
 assert.equal(site.saved().knowledge.learning['existing-kp'].seenAt,777);assert.equal(site.saved().knowledge.learning['existing-kp'].familiarity,'partial');
 assert.deepEqual(site.saved().knowledge.entries,original.knowledge.entries);assert.deepEqual(site.saved().logs,original.logs);
});
test('metadata saves reuse the current database, but reload on another-tab change or a failed save',()=>{
 const original=fixture(),core=require('../assets/study-core.js');original.knowledge=core.normalizeState({entries:[{id:'kp-cache',title:'缓存验证',categories:['reading'],sources:[{path:'local.md',locator:'第一节'}]}]});
 const site=app(original),next=core.markViewed(original.knowledge,'kp-cache',777);
 site.run('const originalLoad=load,baseline=load.lastRaw;let loads=0;load=function(){loads++;return originalLoad();};load.lastRaw=baseline;');
 assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),true);assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),true);assert.equal(site.run('loads'),0);
 site.run('const other=structuredClone(db);other.logs.push({id:"other-tab-cache",date:10,title:"其他标签",results:[]});localStorage.setItem(KEY,JSON.stringify(WordlyStudyCore.writeDb(other)));');
 assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),true);assert.equal(site.run('loads'),1);assert.equal(site.saved().logs.at(-1).id,'other-tab-cache');
 site.run('const priorWrite=localStorage.setItem;localStorage.setItem=()=>{throw Error("quota");};');assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),false);site.run('localStorage.setItem=priorWrite;');assert.equal(site.run(`saveStudyLearning(${JSON.stringify(next)})`),true);assert.equal(site.run('loads'),2);
});

test('teacher task first answers and retests survive reload and complete backup without changing prior learning',async()=>{
  const original=fixture(),core=require('../assets/word-tasks.js');
  const task={id:'teacher-2026-10-13-reading',items:[{key:'r-1',entryId:'a'}]};
  original.wordTasks=core.record({},task,'r-1',{entered:'增加',correct:false,judgement:'self',at:1});
  const site=app(original);site.run('save();db=load();downloadBackup(db);');
  assert.deepEqual(site.saved().wordTasks,original.wordTasks);
  assert.deepEqual(JSON.parse(await site.downloads[0].text()).wordTasks,original.wordTasks);
  for(const key of ['words','logs','mistakes','review','memoryTyping','daily','reading'])assert.deepEqual(site.saved()[key],original[key],key);
  const empty=app(fixture());assert.deepEqual(JSON.parse(empty.run('JSON.stringify(db.wordTasks)')),{tasks:{}});
  site.run('saveTeacherWordTasks(WordlyWordTasks.record(db.wordTasks,{id:"teacher-2026-10-13-reading",items:[{key:"r-1",entryId:"a"}]},"r-1",{entered:"上升",correct:true,judgement:"self",at:2}));db=load();');
  assert.equal(site.saved().wordTasks.tasks[task.id].items['r-1'].first.entered,'增加');
  assert.equal(site.saved().wordTasks.tasks[task.id].items['r-1'].latest.correct,true);
});

test('explicit backup restore can recover corrupt teacher task data instead of merging damaged bytes',()=>{
 const damaged=fixture();damaged.wordTasks={tasks:{broken:{items:[],history:[]}}};
 const site=app(damaged);assert.equal(site.run('storageReadFailed'),true);
 assert.equal(site.run(`restoreLearningBackup(${JSON.stringify(fixture())})`),true);
 assert.deepEqual(site.saved().wordTasks,{tasks:{}});
});

test('saving a teacher answer uses latest other-tab learning records and rolls back on quota failure',()=>{
 const original=fixture(),site=app(original),core=require('../assets/word-tasks.js');
 site.run('const newer=structuredClone(db);newer.logs.push({id:"other-tab",date:10,title:"另一个标签的听写",results:[]});localStorage.setItem(KEY,JSON.stringify(WordlyStudyCore.writeDb(newer)));');
 const task={id:'teacher-2026-10-13-reading',items:[{key:'r-1',entryId:'a'}]},next=core.record({},task,'r-1',{entered:'上升',correct:true,judgement:'self',at:1});
 assert.equal(site.run(`saveTeacherWordTasks(${JSON.stringify(next)})`),true);
 assert.equal(site.saved().logs.at(-1).id,'other-tab');
 const before=site.run('JSON.stringify(db)');site.run('localStorage.setItem=()=>{throw Error("quota");};');
 assert.equal(site.run('saveTeacherWordTasks({tasks:{}})'),false);
 assert.equal(site.run('JSON.stringify(db)'),before);
});

test('fast dictation pace survives reload without altering any learning records',()=>{
  const initial=fixture();initial.settings.plays=1;initial.settings.interval=0;
  const site=app(initial);site.run('save();db=load();');
  assert.equal(site.saved().settings.plays,1);assert.equal(site.saved().settings.interval,0);
  for(const key of ['words','logs','mistakes','review','memoryTyping','daily','reading'])assert.deepEqual(site.saved()[key],initial[key],key);
});

test('topic evidence checks survive save, reload and backup with the old records intact',async()=>{
  const original=fixture();
  original.speaking.coachReview={'P2-MEDICAL-UNCLE--future':{checks:[true,false,true,false,true,false,true,false],proof:'这是未来职业意愿，不能写成已经是医生。',logic:'claim',updated:1791700000000}};
  original.speaking.drafts.cue.coachChecks=[true,false,true,false,true,false,true,true];
  original.speaking.logs[0].coachChecks=[true,true,false,false,true,true,false,true];
  const site=app(original);site.run('save();db=load();downloadBackup(db);');
  const exported=JSON.parse(await site.downloads[0].text());
  assert.deepEqual(exported.speaking.coachReview,original.speaking.coachReview);
  assert.deepEqual(exported.speaking.drafts,original.speaking.drafts);
  assert.deepEqual(exported.speaking.logs,original.speaking.logs);
  for(const field of ['words','logs','mistakes','daily','review','memoryTyping','reading'])assert.deepEqual(exported[field],original[field],field);
  const empty=app(fixture());assert.deepEqual(JSON.parse(empty.run('JSON.stringify(db.speaking.coachReview)')),{});
});
test('compressed large words load, re-save and export as a readable complete backup',async()=>{
  const original=fixture();original.words=Array.from({length:6500},(_,i)=>({id:'private-'+i,en:'word '+i,zh:'我的意思',created:1791330000000+i,appearances:11,correctCount:3,mastered:true,dismissed:false,example:{en:'My edited English example to keep intact '+i,zh:'个人例句'}}));
  const core=require('../assets/study-core.js');original.knowledge=core.normalizeState(null);const stored=core.writeDb(original);assert.equal(stored.words.encoding,'lz-string-utf16-v1');
  const site=app(stored);site.run('save();db=load();downloadBackup(db);');
  const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
  const digest=value=>require('node:crypto').createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
  assert.equal(digest(JSON.parse(site.run('JSON.stringify(db.words)'))),digest(original.words));
  const exported=JSON.parse(await site.downloads[0].text());assert.equal(digest(exported.words),digest(original.words));assert.deepEqual(exported.logs,original.logs);assert.deepEqual(exported.mistakes,original.mistakes);
});

test('legacy compressed word counters migrate losslessly and damaged split progress blocks overwriting',()=>{
  const original=fixture();original.words=Array.from({length:4200},(_,i)=>({...original.words[0],id:'legacy-'+i,en:'legacy '+i,zh:'Synthetic definition '.repeat(12).trim()}));
  const lz=require('../assets/lz-string.js'),core=require('../assets/study-core.js');
  function pack(value){const raw=JSON.stringify(value);let hash=2166136261;for(let i=0;i<raw.length;i++)hash=Math.imul(hash^raw.charCodeAt(i),16777619);return {encoding:'lz-string-utf16-v1',length:raw.length,checksum:(hash>>>0).toString(16),data:lz.compressToUTF16(raw)};}
  const legacy={...original,words:pack(original.words),knowledge:pack(core.normalizeState(null))};
  const site=app(legacy);site.run('save();');assert.ok(site.saved().studyWordProgress);site.run('db=load();');
  assert.deepEqual(JSON.parse(site.run('JSON.stringify(db.words)')),original.words);
  for(const key of ['logs','mistakes','daily','review','memoryTyping'])assert.deepEqual(site.saved()[key],original[key]);
  const damaged=site.saved();damaged.studyWordProgress.data='broken';const broken=app(damaged);
  assert.equal(broken.run('storageReadFailed'),true);assert.equal(broken.run('save()'),false);
  assert.deepEqual(broken.saved(),damaged);
});
test('old learning records survive loading, saving and another load',()=>{
  const original=fixture(),site=app(original);
  site.run('save();db=load();save();');
  const saved=site.saved();
  for(const field of ['words','logs','mistakes','daily','review','memoryTyping','vocabPractice','reading','lessonImports'])assert.deepEqual(saved[field],original[field],field);
  assert.deepEqual(saved.speaking.drafts,original.speaking.drafts);
  assert.deepEqual(saved.speaking.logs,original.speaking.logs);
});
test('repeated built-in imports keep mastered words, personal examples and existing schedules',()=>{
  const original=fixture(),site=app(original);
  site.run('seed807();seedFirstDictation();migrateReview();save();');
  const first=site.saved();
  site.run('db=load();seed807();seedFirstDictation();migrateReview();save();');
  assert.deepEqual(site.saved(),first);
  assert.deepEqual(first.words.find(w=>w.id==='existing-word'),original.words[0]);
  assert.deepEqual(first.words.find(w=>w.id==='personal-word'),original.words[1]);
  for(const field of ['logs','mistakes','review','memoryTyping','daily','reading'])assert.deepEqual(first[field],original[field],field);
});
test('personal speaking materials and unfinished drafts survive backup restoration and reload',()=>{
  const original=fixture();
  original.speaking.materials=[{id:'spm-course-note',part:2,title:'我的课程题补充',cue:'What did you learn?',keywords:'design, prototype',story:'暑期课程的具体经历',answer:'I learned to solve real problems.',corrections:'industry design → industrial design',next:'补充一个产品例子',tags:'课程，经历',status:'ready',sourceId:'course-impressed',created:1791330000000,updated:1791330100000}];
  original.speaking.materialDraft={id:null,part:3,title:'还没写完的题',cue:'Why is education important?',keywords:'',story:'',answer:'Education helps',corrections:'',next:'',tags:'',status:'draft',sourceId:'',created:0,updated:1791330200000};
  const site=app(original);
  site.run('save();db=load();seed807();seedFirstDictation();migrateReview();save();');
  assert.deepEqual(site.saved().speaking.materials,original.speaking.materials);
  assert.deepEqual(site.saved().speaking.materialDraft,original.speaking.materialDraft);
  for(const field of ['logs','mistakes','review','memoryTyping','daily','reading'])assert.deepEqual(site.saved()[field],original[field],field);
});

test('study knowledge edits, sources and due dates survive backup restoration and seeding',()=>{
  const core=require('../assets/study-core.js'),original=fixture();
  original.knowledge=core.normalizeState({entries:[{id:'kp-existing',title:'我的知识点',categories:['reading'],summary:'自己的解释',example:'My own example.',sources:[{path:'local-note.md',locator:'第 2 节'}]}],review:{'kp-existing':{stage:3,due:1791800000000,last:1791300000000,reviews:7,lapses:2}},imports:[{id:'my-pack',title:'私人整理',date:1791300000000,added:1,merged:0}]});
  const site=app(original);
  site.run('save();db=load();seed807();seedFirstDictation();migrateReview();save();');
  assert.deepEqual(site.saved().knowledge,original.knowledge);
  for(const field of ['logs','mistakes','review','memoryTyping','daily','reading'])assert.deepEqual(site.saved()[field],original[field],field);
});

test('missing study fields in old backups gain empty defaults without changing other learning',()=>{
  const original=fixture(),site=app(original);site.run('save()');
  assert.deepEqual(site.saved().knowledge,{entries:[],review:{},imports:[]});
  assert.deepEqual(site.saved().words,original.words);
});

test('a broken stored record is not overwritten by fallback initialization',()=>{
  const site=app(fixture());site.run("localStorage.setItem(KEY,'{broken');db=load();seed807();seedFirstDictation();migrateReview();save();");
  assert.equal(site.run('localStorage.getItem(KEY)'),'{broken');
  assert.equal(site.run('storageReadFailed'),true);
});

test('study and wordbook imports save together without changing historical progress',()=>{
  assert.ok(html.includes('function saveStudyMaterials('));
  const original=fixture(),site=app(original);
  const baseline=JSON.parse(site.run('JSON.stringify(db)'));
  const pack={schema:'wordly-study-pack',version:1,batch:{id:'new-topics',title:'主题词汇'},entries:[{id:'new-engaging',title:'engaging',kind:'vocabulary',en:'engaging',zh:'吸引人的',categories:['speaking'],sources:[{path:'Movies.docx',locator:'段落 5'}]}]};
  site.run(`const studyPack=${JSON.stringify(pack)};saveStudyMaterials(WordlyStudyCore.merge(db.knowledge,studyPack).state,studyPack);db=load();save();`);
  const saved=site.saved();
  assert.equal(saved.knowledge.entries.length,1);
  assert.equal(saved.words.find(w=>w.en==='engaging').studySources[0].path,'Movies.docx');
  for(const field of ['logs','mistakes','daily','review','memoryTyping','vocabPractice','reading','speaking'])assert.deepEqual(saved[field],baseline[field],field);
  assert.deepEqual(saved.words.slice(0,2),original.words);
  const before=site.run('JSON.stringify(db)');
  site.run('storageReadFailed=true;saveStudyMaterials(WordlyStudyCore.normalizeState(null),studyPack);');
  assert.equal(site.run('JSON.stringify(db)'),before);
});

test('application reloads compact private imports and refuses to overwrite damaged compressed data',()=>{
  const core=require('../assets/study-core.js'),original=fixture();
  original.knowledge={entries:[{id:'big-private',title:'大型私人资料',categories:['grammar'],explanation:'本机资料。'.repeat(2000),sources:[{path:'private.pdf',locator:'第 1 页'}]}],review:{},imports:[]};
  original.words.push(...Array.from({length:600},(_,i)=>({id:'study-bulk-'+i,en:'private word '+i,zh:'个人词条',created:1,appearances:2,correctCount:1,mastered:false,dismissed:false,studySources:[{path:'private.pdf',locator:'第 1 页'}],example:{en:'Example '+i+' '.repeat(1800),zh:'个人例句'}})));
  const site=app(original),baseline=JSON.parse(site.run('JSON.stringify(db)'));
  site.run('save();db=load();');
  assert.equal(site.saved().knowledge.encoding,'lz-string-utf16-v1');
  assert.deepEqual(JSON.parse(site.run('JSON.stringify(db)')),baseline);
  assert.deepEqual(core.readDb(site.saved()),baseline);
  site.run("const damaged=JSON.parse(localStorage.getItem(KEY));damaged.knowledge.data='broken';localStorage.setItem(KEY,JSON.stringify(damaged));db=load();save();");
  assert.equal(site.run('storageReadFailed'),true);
  assert.equal(site.saved().knowledge.data,'broken');
});

test('explicit valid restore recovers a blocked store',()=>{
  const original=fixture(),site=app(original);
  site.run('storageReadFailed=true;db=normalizeDb(defaults);');
  assert.equal(site.run(`restoreLearningBackup(${JSON.stringify(original)})`),true);
  assert.equal(site.run('storageReadFailed'),false);
  assert.deepEqual(site.saved().logs,original.logs);
  assert.deepEqual(site.saved().mistakes,original.mistakes);
});

test('quota failure rolls restore back',()=>{
  const original=fixture(),site=app(original),before=site.run('JSON.stringify(db)');
  site.run('storageReadFailed=true;localStorage.setItem=()=>{throw Error("QuotaExceededError")};');
  assert.equal(site.run(`restoreLearningBackup(${JSON.stringify({...original,logs:[]})})`),false);
  assert.equal(site.run('JSON.stringify(db)'),before);
  assert.equal(site.run('storageReadFailed'),true);
  assert.deepEqual(site.saved(),original);
});

test('recovery export retains malformed original bytes',async()=>{
  const site=app(fixture());
  site.run("localStorage.setItem(KEY,'{broken original');db=load();downloadRecoveryBackup();");
  assert.equal(await site.downloads[0].text(),'{broken original');
  assert.equal(site.run('localStorage.getItem(KEY)'),'{broken original');
});

test('old backups gain an empty month plan without changing history',()=>{
  const original=fixture(),site=app(original);
  assert.equal(site.run('db.studyPlan'),null);
  site.run('save();');
  for(const field of ['words','logs','mistakes','daily','review','reading'])assert.deepEqual(site.saved()[field],original[field]);
});

test('month plan completion survives reload and joint import failure rolls all three states back',()=>{
  const site=app(fixture());
  site.run("const lesson={id:'lesson',title:'阅读知识',categories:['reading'],kind:'knowledge',status:'ready',sources:[{path:'lesson.pdf',locator:'第1页'}]};db.knowledge=WordlyStudyCore.normalizeState({entries:[lesson]});let plan=WordlyMonthPlan.create({entries:[lesson],startDay:'2026-10-09',now:1});plan=WordlyMonthPlan.setTask(plan,plan.days[0].tasks.find(t=>t.subject==='reading').id,{selfReported:true,notes:'原文证据'});saveStudyPlan(plan);db=load();");
  assert.equal(site.saved().studyPlan.days[0].tasks.find(t=>t.subject==='reading').selfReported,true);
  const before=site.run('JSON.stringify(db)');
  site.run("localStorage.setItem=()=>{throw Error('quota')};const incoming={schema:'wordly-study-pack',version:1,batch:{id:'extra',title:'新增'},entries:[{id:'extra',title:'extra',kind:'vocabulary',en:'extra',zh:'额外的',categories:['reading'],sources:[{path:'extra.pdf',locator:'第1页'}]}]};saveStudyMaterials(WordlyStudyCore.merge(db.knowledge,incoming).state,incoming);");
  assert.equal(site.run('JSON.stringify(db)'),before);
});

test('nonexistent evidence cannot count as completed practice',()=>{
  const site=app(fixture());
  site.run("const plan=WordlyMonthPlan.create({entries:[{id:'lesson',title:'知识',kind:'knowledge',status:'ready',categories:['reading']}],startDay:'2026-10-09',now:1});plan.days[0].tasks[0].evidence=[{type:'dictation-log',id:'fake-log'}];");
  assert.equal(site.run('saveStudyPlan(plan)'),false);
  assert.equal(site.run('db.studyPlan'),null);
});

test('the teacher timetable preserves old results and future-day answers through backup and reload',async()=>{
  const core=require('../assets/word-tasks.js'),context={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../assets/teacher-word-tasks.js'),'utf8'),context);
  const published=context.window,original=fixture();let progress={tasks:{}};
  for(const day of ['2026-10-19','2026-10-20','2026-11-20']){
    const task=published.WordlyTeacherTasks.find(t=>t.day===day&&t.subject==='reading');
    progress=core.record(progress,task,task.items[0].key,{entered:'首次原答案',correct:false,judgement:'self',at:1});
    progress=core.record(progress,task,task.items[0].key,{entered:'复测通过',correct:true,judgement:'self',at:2});
  }
  original.wordTasks=progress;const site=app(original);
  core.configure({tasks:published.WordlyTeacherTasks,plan:published.WordlyTeacherPlan,reviewDays:published.WordlyTeacherReviewDays,getDb:()=>original});
  for(const day of published.WordlyTeacherPlan)core.markup(day.day);
  site.run('save();db=load();downloadBackup(db);');
  assert.deepEqual(site.saved().wordTasks,progress);
  assert.deepEqual(JSON.parse(await site.downloads[0].text()).wordTasks,progress);
  for(const field of ['words','logs','mistakes','daily','review','reading'])assert.deepEqual(site.saved()[field],original[field]);
});


test('stopped audio is temporary until explicit admission; admission is idempotent', async () => {
  const written=[];
  const context={Blob,Date,recClock:null,recLimit:null,clearInterval(){},clearTimeout(){},uid:()=> 'test-audio',recState:{},page:'speaking-training',speakingTab:'bank',updateRecorderUi(){},loadRecordingList(){},recordingBusy:()=>false,persistRecording:async item=>written.push(item)};
  vm.createContext(context);
  vm.runInContext('async '+functionSource('finishRecording')+'\nasync '+functionSource('retrySaveRecording'),context);
  await context.finishRecording({stream:{getTracks:()=>[{stop(){}}]},recorder:{mimeType:'audio/webm'},chunks:[new Blob(['audio'])],started:Date.now(),context:{topicId:'private-question'}});
  assert.equal(written.length,0);
  assert.equal(context.recState.latest.saved,false);
  await context.retrySaveRecording();await context.retrySaveRecording();
  assert.equal(written.length,1);
  assert.equal(written[0].topicId,'private-question');
  assert.equal(context.recState.latest.saved,true);
});

test('clearing audio requires confirmation and touches only audio stores', async () => {
  let allow=false;const touched=[];
  const context={recordingBusy:()=>false,recordingMetadata:async()=>[{},{}],confirm:()=>allow,toast(){},audioTransaction:async(stores,mode,fn)=>{assert.deepEqual(Array.from(stores),['recordings','recordingBlobs']);assert.equal(mode,'readwrite');fn({objectStore:name=>({clear:()=>touched.push(name)})});},URL:{revokeObjectURL(){}},recUrls:new Map(),recState:{latest:{saved:true}},updateRecorderUi(){},loadRecordingList(){}};
  vm.createContext(context);vm.runInContext('async '+functionSource('clearRecordingLibrary'),context);
  await context.clearRecordingLibrary();assert.equal(touched.length,0);
  allow=true;await context.clearRecordingLibrary();assert.deepEqual(touched,['recordings','recordingBlobs']);
});

test('structure practice survives reload, complete backup and repeated imports without changing existing learning',async()=>{
 const a=require('../assets/speaking-structure.js'),site=app(fixture());site.run('save();');const before=site.saved();
 const q=a.makeBank([{question:'Do you like shoes?',topic:'Shoes'}])[0];
 let state=a.importPack({},a.exportPack({},[q]));state=a.saveDraft(state,q.id,{draft:'My first answer',correction:'My corrected answer',error:'like doing'},10);state=a.submit(state,q.id,{id:'structure-first',at:11,status:'again'});
 state.frameworks.A={text:'Position, reason, detail, feeling',updated:12};state.session={group:'A',ids:[q.id],index:0,updated:12};
 assert.equal(site.run(`saveSpeakingStructures(${JSON.stringify(state)})`),true);
 site.run('db=load();');assert.equal(site.run(`db.speaking.structures.progress['${q.id}'].firstAnswer`),'My first answer');
 assert.equal(site.run(`saveSpeakingStructures(${JSON.stringify(state)})`),true);
 site.run('downloadBackup(db);');const backup=JSON.parse(await site.downloads[0].text());
 const restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(backup)})`),true);assert.deepEqual(restored.saved().speaking.structures,site.saved().speaking.structures);
 for(const field of ['words','logs','mistakes','daily','reading','review','memoryTyping','wordTasks','studyPlan'])assert.deepEqual(site.saved()[field],before[field],field);
 for(const field of ['bank','drafts','logs','materials','materialDraft','coachReview','custom'])assert.deepEqual(site.saved().speaking[field],before.speaking[field],field);
 const snapshot=site.run('JSON.stringify(db)');site.run('localStorage.setItem=()=>{throw Error("quota");};');assert.equal(site.run(`saveSpeakingStructures(${JSON.stringify({...state,frameworks:{A:{text:'Unsaved change',updated:30}}})})`),false);assert.equal(site.run('JSON.stringify(db)'),snapshot);
});

test('a stale tab saving other work preserves structure practice written by another tab',()=>{
 const a=require('../assets/speaking-structure.js'),site=app(fixture());site.run('save();');
 const q=a.makeBank([{question:'Do you like music?',topic:'Music'}])[0];let state=a.saveDraft({},q.id,{draft:'New answer in another tab'},20);state=a.submit(state,q.id,{id:'other-tab-answer',at:21,status:'practised'});
 site.run(`const other=JSON.parse(localStorage.getItem(KEY));other.speaking.structures=${JSON.stringify(state)};localStorage.setItem(KEY,JSON.stringify(other));`);
 assert.equal(site.run('save();'),true);assert.equal(site.saved().speaking.structures.progress[q.id].firstAnswer,'New answer in another tab');
});

test('guided methods preserve prior learning through import, drafts, retests, backup and restore',async()=>{
 const site=app(fixture()),engine=require('../assets/speaking-methods.js');
 let s=engine.importPack({}, {schema:'wordly-speaking-methods',version:1,lessons:[{id:'personal-test',part:2,title:'我的练习',method:['列关键词'],questions:['Describe a useful object.'],stems:[]}]});
 s=engine.patch(s,'personal-test',{firstAnswer:'First answer',question:'Describe a useful object.'},10);s=engine.submit(s,'personal-test','first',[],11);
 assert.equal(site.run(`saveSpeakingMethods(${JSON.stringify(s)})`),true);
 site.run('db=load();downloadBackup(db);');const backup=JSON.parse(await site.downloads[0].text());assert.equal(backup.speaking.methods.progress['personal-test'].attempts[0].snapshot.firstAnswer,'First answer');
 const restored=app(fixture());assert.equal(restored.run(`restoreLearningBackup(${JSON.stringify(backup)})`),true);assert.deepEqual(restored.saved().speaking.methods,site.saved().speaking.methods);
 const before=fixture(),saved=site.saved();for(const k of ['words','logs','mistakes','daily','reading','memoryTyping','review'])assert.deepEqual(saved[k],JSON.parse(site.run('JSON.stringify(normalizeDb('+JSON.stringify(before)+'))'))[k]);
 for(const k of ['drafts','logs','bank'])assert.deepEqual(saved.speaking[k],JSON.parse(site.run('JSON.stringify(normalizeDb('+JSON.stringify(before)+'))')).speaking[k]);
 const draft=engine.patch(s,'personal-test',{reAnswer:'unsaved draft'},20),blocked=app(fixture());blocked.run('localStorage.setItem=()=>{throw Error("quota")};');assert.equal(blocked.run(`saveSpeakingMethods(${JSON.stringify(draft)})`),false);assert.equal(blocked.run('db.speaking.methods.progress["personal-test"]'),undefined);
});
test('guided methods preserve independent tabs and block writes after corrupt storage',()=>{
 const site=app(fixture()),e=require('../assets/speaking-methods.js');const stale=e.patch({},'method-p1-wh',{keywords:'left note'},10);
 const other=e.patch({},'method-p1-wh',{problems:'other tab'},11);site.run('localStorage.setItem(KEY,JSON.stringify({...db,speaking:{...db.speaking,methods:'+JSON.stringify(other)+'}}));');assert.equal(site.run('saveSpeakingMethods('+JSON.stringify(stale)+')'),true);
 const out=site.saved().speaking.methods.progress['method-p1-wh'].draft;assert.equal(out.keywords.value,'left note');assert.equal(out.problems.value,'other tab');
 site.run('localStorage.setItem(KEY,"broken json");db=load();');assert.equal(site.run('saveSpeakingMethods('+JSON.stringify(stale)+')'),false);
});
