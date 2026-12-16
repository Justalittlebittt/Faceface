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
test("shared story and evidence, image order independent, no public epigraph",()=>{
 const a=buildOracle(["MY25-EYE-01"],"en"),b=buildOracle(["MY25-CHIN-WIDE-01"],"en");
 assert.deepEqual(a.literaryTrace.chapters,b.literaryTrace.chapters);
 assert.deepEqual(a.chapters,b.chapters);
 assert.notDeepEqual(a.literaryTrace.motifIds,b.literaryTrace.motifIds);
 assert.deepEqual(buildOracle(["MY25-EYE-01","MY25-CHIN-WIDE-01"],"zh").chapters,buildOracle(["MY25-CHIN-WIDE-01","MY25-EYE-01"],"zh").chapters);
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
test("real makeReading and export: all ten fixtures, both languages, no known style regression",()=>{
 const matched={en:new Set(),zh:new Set()}, fallback={en:new Set(),zh:new Set()};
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
   if(!r.oracle.literaryTrace){fallback[lang].add(out);continue;}
   matched[lang].add(out);
   for(const id of r.oracle.literaryTrace.motifIds)assert.ok(pilot.motifs.some(m=>m.id===id));
   for(const c of r.oracle.chapters)assert.equal(c.text,pilot.story.beats[c.id].text[lang]);
   assert.match(r.oracle.chapters[0].text,lang==="en"?/keeper stayed.*grew colder/:/那人得以留下.*冷了几分/);
   assert.match(r.oracle.chapters[1].text,lang==="en"?/whose side you are on.*steady and deliberate.*accusation is untrue.*not joining in.*lays the key/:/站在哪一边.*沉稳、慎重.*指责失实.*不附和.*钥匙放在你面前/);
   assert.doesNotMatch(r.oracle.chapters[1].text,/冷淡|coldness|独自承受了它|bore it alone/i);
   assert.match(r.oracle.chapters[2].text,lang==="en"?/The truth may find its place\. The key may not\.$/:/真相有归处，那把钥匙却未必有。$/);
   assert.match(r.oracle.chapters[2].text,lang==="en"?/take the seat beside you again.*seat may remain empty/:/重新坐到你身旁.*座位从此空着/);
   assert.doesNotMatch(out,/古卷题记|From the old scroll|细长的笔势|方阔的笔势|elongated brushstrokes|squared brushstrokes/);

  }
 }
 // Pilot scope is intentionally incomplete; full report:review uniqueness is NOT changed.
 for(const lang of ["en","zh"]){assert.equal(matched[lang].size,1);assert.equal(fallback[lang].size,2);}
});
