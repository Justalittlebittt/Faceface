import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vocabulary from "../src/knowledge/visual-language-v1.json" with { type: "json" };
import content from "../src/knowledge/report-content-v1.json" with { type: "json" };
import catalog from "../src/knowledge/maiyi-source-checked-v5.json" with { type: "json" };
test("visual vocabulary distinguishes runtime descriptors from research candidates",()=>{
 const entries=vocabulary.entries;
 assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
 const implemented=entries.filter(e=>e.status==="implemented").map(e=>e.id).sort();
 const source=readFileSync(new URL("../src/descriptors.ts",import.meta.url),"utf8");
 const actual=[...source.matchAll(/make\("([^"]+)"/g)].map(m=>m[1]).sort();
 assert.deepEqual(implemented,actual);
 assert.deepEqual(implemented,[...content.metrics].sort());
 for(const card of catalog.cards) for(const condition of card.conditions) assert.ok(implemented.includes(condition.metric));
 for(const row of entries){
  assert.ok(row.zh&&row.en&&row.limit);
  assert.deepEqual([...row.sourceCardIds].sort(),catalog.cards.filter(c=>c.conditions.some(x=>x.metric===row.id)).map(c=>c.id).sort());
  if(row.status!=="implemented") assert.equal(row.sourceCardIds.length,0);
 }
});
