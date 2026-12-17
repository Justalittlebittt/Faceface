import test from "node:test";
import assert from "node:assert/strict";
import {buildOracle,literaryRouteCount} from "../src/oracle.ts";
import pilot from "../src/knowledge/narrative-pilot-v1.json" with {type:"json"};
import resolute from "../src/knowledge/narrative-t04-pilot-v1.json" with {type:"json"};
import batch from "../src/knowledge/narrative-batch-v1.json" with {type:"json"};
import batchReference from "../product/oracle-batch-reference-v1.json" with {type:"json"};
import reference from "../product/oracle-style-reference-v1.json" with {type:"json"};
import content from "../research/MAIYI_LITERARY_CONTENT_V2.json" with {type:"json"};
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};
import {oracleStyleFailures} from "../scripts/oracle-style-regression.mjs";
const input=f=>({status:"ok",message:"synthetic",descriptors:Object.entries({...fixtures.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic fixture"}))});
const stories=[pilot.story,resolute.story,...batch.stories];
test("all seven themes enabled; provisional T01 reference remains exactly unchanged",()=>{
 assert.equal(literaryRouteCount,7);
 assert.deepEqual(stories.map(s=>s.primaryTheme).sort(),content.cards.map(c=>c.id).sort());
 const f=fixtures.cases.find(f=>f.id==="narrow-eye-wide-mouth");
 assert.equal(reference.owner_style_approved,false);
 for(const x of reference.reference_actual)assert.equal(shortLifeReadingAsText(makeReading(input(f),x.lang,0),x.lang),x.actual);
 for(const x of batchReference.t04)assert.equal(shortLifeReadingAsText(makeReading(input(f),x.lang,1),x.lang),x.actual);
 assert.equal(buildOracle(["MY25-EYE-01"],"en",false,11).literaryTrace.primaryTheme,"T01");
 for(let i=0;i<stories.length;i++){
  const o=buildOracle(["MY25-EYE-01"],"en",false,i);
  assert.equal(o.literaryTrace.primaryTheme,stories[i].primaryTheme);
  assert.equal(o.literaryTrace.supportingTheme,null);
  for(const c of Object.values(o.literaryTrace.chapters))for(const x of c){
   assert.equal(x.theme,stories[i].primaryTheme);
   const item=content.cards.find(c=>c.id===x.theme)[x.field][x.index];
   assert.equal(x.kind,item.kind);
   assert.deepEqual(x.passageIds,[...new Set((item.evidence??item.inspiration).map(e=>e.passage_id))]);
  }
  for(const field of ["core","behavior","strength","weakness","conflict"])assert.ok(Object.values(o.literaryTrace.chapters).flat().some(x=>x.field===field));
 }
});
test("route independent of image; no public epigraph; different fictional narratives",()=>{
 for(let i=0;i<stories.length;i++){
  const a=buildOracle(["MY25-EYE-01"],"en",false,i),b=buildOracle(["MY25-CHIN-WIDE-01"],"en",false,i);
  assert.deepEqual(a.literaryTrace.chapters,b.literaryTrace.chapters);
  assert.deepEqual(a.chapters,b.chapters);
  assert.notDeepEqual(a.literaryTrace.motifIds,b.literaryTrace.motifIds);
  assert.deepEqual(buildOracle(["MY25-EYE-01","MY25-CHIN-WIDE-01"],"zh",false,i).chapters,buildOracle(["MY25-CHIN-WIDE-01","MY25-EYE-01"],"zh",false,i).chapters);
 }
 for(const lang of ["en","zh"]){
  const reports=stories.map((_,i)=>buildOracle(["MY25-EYE-01"],lang,false,i));
  for(let j=0;j<3;j++)assert.equal(new Set(reports.map(o=>o.chapters[j].text)).size,stories.length);
  for(const o of reports.slice(1))assert.doesNotMatch(o.chapters.map(c=>c.text).join(" "),/账册|钥匙|空座|ledger|the key|seat may remain empty/i);
 }
});
test("known rejected patterns are detected, not treated as passing samples",()=>{
 const C=(past,present,future)=>[{id:"past",text:past},{id:"present",text:present},{id:"future",text:future}];
 assert.ok(oracleStyleFailures(C("你是否曾经有过疑惑？","你很谨慎。","你应该勇敢行动。")).includes("questionnaire"));
 assert.ok(oracleStyleFailures(C("旧事未定。","你很谨慎。","你可以改变自己。")).includes("advice"));
 assert.ok(oracleStyleFailures(C("一盏牛形圆灯。","你的故事。","你的未来。")).includes("rejected_imagery"));
 assert.ok(oracleStyleFailures(C("你曾经站在选择的门外很久很久。","你曾经站在选择的门外很久很久。","未定。")).includes("repeated_sentence"));
 assert.ok(oracleStyleFailures(C("古卷题记：墨迹。","古卷题记：墨迹。","未定。")).includes("repeated_frame"));
 assert.ok(oracleStyleFailures(C("古卷题记：细长的笔势。","你的故事。","你的未来。")).includes("forced_epigraph"));
});
test("real makeReading/export: all seven authorized routes, all ten fixtures, both languages",()=>{
 for(let route=0;route<stories.length;route++){
  const matched={en:new Set(),zh:new Set()},fallback={en:new Set(),zh:new Set()};
  for(const f of fixtures.cases){
   const en=makeReading(input(f),"en",route),zh=makeReading(input(f),"zh",route);
   assert.deepEqual(en.oracle.literaryTrace,zh.oracle.literaryTrace);
   for(const [lang,r] of [["en",en],["zh",zh]]){
    const out=shortLifeReadingAsText(r,lang);
    assert.deepEqual(oracleStyleFailures(r.oracle.chapters),[],f.id+" "+lang);
    assert.doesNotMatch(out,/MY1925-|MY25-|V[12]-[SL]\d|researchCommit|passageIds|PDF|T0[1-8]|古卷题记|From the old scroll/);
    assert.match(out,lang==="en"?/fictional oracle/:/虚构神谕/);
    assert.equal(r.oracle.chapters.length,3);
    assert.ok(r.oracle.chapters.every(c=>lang==="en"?/\byou(?:r|rs|rself)?\b/i.test(c.text):c.text.includes("你")));
    if(!r.oracle.literaryTrace){fallback[lang].add(out);continue;}
    matched[lang].add(out);
    for(const id of r.oracle.literaryTrace.motifIds)assert.ok(pilot.motifs.some(m=>m.id===id));
    for(const c of r.oracle.chapters)assert.equal(c.text,stories[route].beats[c.id].text[lang]);
    if(route===0){
     assert.match(r.oracle.chapters[0].text,lang==="en"?/keeper stayed.*grew colder/:/那人得以留下.*冷了几分/);
     assert.match(r.oracle.chapters[1].text,lang==="en"?/whose side you are on.*not joining in.*lays the key/:/站在哪一边.*不附和.*钥匙放在你面前/);
     assert.match(r.oracle.chapters[2].text,lang==="en"?/The truth may find its place\. The key may not\.$/:/真相有归处，那把钥匙却未必有。$/);
    }else if(route===1){
     assert.match(r.oracle.chapters[0].text,lang==="en"?/answer for any delay.*went out on time/:/由你担责.*如期送出/);
     assert.match(r.oracle.chapters[1].text,lang==="en"?/decisive and resolute, but also stubborn.*cost you the deadline.*once looked to you.*faith in your judgment.*shipment is returned/:/果断、坚毅，却也固执.*交期.*当初众人望向你.*不再相信你的决断.*整批书被退/);
     assert.match(r.oracle.chapters[2].text,lang==="en"?/stop the press yourself.*red pencil.*bear not a single red circle\.$/:/亲手停下印机.*红笔.*再没有一个红圈。$/);
    }
   }
  }
  // Trial scope only; original full-site report:review uniqueness is unchanged.
  for(const lang of ["en","zh"]){assert.equal(matched[lang].size,1);assert.equal(fallback[lang].size,2);}
 }
});
