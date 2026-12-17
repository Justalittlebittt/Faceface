import test from "node:test";
import assert from "node:assert/strict";
import {evaluateAcceptance,reviewApproved,releaseAllowed,caseDimensions,routeDimensions} from "../scripts/report-acceptance-model.mjs";
import {makeReading} from "../src/reading.ts";
import review from "../product/report-review.json" with {type:"json"};
const e=evaluateAcceptance();
test("R2 verifies cultural profiles and all actual narrative paths independently",()=>{
 assert.equal(e.revision,"R2");assert.equal(e.results.length,20);assert.equal(e.routeReports.length,42);assert.equal(e.narratives.length,420);
 assert.equal(e.legacyUnique,false);
 assert.deepEqual(Object.entries(e.cultureChecks).filter(([,v])=>!v),[]);
 assert.deepEqual(Object.entries(e.narrativeChecks).filter(([,v])=>!v),[]);
 assert.equal(e.autoPassed,true);
 assert.equal(reviewApproved(e,review),false);assert.equal(releaseAllowed(e,review),false);
});
test("R2 approval is digest-bound and covers every culture case and every story path",()=>{
 const yes=dims=>Object.fromEntries(dims.map(d=>[d,true]));
 // Synthetic in-memory record for gate logic only; never stored as approval.
 const mock={revision:"R2",status:"approved",userApprovedStandard:true,userApprovedRelease:true,independentReviewer:"SYNTHETIC TEST ONLY",reviewedDigest:e.digest,caseReviews:e.results.map(r=>({id:r.id,lang:r.lang,...yes(caseDimensions)})),routeReviews:e.routeReports.map(r=>({routeId:r.routeId,lang:r.lang,...yes(routeDimensions)}))};
 assert.equal(releaseAllowed(e,mock),true);
 for(const invalid of [{revision:"R1"},{reviewedDigest:"stale"},{userApprovedRelease:false},{userApprovedStandard:false},{independentReviewer:""},{routeReviews:mock.routeReviews.slice(1)},{caseReviews:mock.caseReviews.slice(1)},{routeReviews:[...mock.routeReviews.slice(1),mock.routeReviews[1]]}])assert.equal(releaseAllowed(e,{...mock,...invalid}),false);
 assert.equal(releaseAllowed({...e,autoPassed:false},mock),false);
});
test("identical story paths and false culture match are rejected, not hidden by layer split",()=>{
 const bad=evaluateAcceptance((input,lang,route)=>{
  const r=makeReading(input,lang,route);
  if(route===1&&r.oracle.literaryTrace){
   const original=makeReading(input,lang,0);
   r.oracle.chapters=original.oracle.chapters;
  }
  if(route===0&&r.sourceLinks.some(s=>s.status==="related-observation"))r.sourceLinks.find(s=>s.status==="related-observation").status="insufficient";
  return r;
 });
 assert.equal(bad.culturePassed,false);assert.equal(bad.narrativeChecks.distinctStoryBodies,false);assert.equal(bad.autoPassed,false);
 assert.notEqual(bad.digest,e.digest);
});
