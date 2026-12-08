import test from "node:test";
import assert from "node:assert/strict";
import { makeReading, shortLifeReadingAsText } from "../src/reading.ts";
const baseline = {"eyes.openness":.27,"eyes.spacing":.98,"mouth.width":.42,"mouth.corner":.5,"mouth.lip":.085,"face.aspect":1.4,"nose.length":.20,"nose.width":.31,"jaw.width":.71,"chin.height":.24};
const scenarios = [
 ["middle",{},[]],
 ["narrow eyes",{"eyes.openness":.18},["MY25-EYE-01"]],
 ["wide eyes",{"eyes.openness":.37},["MY25-EYE-OX-01"]],
 ["wide full mouth",{"mouth.width":.53,"mouth.lip":.15},["MY25-MOUTH-OX-01"]],
 ["long nose wide jaw",{"nose.length":.28,"jaw.width":.83},["MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"]],
 ["narrow mouth short nose",{"mouth.width":.32,"nose.length":.13},["MY25-MOUTH-SMALL-01"]],
 ["thin lips",{"mouth.lip":.03},["MY25-LIP-THIN-01"]],
 ["thick lips",{"mouth.lip":.15},["MY25-LIP-THICK-01"]],
 ["downward mouth",{"mouth.corner":.40},[]]
];
for(const [name,patch,expected] of scenarios) test("quick report: "+name,()=>{
 const descriptors=Object.entries({...baseline,...patch}).map(([id,ratio])=>({id,ratio,region:id.split(".")[0],measurement:id,text:id+" "+ratio,caveat:"synthetic",certainty:"clear"}));
 for(const language of ["en","zh"]){
 const reading=makeReading({status:"ok",message:"synthetic",descriptors},language);
 assert.ok(reading);
 assert.deepEqual(reading.featuredLinks.map(x=>x.cardId).sort(),[...expected].sort());
 assert.ok(reading.patternSummary.length>0);
 assert.ok(shortLifeReadingAsText(reading,language).includes(reading.patternSummary));
 assert.equal(reading.lifeNarratives.length,expected.length);
 }
});

test("chapter-first export keeps past, symbolic self, future and observations in order",()=>{
 const descriptors=Object.entries({...baseline,"nose.length":.28,"jaw.width":.83}).map(([id,ratio])=>({id,ratio,region:id.split(".")[0],measurement:id,text:id+" "+ratio,caveat:"synthetic",certainty:"clear"}));
 for(const language of ["en","zh"]){
  const reading=makeReading({status:"ok",message:"synthetic",descriptors},language);
  const output=shortLifeReadingAsText(reading,language);
  const headings=language==="en"?["LOOKING BACK (POSSIBILITY)","TEMPERAMENT THEME","LOOKING AHEAD (POSSIBILITY)","YOUR VISIBLE FEATURES","OBSERVED BASIS:"]:["回看过往（推测）","性情主题","未来走势（推测）","你的面部形态","对应的形态依据："];
  const positions=headings.map(x=>output.indexOf(x));
  assert.ok(positions.every((x,i)=>x>=0&&(i===0||x>positions[i-1])));
  for(const item of reading.lifeNarratives){
   for(const field of ["retrospective","temperament","outlook"]) assert.equal(output.split(item[field]).length-1,1);
  }
 }
});

test("public narrative includes third independent region, with exact matched source and no unsupported fourth",()=>{
 const descriptors=Object.entries({...baseline,"face.aspect":1.19,"nose.length":.28,"jaw.width":.83,"eyes.openness":.17}).map(([id,ratio])=>({id,ratio,region:id.split(".")[0],measurement:id,text:id+" "+ratio,caveat:"synthetic",certainty:"clear"}));
 for(const language of ["en","zh"]){
  const reading=makeReading({status:"ok",message:"synthetic",descriptors},language);
  assert.equal(reading.featuredLinks.length,2);
  assert.deepEqual(reading.lifeNarratives.map(x=>x.sourceCardId),["MY25-FACE-ROUND-01","MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"]);
  const output=shortLifeReadingAsText(reading,language);
  for(const item of reading.lifeNarratives){
   const source=reading.sourceLinks.find(x=>x.cardId===item.sourceCardId);
   assert.equal(source.status,"related-observation");
   assert.ok(output.includes(source.observation));
   assert.ok(output.includes(item.title));
  }
 }
});

test("new descriptive references respect borderline and unusable lip observations",()=>{
 for(const [id,metric,ratio] of [["MY25-MOUTH-SMALL-01","mouth.width",.32],["MY25-LIP-THIN-01","mouth.lip",.03],["MY25-LIP-THICK-01","mouth.lip",.15]]){
 for(const lang of ["en","zh"])for(const [certainty,usable,expected] of [["clear",true,"related-observation"],["borderline",true,"insufficient"],["unavailable",false,"insufficient"],["clear",false,"insufficient"]]){
 const descriptors=[{id:metric,ratio,region:"mouth",measurement:metric,text:"synthetic",caveat:"synthetic",certainty,usable}];
 const reading=makeReading({status:"ok",message:"synthetic",descriptors},lang);
 assert.equal(reading.sourceLinks.find(x=>x.cardId===id).status,expected);
 }
 }
});

import groups from "../src/knowledge/public-observation-groups-v1.json" with {type:"json"};
import vocabulary from "../src/knowledge/visual-language-v1.json" with {type:"json"};
test("public observation groups cover all implemented metrics exactly once",()=>{
 const ids=groups.groups.flatMap(g=>g.metrics);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(ids.sort(),vocabulary.entries.filter(e=>e.status==="implemented").map(e=>e.id).sort());
 for(const language of ["en","zh"]){
  const descriptors=Object.entries(baseline).map(([id,ratio])=>({id,ratio,region:id,measurement:id,text:id,caveat:"synthetic",certainty:"clear"}));
  const reading=makeReading({status:"ok",message:"synthetic",descriptors},language);
  assert.equal(reading.visibleGroups.length,5);
  assert.equal(reading.visibleGroups.flatMap(g=>g.observations).length,10);
  assert.equal(reading.lifeNarratives.length,0);
  const output=shortLifeReadingAsText(reading,language);
  assert.ok(output.includes(language==="en"?"PHOTO DETAILS":"照片局部观察"));
  const uncertain=makeReading({status:"ok",message:"synthetic",descriptors:descriptors.map(d=>({...d,certainty:d.id==="eyes.spacing"?"borderline":d.id==="mouth.lip"?"unavailable":"clear",usable:d.id!=="nose.width"}))},language);
  const actual=uncertain.visibleGroups.flatMap(g=>g.observations.map(o=>o.id));
  assert.equal(actual.length,7);
  for(const id of ["eyes.spacing","mouth.lip","nose.width"]) assert.ok(!actual.includes(id));
 }
});
