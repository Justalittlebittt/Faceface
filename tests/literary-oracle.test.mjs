import test from "node:test";
import assert from "node:assert/strict";
import {buildOracle,literaryRouteCount} from "../src/oracle.ts";
import pilot from "../src/knowledge/narrative-pilot-v1.json" with {type:"json"};
import content from "../research/MAIYI_LITERARY_CONTENT_V2.json" with {type:"json"};
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};
import {oracleStyleFailures} from "../scripts/oracle-style-regression.mjs";
const input=f=>({status:"ok",message:"synthetic",descriptors:Object.entries({...fixtures.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic fixture"}))});
test("migration lock permits only the T01 pilot; exact card-field evidence survives",()=>{
 assert.equal(literaryRouteCount,1);
 const o=buildOracle(["MY25-EYE-01"],"en",false,11);
 assert.equal(o.literaryTrace.primaryTheme,"T01");
 assert.equal(o.literaryTrace.supportingTheme,null);
 assert.equal(pilot.status,"awaiting_user_style_approval");
 for(const c of Object.values(o.literaryTrace.chapters))for(const x of c){
  const item=content.cards.find(c=>c.id===x.theme)[x.field][x.index];
  assert.equal(x.kind,item.kind);
  assert.deepEqual(x.passageIds,[...new Set((item.evidence??item.inspiration).map(e=>e.passage_id))]);
 }
 for(const field of ["core","behavior","strength","weakness","conflict"])assert.ok(Object.values(o.literaryTrace.chapters).flat().some(x=>x.field===field));
});
test("shared narrative beats and evidence, image order independent, image frame only once",()=>{
 const a=buildOracle(["MY25-EYE-01"],"en"),b=buildOracle(["MY25-CHIN-WIDE-01"],"en");
 assert.deepEqual(a.literaryTrace.chapters,b.literaryTrace.chapters);
 assert.notEqual(a.chapters[0].text,b.chapters[0].text);
 assert.deepEqual(a.chapters.slice(1),b.chapters.slice(1));
 assert.deepEqual(buildOracle(["MY25-EYE-01","MY25-CHIN-WIDE-01"],"zh").chapters,buildOracle(["MY25-CHIN-WIDE-01","MY25-EYE-01"],"zh").chapters);
});
test("known rejected patterns are detected, not treated as passing samples",()=>{
 const C=(past,present,future)=>[{id:"past",text:past},{id:"present",text:present},{id:"future",text:future}];
 assert.ok(oracleStyleFailures(C("你是否曾经有过疑惑？","你很谨慎。","你应该勇敢行动。")).includes("questionnaire"));
 assert.ok(oracleStyleFailures(C("旧事未定。","你很谨慎。","你可以改变自己。")).includes("advice"));
 assert.ok(oracleStyleFailures(C("一盏牛形圆灯。","你的故事。","你的未来。")).includes("rejected_imagery"));
 assert.ok(oracleStyleFailures(C("你曾经站在选择的门外很久很久。","你曾经站在选择的门外很久很久。","未定。")).includes("repeated_sentence"));
 assert.ok(oracleStyleFailures(C("古卷题记：墨迹。","古卷题记：墨迹。","未定。")).includes("repeated_frame"));
});
test("real makeReading and export: all ten fixtures, both languages, no known style regression",()=>{
 const seen={en:new Set(),zh:new Set()};
 for(const f of fixtures.cases){
  const en=makeReading(input(f),"en"),zh=makeReading(input(f),"zh");
  assert.deepEqual(en.oracle.literaryTrace,zh.oracle.literaryTrace);
  for(const [lang,r] of [["en",en],["zh",zh]]){
   const out=shortLifeReadingAsText(r,lang);
   assert.deepEqual(oracleStyleFailures(r.oracle.chapters),[],f.id+" "+lang);
   assert.doesNotMatch(out,/MY1925-|MY25-|V[12]-[SL]\d|researchCommit|passageIds|PDF|T0[1-8]/);
   assert.match(out,lang==="en"?/fictional oracle/:/虚构神谕/);
   assert.equal(r.oracle.chapters.length,3);
   assert.ok(r.oracle.chapters.every(c=>lang==="en"?/\byou(?:r|rs|rself)?\b/i.test(c.text):c.text.includes("你")));
   assert.ok(!seen[lang].has(out),f.id+" "+lang);seen[lang].add(out);
   if(!r.oracle.literaryTrace)continue;
   for(const id of r.oracle.literaryTrace.motifIds){
    const m=pilot.motifs.find(m=>m.id===id);
    assert.ok(r.oracle.chapters[0].text.includes(m[lang]));
   }
   for(const c of r.oracle.chapters)assert.ok(c.text.endsWith(pilot.story.beats[c.id].text[lang]));
   assert.match(r.oracle.chapters[1].text,lang==="en"?/steady and deliberate.*hesitation.*choice may no longer be yours/:/沉稳、慎重.*迟疑.*抉择或许已不再属于你/);
   assert.match(r.oracle.chapters[2].text,lang==="en"?/Neither path is written/:/那两条路，都未曾写定/);
  }
 }
});
