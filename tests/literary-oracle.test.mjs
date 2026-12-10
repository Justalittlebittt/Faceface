import test from "node:test";
import assert from "node:assert/strict";
import {buildOracle,literaryRouteCount} from "../src/oracle.ts";
import data from "../src/knowledge/literary-oracle-v1.json" with {type:"json"};
import content from "../research/MAIYI_LITERARY_CONTENT_V1.json" with {type:"json"};
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};

test("all six work themes are covered, and each route traces both themes to existing content",()=>{
 assert.equal(literaryRouteCount,3);
 assert.deepEqual([...new Set(data.routes.flatMap(r=>[r.primary,r.support]))].sort(),["T01","T02","T03","T04","T05","T06"]);
 for(const route of data.routes)for(const chapter of ["past","present","future"]){
  const trace=route.trace[chapter];
  assert.deepEqual([...new Set(trace.map(t=>t.theme))].sort(),[route.primary,route.support].sort());
  for(const t of trace){
   const item=content.cards.find(c=>c.id===t.theme)[t.field][t.index];
   assert.equal(t.kind,item.kind);
   assert.deepEqual(t.recordIds,[...new Set((item.evidence??item.inspiration).map(e=>e.id))]);
  }
 }
});
test("theme choice does not depend on face-derived card IDs; only scene changes",()=>{
 for(let route=0;route<literaryRouteCount;route++)for(const lang of ["en","zh"]){
  const a=buildOracle(["MY25-EYE-01"],lang,false,route),b=buildOracle(["MY25-CHIN-WIDE-01"],lang,false,route);
  assert.equal(a.literaryTrace.routeId,b.literaryTrace.routeId);
  assert.equal(a.literaryTrace.primaryTheme,b.literaryTrace.primaryTheme);
  assert.equal(a.literaryTrace.supportingTheme,b.literaryTrace.supportingTheme);
  assert.equal(a.chapters[0].text,b.chapters[0].text);
  assert.equal(a.chapters[2].text,b.chapters[2].text);
  assert.notEqual(a.chapters[1].text,b.chapters[1].text);
 }
});
test("all routes are available through the real makeReading and concise export; bilingual evidence stays identical",()=>{
 for(let route=0;route<literaryRouteCount;route++){
  const results=[];
  for(const f of fixtures.cases){
   const descriptors=Object.entries({...fixtures.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic fixture"}));
   const en=makeReading({status:"ok",message:"synthetic",descriptors},"en",route),zh=makeReading({status:"ok",message:"synthetic",descriptors},"zh",route);
   assert.deepEqual(en.oracle.literaryTrace,zh.oracle.literaryTrace);
   for(const [lang,r] of [["en",en],["zh",zh]]){
    const out=shortLifeReadingAsText(r,lang);
    assert.doesNotMatch(out,/MY1925-|MY25-|\{scene\}|researchCommit|PDF|T0[1-7]/);
    assert.match(out,lang==="en"?/fictional oracle/:/虚构神谕/);
    assert.equal(r.oracle.chapters.length,3);
    assert.ok(r.oracle.chapters.every(c=>lang==="en"?/\byou(?:rs|rself|r)?\b/i.test(c.text):c.text.includes("你")));
   }
   results.push([shortLifeReadingAsText(en,"en"),shortLifeReadingAsText(zh,"zh")]);
  }
  assert.equal(new Set(results.map(x=>x[0])).size,fixtures.cases.length);
  assert.equal(new Set(results.map(x=>x[1])).size,fixtures.cases.length);
 }
});
