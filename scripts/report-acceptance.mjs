import {createHash} from "node:crypto";
import {mkdirSync,writeFileSync} from "node:fs";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};
import review from "../product/report-review.json" with {type:"json"};
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
const results=[];
for(const fixture of fixtures.cases){
 const values={...fixtures.baseline,...fixture.patch};
 const descriptors=Object.entries(values).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic acceptance fixture"}));
 const input={status:"ok",message:"Synthetic acceptance fixture",descriptors,threeSections:{upper:.32,middle:.33,lower:.35}};
 const expectedVisible=descriptors.filter(d=>d.certainty==="clear"&&d.usable).map(d=>d.id).sort();
 for(const lang of ["en","zh"]){
  const r=makeReading(input,lang);
  const actual=shortLifeReadingAsText(r,lang);
  const visible=r.visibleGroups.flatMap(g=>g.observations.map(o=>o.id)).sort();
  const matched=r.sourceLinks.filter(s=>s.status==="related-observation").map(s=>s.cardId);
  const sources=r.sourceLinks.filter(s=>fixture.requiredCardIds.includes(s.cardId)).map(s=>({id:s.cardId,term:s.historicalTerm,source:s.source,status:s.status}));
  const frameworks=r.frameworkNotes.filter(s=>fixture.frameworkIds.includes(s.id));
  const checks={completeVisible:JSON.stringify(visible)===JSON.stringify(expectedVisible),excludedOmitted:fixture.excludedMetrics.every(id=>!visible.includes(id)),requiredCultureAvailable:fixture.requiredCardIds.every(id=>matched.includes(id)),frameworkAvailable:fixture.frameworkIds.every(id=>frameworks.some(f=>f.id===id)),noUntranslated:!actual.includes("Untranslated experimental observation"),noUnsupportedNarrative:r.lifeNarratives.every(n=>matched.includes(n.sourceCardId)),uncertainNotMatched:r.sourceLinks.filter(s=>s.status==="related-observation").every(s=>!fixture.excludedMetrics.some(id=>s.observation.includes(values[id]?.[1]??"__missing__")))};
  results.push({id:fixture.id,lang,target:fixture.target[lang],actual,visible,matched,selectedNarratives:r.lifeNarratives.map(n=>n.sourceCardId),sources,frameworks,checks});
 }
}
const bilingual=fixtures.cases.every(f=>{const [en,zh]=results.filter(r=>r.id===f.id);return JSON.stringify(en.matched)===JSON.stringify(zh.matched)&&JSON.stringify(en.visible)===JSON.stringify(zh.visible)});
const unique= ["en","zh"].every(lang=>new Set(results.filter(r=>r.lang===lang).map(r=>r.actual)).size===fixtures.cases.length);
const autoPassed=bilingual&&unique&&results.every(r=>Object.values(r.checks).every(Boolean));
const digest=createHash("sha256").update(JSON.stringify({fixtures,results})).digest("hex");
const dims=["culturalGrounding","featureSpecificity","coherence","naturalLanguage","noUnsupportedPersonalClaims"];
const reviewed=review.caseReviews.length===results.length&&results.every(r=>review.caseReviews.some(c=>c.id===r.id&&c.lang===r.lang&&dims.every(k=>c[k]===true)));
const approved=review.status==="approved"&&review.revision===fixtures.revision&&review.userApprovedStandard===true&&review.userApprovedRelease===true&&typeof review.independentReviewer==="string"&&review.independentReviewer.trim().length>0&&review.reviewedDigest===digest&&reviewed;
const result={revision:fixtures.revision,digest,autoPassed,bilingual,unique,approved,releaseAllowed:autoPassed&&approved,results};
mkdirSync("report-review-output",{recursive:true});
writeFileSync("report-review-output/results.json",JSON.stringify(result,null,2)+"\n");
writeFileSync("report-review-output/comparison.md",["# Faceface report acceptance","Automatic checks: "+autoPassed+"; Independent/user approval: "+approved,"Digest: "+digest,...results.flatMap(r=>["## "+r.id+" / "+r.lang,"### Target",r.target.title,r.target.body,"### Actual",r.actual,"### Evidence",r.sources.map(s=>s.id+" "+s.term+" / "+s.source.pdf_page_zero_based+" / "+s.status).join("\n"),"Checks: "+JSON.stringify(r.checks)])].join("\n\n"));
console.log(JSON.stringify({cases:fixtures.cases.length,outputs:results.length,autoPassed,bilingual,unique,approved,releaseAllowed:result.releaseAllowed,digest,failed:results.flatMap(r=>Object.entries(r.checks).filter(([,v])=>!v).map(([k])=>r.id+"/"+r.lang+"/"+k))},null,2));
if(process.argv.includes("--gate")&&!result.releaseAllowed)process.exitCode=1;
