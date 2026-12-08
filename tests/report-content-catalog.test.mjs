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

import outcomes from "../src/knowledge/maiyi-historical-life-outcomes-v1.json" with {type:"json"};
import context from "../src/knowledge/report-cultural-context-v1.json" with {type:"json"};
test("archival outcomes cannot drift from source card page or section",()=>{
 for(const row of outcomes.records){const card=catalog.cards.find(c=>c.id===row.source_card_id);assert.ok(card);assert.equal(row.source_scan_pdf_page_zero_based,card.source.pdf_page_zero_based);assert.equal(row.source_book_section,card.source.section);}
});
test("all eligible cards map to exactly one bilingual optional reflection topic",()=>{
 const ids=context.topics.flatMap(t=>t.cardIds);assert.equal(new Set(ids).size,ids.length);assert.deepEqual([...ids].sort(),catalog.cards.filter(c=>c.mode==="geometry_only").map(c=>c.id).sort());
 for(const t of [...context.topics,context.general]) for(const l of ["en","zh"]){assert.ok(t[l].title);assert.ok(t[l].text);}
});
