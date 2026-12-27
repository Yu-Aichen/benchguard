/* Headless tests for BenchGuard's anomaly-detection logic.
   Run: node test-logic.js   (extracts the <script> from index.html, no deps) */
const fs=require('fs'), path=require('path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const src=html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp=path.join(require('os').tmpdir(),'benchguard-logic-extracted.js');
fs.writeFileSync(tmp,src);
const B=require(tmp);
let pass=0,fail=0;
function check(name,cond,detail){ if(cond){pass++;console.log('PASS',name,detail||'')} else {fail++;console.log('FAIL',name,detail||'')} }
function approx(a,b,eps=1e-9){return Math.abs(a-b)<=eps}
// hand-checkable
check('mean [40,50]=45', approx(B.mean([40,50]),45));
check('std [40,50]=5', approx(B.std([40,50]),5));
check('ewma [0,10] a=.35 -> [0,3.5]', JSON.stringify(B.ewmaSeries([0,10],0.35))==='[0,3.5]', B.ewmaSeries([0,10],0.35));
check('contribution z=0.5,w=50 -> 0', B.channelContribution(0.5,50)===0);
check('contribution z=-0.5,w=50 -> 0', B.channelContribution(-0.5,50)===0);
// 50*(1-e^-1)=31.606027...
check('contribution z=3.5,w=50 -> 31.606', approx(B.channelContribution(3.5,50),31.60602794142799,1e-9), B.channelContribution(3.5,50));
check('contribution saturates < weight', B.channelContribution(100,35)<35 && B.channelContribution(100,35)>34.9, B.channelContribution(100,35));
// baseline floors
const flat=Array.from({length:20},(_,i)=>({t:i,temp:45,vib:0.8,current:2}));
const base=B.computeBaseline(flat,20);
check('baseline flat temp mean45 std floored 2.5', base.temp.mean===45&&base.temp.std===2.5&&base.temp.stdRaw===0, JSON.stringify(base.temp));
check('baseline vib std floored 0.25', base.vib.std===0.25);
const allChecked=B.CHECKLIST_TEMPLATE.map(i=>({...i,checked:true}));
// guardrail: critical unchecked, calm sensors
const critOff=allChecked.map(i=>i.id==='secured'?{...i,checked:false}:i);
let r=B.evaluateAt(flat,19,critOff);
check('critical unchecked + calm -> Stop via guardrail, score 0', r.verdict==='Stop'&&r.source==='guardrail'&&r.score===0, JSON.stringify({v:r.verdict,s:r.score,src:r.source}));
// non-critical unchecked -> Warning
const nonCritOff=allChecked.map(i=>i.id==='logbook'?{...i,checked:false}:i);
r=B.evaluateAt(flat,19,nonCritOff);
check('non-critical unchecked -> Warning via checklist', r.verdict==='Warning'&&r.source==='checklist', r.verdict+'/'+r.source);
// temp guardrail exactly 85
const hot=flat.concat([{t:20,temp:85,vib:0.8,current:2}]);
r=B.evaluateAt(hot,20,allChecked);
check('temp=85 -> Stop via guardrail', r.verdict==='Stop'&&r.source==='guardrail'&&r.guardrails.length===1, JSON.stringify({v:r.verdict,score:r.score,g:r.guardrails}));
const warm=flat.concat([{t:20,temp:84.9,vib:0.8,current:2}]);
r=B.evaluateAt(warm,20,allChecked);
check('temp=84.9 -> no temp guardrail', r.guardrails.length===0, r.verdict+' score '+r.score);
// model-source Stop: multi-channel corroboration can exceed 70 with no guardrail
const extreme=flat.concat([{t:20,temp:84,vib:4,current:4}]);
r=B.evaluateAt(extreme,20,allChecked);
check('multi-channel extreme -> Stop via model (>70, no guardrail)', r.verdict==='Stop'&&r.source==='model'&&r.score>70&&r.guardrails.length===0, JSON.stringify({v:r.verdict,score:r.score,src:r.source}));
// single-channel ceilings: vibration/current alone can never reach Warning (>=40)
check('vibration/current alone cannot reach Warning', B.channelContribution(1e6,35)<40&&B.channelContribution(1e6,15)<40&&B.channelContribution(1e6,50)>=40&&B.channelContribution(1e6,50)<70);
// determinism
check('seeded generation deterministic', JSON.stringify(B.generateScenario('overheating').points)===JSON.stringify(B.generateScenario('overheating').points));
// scenarios
for(const name of ['normal','overheating','vibration']){
  const ev=B.evaluateScenario(name);
  const scores=ev.map(e=>e.score);
  console.log(name.toUpperCase(), 'score min/max/final', Math.min(...scores), Math.max(...scores), scores[59],
    'verdicts t0/t25/t59', ev[0].verdict, ev[25].verdict, ev[59].verdict,
    'final source', ev[59].source, 'final temp', B.generateScenario(name).points[59].temp.toFixed(1));
}
const n=B.evaluateScenario('normal');
check('Normal: Ready at every t, max score <40', n.every(e=>e.verdict==='Ready')&&Math.max(...n.map(e=>e.score))<40, 'max '+Math.max(...n.map(e=>e.score)));
const o=B.evaluateScenario('overheating');
const firstWarn=o.findIndex(e=>e.verdict==='Warning');
const firstStop=o.findIndex(e=>e.verdict==='Stop');
check('Overheating: Warning before Stop', firstWarn>=0&&firstStop>firstWarn, `firstWarning t=${firstWarn} score=${o[firstWarn].score}; firstStop t=${firstStop} score=${o[firstStop].score} src=${o[firstStop].source}`);
check('Overheating: Stop is guardrail (temp>=85), warning had no guardrail', o[firstStop].source==='guardrail'&&o[firstWarn].guardrails.length===0);
check('Overheating: final Stop/guardrail', o[59].verdict==='Stop'&&o[59].source==='guardrail', 'final score '+o[59].score);
const v=B.evaluateScenario('vibration');
check('Vibration: Stop from t=0 (critical unchecked)', v[0].verdict==='Stop'&&v[0].source==='guardrail');
check('Vibration: final score moderate (<40) yet Stop', v[59].score<40&&v[59].score>20&&v[59].verdict==='Stop', 'final score '+v[59].score);
check('Vibration: max score <40 whole run', Math.max(...v.map(e=>e.score))<40,'max '+Math.max(...v.map(e=>e.score)));
// ordering
check('Verdict ordering: normal max < vibration final < overheating warning-band peak', Math.max(...n.map(e=>e.score))<v[59].score&&v[59].score<Math.max(...o.map(e=>e.score)));
// ---- offline fault-parameter pack (benchguard.fault-pack/1) ----
const pack=B.FAULT_PACK;
const pv=B.validateFaultPack(pack);
check('fault pack: schema valid, 12/12 entries pass validation', pv.ok&&pv.validEntries.length===12, pv.errors.join('; '));
check('fault pack: source is Adaption export with dataset id',
  pack.source.kind==='adaption-invent'&&pack.source.adaption_dataset_id==='industrial_fault_diagnosis', pack.source.kind);
const packFile=JSON.parse(fs.readFileSync(path.join(__dirname,'fault-pack.json'),'utf8'));
check('fault pack: fault-pack.json mirrors embedded pack exactly',
  JSON.stringify(packFile)===JSON.stringify(pack));
function mutated(fn){ const c=JSON.parse(JSON.stringify(pack)); fn(c); return B.validateFaultPack(c); }
check('fault pack validator rejects onset inside baseline window',
  !mutated(c=>{c.entries[0].onset_s=10}).ok);
check('fault pack validator rejects unknown fault_type and out-of-range peaks',
  !mutated(c=>{c.entries[0].fault_type='explosion'}).ok &&
  !mutated(c=>{c.entries[0].vibration_peak_mm_s=99}).ok &&
  !mutated(c=>{c.entries[0].temp_ramp_c_per_s=-1}).ok);
check('fault pack validator rejects duplicate ids and bad critical_unchecked_id',
  !mutated(c=>{c.entries[1].id=c.entries[0].id}).ok &&
  !mutated(c=>{c.entries[0].critical_unchecked_id='logbook'}).ok);
check('fault pack validator refuses adaption-invent claim without dataset id',
  !mutated(c=>{c.source={kind:'adaption-invent',adaption_dataset_id:null}}).ok &&
  mutated(c=>{c.source={kind:'adaption-invent',adaption_dataset_id:'ds_test'}}).ok);
let allFinite=true, allDeterministic=true, reachWarnOrStop=0;
for(const e of pack.entries){
  const s=B.generateFaultScenario(e);
  if(s.points.length!==60||!s.points.every(p=>[p.temp,p.vib,p.current].every(Number.isFinite))) allFinite=false;
  if(JSON.stringify(s.points)!==JSON.stringify(B.generateFaultScenario(e).points)) allDeterministic=false;
  const ev=s.points.map((_,i)=>B.evaluateAt(s.points,i,s.checklist));
  if(ev.some(x=>x.verdict==='Warning'||x.verdict==='Stop')) reachWarnOrStop++;
  console.log('PACK',e.id,e.fault_type,'max score',Math.max(...ev.map(x=>x.score)),
    'final',ev[59].score,ev[59].verdict+'/'+ev[59].source);
}
check('fault pack: every entry generates 60 finite points', allFinite);
check('fault pack: generation deterministic per entry', allDeterministic);
check('fault pack: 11/12 Adaption entries reach Warning or Stop',
  reachWarnOrStop===11, reachWarnOrStop+'/12');
const fp04entry=JSON.parse(JSON.stringify(pack.entries[0])); fp04entry.critical_unchecked_id='secured';
const fp04=B.generateFaultScenario(fp04entry);
check('fault pack critical unchecked -> Stop via guardrail from t=0',
  B.evaluateAt(fp04.points,0,fp04.checklist).verdict==='Stop'&&B.evaluateAt(fp04.points,0,fp04.checklist).source==='guardrail');
const fp11=B.generateFaultScenario(pack.entries[0]);
const fp11final=B.evaluateAt(fp11.points,59,fp11.checklist);
check('fault pack Adaption combined fault -> Stop (score >70)',
  fp11final.verdict==='Stop'&&fp11final.score>70,
  'final score '+fp11final.score+' temp '+fp11.points[59].temp.toFixed(1));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
