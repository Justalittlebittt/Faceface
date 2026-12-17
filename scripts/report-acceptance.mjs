import {mkdirSync,writeFileSync} from "node:fs";
import review from "../product/report-review.json" with {type:"json"};
import {evaluateAcceptance,reviewApproved,releaseAllowed,caseDimensions,routeDimensions} from "./report-acceptance-model.mjs";
const e=evaluateAcceptance(),approved=reviewApproved(e,review);
const result={...e,approved,releaseAllowed:releaseAllowed(e,review)};
mkdirSync("report-review-output",{recursive:true});
writeFileSync("report-review-output/results.json",JSON.stringify(result,null,2)+"\n");
writeFileSync("report-review-output/comparison.md",[
 "# Faceface R2 report acceptance — independent review pending unless explicitly recorded",
 "Cultural checks: "+e.culturePassed+"; Narrative checks: "+e.narrativePassed+"; Independent/user approval: "+approved,
 "Legacy fixed-story photo-text uniqueness (diagnostic only): "+e.legacyUnique,
 "Digest: "+e.digest,
 "## Cultural cases — actual internal evidence and original targets",
 ...e.results.flatMap(r=>["### "+r.id+" / "+r.lang,"Original R1 target (historical context; not required to infer personality)",r.target.title,r.target.body,"Actual source evidence",JSON.stringify(r.matchedEvidence,null,2),"Frameworks: "+JSON.stringify(r.frameworks),"Checks: "+JSON.stringify(r.checks),...(!e.narratives.find(n=>n.route===0&&n.fixture===r.id&&n.lang===r.lang)?.trace?["Actual fallback",r.actual]:[])]),
 "## Narrative paths — representative actual exports, same synthetic input",
 ...e.routeReports.flatMap(n=>["### "+n.routeId+" / "+n.lang,n.actual,"Internal trace: "+JSON.stringify(n.trace),"Checks: "+JSON.stringify(n.checks)]),
].join("\n\n"));
const blank=dims=>Object.fromEntries(dims.map(d=>[d,null]));
writeFileSync("report-review-output/review-checklist-pending.json",JSON.stringify({revision:e.revision,status:"pending",userApprovedStandard:false,userApprovedRelease:false,independentReviewer:null,reviewedDigest:null,candidateDigest:e.digest,caseReviews:e.results.map(r=>({id:r.id,lang:r.lang,...blank(caseDimensions)})),routeReviews:e.routeReports.map(r=>({routeId:r.routeId,lang:r.lang,...blank(routeDimensions)})),note:"Review template only. Requires actual independent review and explicit user approvals; does not change repository approval record."},null,2)+"\n");
const failed=[...Object.entries(e.cultureChecks).filter(([,v])=>!v).map(([k])=>"culture/"+k),...Object.entries(e.narrativeChecks).filter(([,v])=>!v).map(([k])=>"narrative/"+k),...e.results.flatMap(r=>Object.entries(r.checks).filter(([,v])=>!v).map(([k])=>r.id+"/"+r.lang+"/"+k)),...e.narratives.flatMap(n=>Object.entries(n.checks).filter(([,v])=>!v).map(([k])=>n.fixture+"/"+n.route+"/"+n.lang+"/"+k))];
console.log(JSON.stringify({revision:e.revision,cases:e.results.length/2,outputs:e.results.length,paths:e.routeReports.length/2,pathOutputs:e.routeReports.length,actualExports:e.narratives.length,culturePassed:e.culturePassed,narrativePassed:e.narrativePassed,autoPassed:e.autoPassed,bilingual:e.bilingual,legacyUnique:e.legacyUnique,unique:e.unique,approved,releaseAllowed:result.releaseAllowed,digest:e.digest,cultureChecks:e.cultureChecks,narrativeChecks:e.narrativeChecks,failed},null,2));
if(process.argv.includes("--gate")&&!result.releaseAllowed)process.exitCode=1;
