const test=require('node:test'),assert=require('node:assert/strict');
const engine=require('../assets/speaking-methods.js'),data=require('../assets/speaking-methods-data.js');
test('every method contains an actionable route and at least two matching practice questions',()=>{
 assert.equal(data.length,19);assert.equal(new Set(data.map(l=>l.id)).size,19);
 for(const l of data){assert.ok(l.method.length>=3);assert.ok(l.questions.length>=2);assert.ok(l.stems.length);assert.ok(l.warning);}
 assert.deepEqual(new Set(data.map(l=>l.part)),new Set([1,2,3]));
});
test('first attempt, revision and retake survive successive sessions and repeated imports',()=>{
 let s=engine.patch({},'method-p2-place',{firstAnswer:'It was noisy.',reAnswer:'The music was loud.',problems:'More detail',started:'10'},10);
 s=engine.submit(s,'method-p2-place','first',[],11);
 s=engine.patch(s,'method-p2-place',{firstAnswer:'New first answer',reAnswer:'New retake',submitted:''},20);
 s=engine.submit(s,'method-p2-place','second',[],21);
 const p=s.progress['method-p2-place'];assert.equal(p.attempts[0].snapshot.firstAnswer,'It was noisy.');assert.equal(p.attempts[0].snapshot.reAnswer,'The music was loud.');assert.equal(p.attempts[1].snapshot.firstAnswer,'New first answer');
 const restored=engine.importPack({},engine.exportPack(s));assert.deepEqual(engine.importPack(restored,engine.exportPack(s)),restored);
 assert.throws(()=>engine.submit(engine.patch({},'method-p2-place',{keywords:'just notes'}),'method-p2-place','blank'),/先录音/);
 assert.throws(()=>engine.submit(s,'method-p2-place','duplicate'),/已保存/);
});
test('private lessons merge without overwriting drafts or creating duplicate cards',()=>{
 const pack={schema:'wordly-speaking-methods',version:1,lessons:[{id:'personal-decision',part:2,title:'个人决定',method:['列关键词'],questions:['Describe a decision.'],updated:10}]};
 let s=engine.importPack({},pack);s=engine.patch(s,'personal-decision',{keywords:'my draft'},20);s=engine.importPack(s,pack);
 assert.equal(engine.allLessons(s).length,data.length+1);assert.equal(s.progress['personal-decision'].draft.keywords.value,'my draft');assert.equal(Object.keys(s.lessons).length,1);
 assert.throws(()=>engine.importPack(s,{...pack,lessons:[{id:'bad',part:7}]}));
 assert.throws(()=>engine.importPack(s,{schema:'wrong',lessons:[]}));
});
test('field timestamps merge independent tab edits, empty newer edits and attempt history',()=>{
 let a=engine.patch({},'method-p1-wh',{keywords:'original',problems:'problem'},10),b=engine.patch(a,'method-p1-wh',{keywords:''},30);
 a=engine.patch(a,'method-p1-wh',{correction:'correction',firstAnswer:'answer'},20);a=engine.submit(a,'method-p1-wh','first',[],21);
 const merged=engine.mergeState(a,b);assert.equal(merged.progress['method-p1-wh'].draft.keywords.value,'');assert.equal(merged.progress['method-p1-wh'].draft.correction.value,'correction');assert.equal(merged.progress['method-p1-wh'].attempts.length,1);
 assert.deepEqual(engine.mergeState(merged,merged),merged);
});
test('recording-only attempts require saved recording evidence and retain its reference',()=>{
 const s=engine.patch({},'method-p2-person',{started:'10'},10),saved=engine.submit(s,'method-p2-person','voice-only',['recording-one'],20);
 assert.deepEqual(saved.progress['method-p2-person'].attempts[0].recordings,['recording-one']);
 const bad=engine.normalize(JSON.parse('{"progress":{"__proto__":{"draft":{}},"constructor":{}}}'));assert.deepEqual(bad.progress,{});
});
