import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,evaluate,sanitize,checklist,encodeState,decodeState,markdownReport,TRANSPARENCY} from '../ai-governance-toolkit/model.mjs';

test('all nine independently specified matrix outcomes',()=>{
 const cases=[['low','low','low'],['low','medium','medium'],['low','high','medium'],['medium','low','medium'],['medium','medium','medium'],['medium','high','high'],['high','low','high'],['high','medium','high'],['high','high','restricted']];
 for(const [context,autonomy,key] of cases)assert.equal(evaluate({...defaults(),context,autonomy}).key,key);
});
test('security escalates every lower risk, never downgrades restricted',()=>{
 for(const context of ['low','medium','high'])for(const autonomy of ['low','medium','high']){
  const base={...defaults(),context,autonomy};
  for(const modifier of [{security:true},{sensitive:true,external:true}]){
   const result=evaluate({...base,...modifier});
   assert.ok(result.level>=2);assert.ok(result.level>=evaluate(base).level);
  }
 }
});
test('sensitive data alone adds privacy preparation without fixed legal classification',()=>{
 const s={...defaults(),context:'low',autonomy:'low',sensitive:true};
 assert.equal(evaluate(s).key,'low');assert.ok(checklist(s).some(i=>i.id==='privacy'));
});
test('missing, prototype and invalid options do not classify',()=>{
 for(const context of ['',null,'toString','__proto__','bogus'])assert.equal(evaluate({...defaults(),context,autonomy:'low'}),null);
 assert.deepEqual(sanitize({context:'toString',autonomy:'low',kind:'__proto__'}),{...defaults(),autonomy:'low'});
});
test('risk and traffic light stay independent; red overrides cadence',()=>{
 const s={...defaults(),context:'high',autonomy:'high',cadence:'annual'};
 for(const light of ['green','yellow','red'])assert.equal(evaluate({...s,light}).key,'restricted');
 assert.match(evaluate({...s,light:'red'}).cadence,/暫停/);
 assert.doesNotMatch(evaluate({...s,light:'red'}).cadence,/每年/);
 assert.equal(defaults().cadence,'unset');
});
test('checklists adapt to actual system and data conditions',()=>{
 const s={...defaults(),context:'medium',autonomy:'medium'};
 const genai=checklist(s).map(x=>x.id),samd=checklist({...s,kind:'samd'}).map(x=>x.id);
 assert.ok(genai.includes('injection'));assert.ok(!genai.includes('pccp'));
 assert.ok(samd.includes('pccp'));assert.ok(!samd.includes('injection'));
 const hybrid=checklist({...s,kind:'hybrid',outsourced:true,external:true}).map(x=>x.id);
 assert.ok(hybrid.includes('pccp')&&hybrid.includes('injection')&&hybrid.includes('vendor')&&hybrid.includes('transfer'));
});
test('nine public transparency topics are explicit opt-in preparation',()=>{
 const s={...defaults(),context:'medium',autonomy:'medium'};
 assert.equal(TRANSPARENCY.length,9);
 assert.equal(checklist({...s,transparency:true}).length-checklist(s).length,9);
 assert.match(markdownReport({...s,transparency:true}),/aicenter\.mohw\.gov\.tw/);
});
test('round-trip all shareable fields, valid checkmarks and stable ordering',()=>{
 const s=sanitize({...defaults(),context:'high',autonomy:'high',kind:'hybrid',light:'red',cadence:'monthly',sensitive:true,external:true,outsourced:true,security:true,transparency:true,checked:['purpose','t-updates','pccp']});
 assert.deepEqual(decodeState(encodeState(s)),{...s,checked:[...s.checked].sort()});
 assert.equal(encodeState(decodeState(encodeState(s))),encodeState(s));
});
test('unknown keys, payloads, duplicate and obsolete checks are discarded',()=>{
 const s=decodeState('?v=1&context=medium&autonomy=low&kind=ml&checks=purpose,purpose,injection,pccp,%3Cscript%3E&private_name=example');
 assert.deepEqual(s.checked,['purpose']);assert.ok(!encodeState(s).includes('private_name'));
 assert.ok(!markdownReport(s).includes('<script>'));assert.deepEqual(decodeState('?v=99&context=high'),defaults());
});
test('changing model type clears hidden marks; reset has no report',()=>{
 const s={...defaults(),context:'medium',autonomy:'low',kind:'genai',checked:['injection','purpose','t-output']};
 assert.deepEqual(sanitize({...s,kind:'samd'}).checked,['purpose']);
 assert.equal(markdownReport(defaults()),'');
});
test('export retains assessment, assertions and non-certification boundary',()=>{
 const s={...defaults(),context:'low',autonomy:'low',checked:['purpose']};const md=markdownReport(s);
 assert.match(md,/- \[x\] 用途與邊界/);assert.match(md,/- \[ \] 責任與審查/);
 assert.match(md,/不是法規分類、核准或合規證明/);assert.match(md,/監測週期由使用者選定/);
});
