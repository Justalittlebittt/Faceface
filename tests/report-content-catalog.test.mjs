import test from "node:test";
import assert from "node:assert/strict";
import catalog from "../src/knowledge/maiyi-source-checked-v5.json" with { type: "json" };
import content from "../src/knowledge/report-content-v1.json" with { type: "json" };
test("batch catalog: IDs, source metadata, supported metrics and bilingual content",()=>{
 const ids=catalog.cards.map(c=>c.id);
 assert.equal(new Set(ids).size,ids.length);
 assert.deepEqual(content.cards.map(c=>c.id).sort(),[...ids].sort());
 for(const card of catalog.cards){
  const row=content.cards.find(c=>c.id===card.id);
  assert.ok(content.regionOrder.includes(row.region));
  assert.ok(card.source.source_url && card.source.verification && Number.isInteger(card.source.pdf_page_zero_based));
  assert.equal(card.conclusion_from_metric_allowed,false);
  for(const rule of card.conditions){
   assert.ok(content.metrics.includes(rule.metric));
   assert.ok(["gt","lt"].includes(rule.operator));
   assert.ok(Number.isFinite(rule.value));
  }
  for(const key of ["organ","title","gloss","caveat"]) assert.ok(row.english[key]?.trim());
  if(card.mode==="geometry_only"){
   assert.ok(card.conditions.length);
   for(const lang of ["en","zh"]){
    for(const key of ["title","temperament","retrospective","outlook"]) assert.ok(row.life?.[lang]?.[key]?.trim());
    for(const key of ["theme","scene","question","practice"]) assert.ok(row.editorial?.[lang]?.[key]?.trim());
   }
  }else assert.equal(card.conditions.length,0);
 }
});
