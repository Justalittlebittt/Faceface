import test from "node:test";
import assert from "node:assert/strict";
import {buildOracle,literaryRouteCount} from "../src/oracle.ts";
import data from "../src/knowledge/literary-oracle-v2.json" with {type:"json"};
import content from "../research/MAIYI_LITERARY_CONTENT_V2.json" with {type:"json"};
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};
const ids=["past","present","future"];
const input=f=>({status:"ok",message:"synthetic",descriptors:Object.entries({...fixtures.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic fixture"}))});
test("all seven themes are available as primary, with distinct compatible supporting themes and exact source trace",()=>{
 assert.equal(literaryRouteCount,12);
 const routes=[];
 for(let i=0;i<literaryRouteCount;i++){
  const o=buildOracle(["MY25-EYE-01"],"en",false,i),t=o.literaryTrace;
  routes.push(t);
  assert.notEqual(t.primaryTheme,t.supportingTheme);
  assert.ok(data.links.some(l=>l.themes.includes(t.primaryTheme)&&l.themes.includes(t.supportingTheme)));
  for(const ch of ids){
   assert.deepEqual([...new Set(t.chapters[ch].map(x=>x.theme))].sort(),[t.primaryTheme,t.supportingTheme].sort());
   for(const x of t.chapters[ch]){
    const item=content.cards.find(c=>c.id===x.theme)[x.field][x.index];
    assert.equal(x.kind,item.kind);
    assert.deepEqual(x.passageIds,[...new Set((item.evidence??item.inspiration).map(e=>e.passage_id))]);
   }
  }
  for(const field of ["core","behavior","strength","weakness","conflict"])assert.ok(Object.values(t.chapters).flat().some(x=>x.theme===t.primaryTheme&&x.field===field));
 }
 assert.equal(new Set(routes.map(t=>t.routeId)).size,literaryRouteCount);
 assert.deepEqual([...new Set(routes.map(t=>t.primaryTheme))].sort(),content.cards.map(c=>c.id).sort());
});
test("route and evidence do not depend on imagery, language, or source order",()=>{
 for(let i=0;i<literaryRouteCount;i++){
  const a=buildOracle(["MY25-EYE-01"],"en",false,i),b=buildOracle(["MY25-CHIN-WIDE-01"],"zh",false,i);
  assert.equal(a.literaryTrace.routeId,b.literaryTrace.routeId);
  assert.deepEqual(a.literaryTrace.chapters,b.literaryTrace.chapters);
  for(let j=0;j<3;j++)assert.notEqual(a.chapters[j].text,buildOracle(["MY25-CHIN-WIDE-01"],"en",false,i).chapters[j].text);
  assert.deepEqual(buildOracle(["MY25-EYE-01","MY25-CHIN-WIDE-01"],"en",false,i).chapters,buildOracle(["MY25-CHIN-WIDE-01","MY25-EYE-01"],"en",false,i).chapters);
 }
});
test("actual makeReading and export cover every route and fixture in both languages",()=>{
 for(let route=0;route<literaryRouteCount;route++){
  const seen={en:new Set(),zh:new Set()},chapterSeen={en:ids.map(()=>new Set()),zh:ids.map(()=>new Set())};
  for(const f of fixtures.cases){
   const en=makeReading(input(f),"en",route),zh=makeReading(input(f),"zh",route);
   assert.deepEqual(en.oracle.literaryTrace,zh.oracle.literaryTrace);
   for(const [lang,r] of [["en",en],["zh",zh]]){
    const out=shortLifeReadingAsText(r,lang);
    assert.doesNotMatch(out,/MY1925-|MY25-|V[12]-[SL]\\d|researchCommit|passageIds|PDF|T0[1-8]/);
    assert.match(out,lang==="en"?/fictional oracle/:/虚构神谕/);
    assert.equal(r.oracle.chapters.length,3);
    assert.ok(r.oracle.chapters.every(c=>lang==="en"?/\\byou(?:r|rs|rself)?\\b/i.test(c.text):c.text.includes("你")));
    assert.ok(!seen[lang].has(out),f.id+" "+lang);seen[lang].add(out);
    if(!r.oracle.literaryTrace)continue;
    for(const id of r.oracle.literaryTrace.motifIds){const m=data.motifs.find(m=>m.id===id);for(const c of r.oracle.chapters)assert.ok(c.text.includes(m[lang]),f.id);}
    r.oracle.chapters.forEach((c,i)=>{assert.ok(!chapterSeen[lang][i].has(c.text));chapterSeen[lang][i].add(c.text)});
    const module=data.modules.find(m=>m.id===r.oracle.literaryTrace.primaryTheme);
    const link=data.links.find(l=>l.themes.includes(module.id)&&l.themes.includes(r.oracle.literaryTrace.supportingTheme));
    for(const c of r.oracle.chapters){assert.ok(c.text.includes(module[c.id][lang]));assert.ok(c.text.includes(link[c.id][lang]));}
   }
  }
 }
});
