// Synthetic coverage only; run against actual production makeReading.
import { makeReading } from "../src/reading.ts";
const grid = {
  "eyes.openness": [
    0.17,
    0.27,
    0.38
  ],
  "mouth.width": [
    0.42,
    0.53
  ],
  "mouth.corner": [
    0.4,
    0.5,
    0.6
  ],
  "mouth.lip": [
    0.085,
    0.15
  ],
  "face.aspect": [
    1.19,
    1.4
  ],
  "nose.length": [
    0.2,
    0.28
  ],
  "jaw.width": [
    0.71,
    0.83
  ]
};
let rows=[{}];
for(const [id,values] of Object.entries(grid)) rows=rows.flatMap(row=>values.map(value=>({...row,[id]:value})));
const histogram=[0,0,0,0], signatures=new Set(), matched={}, selected={};
for(const row of rows){
 const descriptors=Object.entries(row).map(([id,ratio])=>({id,ratio,region:id.split(".")[0],measurement:id,text:id+" "+ratio,caveat:"synthetic",certainty:"clear"}));
 const reading=makeReading({status:"ok",message:"synthetic",descriptors},"en");
 if(!reading) throw Error("Missing reading");
 const ids=reading.lifeNarratives.map(x=>x.sourceCardId);
 histogram[ids.length]++;
 signatures.add(ids.join("|"));
 for(const link of reading.sourceLinks.filter(x=>x.status==="related-observation")) matched[link.cardId]=(matched[link.cardId]||0)+1;
 for(const id of ids) selected[id]=(selected[id]||0)+1;
}
console.log(JSON.stringify({total:rows.length,histogram,distinctOrderedThemeSignatures:signatures.size,matched,selected},null,2));
