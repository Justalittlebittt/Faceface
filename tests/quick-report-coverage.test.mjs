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
 assert.ok(!shortLifeReadingAsText(reading,language).includes(reading.patternSummary));
 assert.equal(reading.lifeNarratives.length,expected.length);
 }
});

test("public export uses a coherent cultural reading with a single optional reflection",()=>{
 const descriptors=Object.entries({...baseline,"nose.length":.28,"jaw.width":.83}).map(([id,ratio])=>({id,ratio,region:id,measurement:id,text:id+" "+ratio,caveat:"synthetic",certainty:"clear"}));
 for(const language of ["en","zh"]){
  const reading=makeReading({status:"ok",message:"synthetic",descriptors},language);
  const output=shortLifeReadingAsText(reading,language);
  const story=reading.publicStory;
  assert.deepEqual(story.cardIds,["MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"]);
  for(const chapter of reading.oracle.chapters)assert.equal(output.split(chapter.text).length-1,1);
  assert.deepEqual(reading.oracle.cardIds,story.cardIds);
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
   assert.ok(!output.includes(source.observation));
   assert.ok(reading.publicStory.cardIds.includes(item.sourceCardId));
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
  assert.ok(!output.includes(language==="en"?"PHOTO DETAILS":"照片局部观察"));
  const uncertain=makeReading({status:"ok",message:"synthetic",descriptors:descriptors.map(d=>({...d,certainty:d.id==="eyes.spacing"?"borderline":d.id==="mouth.lip"?"unavailable":"clear",usable:d.id!=="nose.width"}))},language);
  const actual=uncertain.visibleGroups.flatMap(g=>g.observations.map(o=>o.id));
  assert.equal(actual.length,7);
  for(const id of ["eyes.spacing","mouth.lip","nose.width"]) assert.ok(!actual.includes(id));
 }
});

import acceptance from "../product/report-acceptance-fixtures.json" with {type:"json"};
test("public story consumes every required cultural source in the fixed acceptance fixtures",()=>{
 for(const fixture of acceptance.cases){
  const values={...acceptance.baseline,...fixture.patch};
  const descriptors=Object.entries(values).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id,measurement:id,caveat:"synthetic"}));
  for(const language of ["en","zh"]){
   const reading=makeReading({status:"ok",message:"synthetic",descriptors},language);
   const story=reading.publicStory;
   for(const id of fixture.requiredCardIds)assert.ok(story.cardIds.includes(id),fixture.id+" / "+id);
   for(const id of fixture.frameworkIds)assert.ok(story.frameworkIds.includes(id),fixture.id+" / "+id);
   assert.ok(story.cardIds.every(id=>reading.sourceLinks.some(l=>l.cardId===id&&l.status==="related-observation")));
   if(fixture.excludedMetrics.length)assert.ok(story.uncertainty);
  }
 }
});

test("MVP reflection bridges relate the selected symbols and uncertainty uses localized anatomical labels",()=>{
 const fixture=acceptance.cases.find(c=>c.id==="uncertain");
 const descriptors=Object.entries({...acceptance.baseline,...fixture.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"synthetic"}));
 const zh=makeReading({status:"ok",message:"synthetic",descriptors},"zh");
 assert.match(zh.publicStory.uncertainty,/眼部/);
 assert.doesNotMatch(zh.publicStory.uncertainty,/eyes|nose|mouth/);
 const en=makeReading({status:"ok",message:"synthetic",descriptors},"en");
 assert.match(en.publicStory.uncertainty,/Eyes/);
 const three=acceptance.cases.find(c=>c.id==="three-regions");
 const d=Object.entries({...acceptance.baseline,...three.patch}).map(([id,[ratio,text]])=>({id,ratio,text,region:id,measurement:id,caveat:"synthetic",certainty:"clear"}));
 const story=makeReading({status:"ok",message:"synthetic",descriptors:d},"en").publicStory;
 assert.match(story.next,/long-term goal.*daily routine/);
});

test("oracle is clearly fictional, bilingual and excludes technical report content",()=>{
 for(const f of acceptance.cases){
 const descriptors=Object.entries({...acceptance.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id,measurement:id,caveat:"synthetic"}));
 for(const lang of ["en","zh"]){const r=makeReading({status:"ok",message:"synthetic",descriptors},lang);const out=shortLifeReadingAsText(r,lang);assert.deepEqual(r.oracle.chapters.map(c=>c.id),["past","present","future"]);assert.deepEqual(r.oracle.cardIds,r.publicStory.cardIds);assert.match(out,lang==="en"?/fictional oracle/:/虚构神谕/);assert.doesNotMatch(out,/OBSERVED BASIS|PHOTO DETAILS|实验分类|形态依据|照片局部观察|PDF/);}
 }
});

 test("clear unmatched and uncertain unmatched pictures have distinct non-inferred oracles",()=>{
 const inputs=acceptance.cases.filter(f=>["neutral","uncertain"].includes(f.id));
 for(const lang of ["en","zh"]){
 const readings=inputs.map(f=>makeReading({status:"ok",message:"synthetic",descriptors:Object.entries({...acceptance.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id,measurement:id,caveat:"synthetic"}))},lang));
 assert.equal(readings.length,2);
 assert.ok(readings.every(r=>r.oracle.cardIds.length===0));
 assert.notEqual(readings[0].oracle.title,readings[1].oracle.title);
 assert.notEqual(shortLifeReadingAsText(readings[0],lang),shortLifeReadingAsText(readings[1],lang));
 }
 });

import {buildOracle} from "../src/oracle.ts";
test("single-story pilot hides internal names and develops the same tension",()=>{
 const ids=["MY25-CHIN-WIDE-01","MY25-MOUTH-OX-01"];
 for(const lang of ["en","zh"]){
  const r=buildOracle(ids,lang);
  assert.deepEqual(r.cardIds,ids);
  assert.equal(r.title,lang==="en"?"The Fool's Oracle":"愚者的神谕");
  assert.match(r.chapters[1].text,lang==="en"?/whose side you are on.*steady and deliberate.*accusation is untrue.*not joining in.*lays the key/:/站在哪一边.*沉稳、慎重.*指责失实.*不附和.*钥匙放在你面前/);
  assert.match(r.chapters[2].text,lang==="en"?/take the seat beside you again.*seat may remain empty/:/重新坐到你身旁.*座位从此空着/);
  assert.doesNotMatch(r.chapters.map(c=>c.text).join(" "),/MY25-|pdfPage|sourceContext|derivation|守土者|守炉人/);
 }
});
test("explicit three-region combinations produce the same coherent story regardless of source ordering",()=>{
 const ids=["MY25-FACE-ROUND-01","MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"];
 for(const lang of ["en","zh"]){
 const a=buildOracle(ids,lang),b=buildOracle([...ids].reverse(),lang);
 assert.deepEqual(a.chapters,b.chapters);
 assert.deepEqual(a.literaryTrace.motifIds,b.literaryTrace.motifIds);
 assert.doesNotMatch(a.chapters.map(c=>c.text).join(" "),/古卷题记|From the old scroll/);
 assert.match(a.chapters[2].text,lang==="en"?/take the seat beside you again.*seat may remain empty/:/重新坐到你身旁.*座位从此空着/);
 }
});

import oracleContent from "../src/knowledge/oracle-archetypes-v1.json" with {type:"json"};
import {oracleCombinations} from "../src/oracle-combinations.ts";
test("all public oracle profiles and authored combinations address the reader rather than describe a third-person character",()=>{
 for(const entry of [...oracleContent.profiles,...oracleCombinations])for(const chapter of ["past","present","future"]){
 assert.match(entry.zh[chapter],/你/);assert.doesNotMatch(entry.zh[chapter],/此人|这个人物|故事中的人|他曾|他愿|他的心性/);
 assert.match(entry.en[chapter],/\byou(?:rs|rself|r)?\b/i);assert.doesNotMatch(entry.en[chapter],/this (?:fictional )?character|the character (?:in this|learned)|their disposition/i);
 }
 for(const lang of ["en","zh"]){const r=buildOracle(["MY25-MOUTH-OX-01","MY25-CHIN-WIDE-01","MY25-EYE-01"],lang);assert.equal(r.chapters.length,3);assert.ok(r.chapters.every(c=>lang==="en"?/\byou(?:rs|rself|r)?\b/i.test(c.text):c.text.includes("你")));assert.doesNotMatch(r.chapters.map(c=>c.text).join(" "),/MY25-|sourceContext|derivation|此人|故事中的人/);}
});
