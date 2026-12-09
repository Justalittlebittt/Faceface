import test from "node:test";
import assert from "node:assert/strict";
import oracle from "../src/knowledge/oracle-archetypes-v1.json" with { type: "json" };
import source from "../src/knowledge/maiyi-source-checked-v5.json" with { type: "json" };
test("every active oracle card preserves its verified source locator and distinguishes literary extension from direct historical themes",()=>{
 const cards=oracle.profiles.filter(p=>p.id!=="general");
 assert.equal(cards.length,12);
 assert.deepEqual(new Set(cards.map(p=>p.id)),new Set(source.cards.filter(c=>c.mode==="geometry_only").map(c=>c.id)));
 for(const p of cards){
  const c=source.cards.find(c=>c.id===p.id);
  assert.equal(p.basis.sourceCardId,c.id);
  assert.equal(p.basis.pdfPageZeroBased,c.source.pdf_page_zero_based);
  assert.equal(p.basis.shapePhrase,c.source_phrase);
  assert.ok(["direct_character_theme","direct_literary_theme","image_extension"].includes(p.basis.tier));
  assert.ok(p.basis.sourceContext&&p.basis.derivation);
  for(const lang of ["en","zh"])for(const chapter of ["past","present","future"])assert.ok(p[lang][chapter].length>20);
 }
 assert.equal(cards.find(p=>p.id==="MY25-MOUTH-OX-01").basis.tier,"direct_character_theme");
 assert.equal(cards.find(p=>p.id==="MY25-LIP-THICK-01").basis.tier,"direct_character_theme");
 assert.equal(cards.find(p=>p.id==="MY25-CHIN-WIDE-01").basis.tier,"image_extension");
 assert.equal(cards.find(p=>p.id==="MY25-LIP-THIN-01").basis.tier,"image_extension");
});
