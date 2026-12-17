import {createHash} from "node:crypto";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};
import catalog from "../src/knowledge/maiyi-source-checked-v5.json" with {type:"json"};
import cards from "../research/MAIYI_LITERARY_CONTENT_V2.json" with {type:"json"};
import branching from "../src/knowledge/narrative-branches-v1.json" with {type:"json"};
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
import {literaryRoutes,literaryRouteCount} from "../src/oracle.ts";
import {oracleStyleFailures} from "./oracle-style-regression.mjs";

export const acceptanceRevision="R2";
export const caseDimensions=["culturalGrounding","featureSpecificity","coherence","naturalLanguage","noUnsupportedPersonalClaims"];
export const routeDimensions=["culturalGrounding","coherence","naturalLanguage","noUnsupportedPersonalClaims","positiveNegativeTension","oracleVoice","substantiveVariation","bilingualMeaning"];
const langs=["en","zh"], chapterIds=["past","present","future"];
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sorted=xs=>[...xs].sort();
const all=checks=>Object.values(checks).every(Boolean);
const distinct=xs=>new Set(xs).size===xs.length;
const cardById=new Map(catalog.cards.map(c=>[c.id,c]));
const themeById=new Map(cards.cards.map(c=>[c.id,c]));
const canon=s=>s.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{Z}\s]/gu,"");
const signature=chapters=>chapters.map(c=>canon(c.text)).join("|");
const sourceOK=source=>!!source?.work&&!!source.edition&&!!source.volume&&!!source.section&&Number.isInteger(source.pdf_page_zero_based)&&source.pdf_page_zero_based>=0&&!!source.source_url;
function fieldTraceOK(trace,theme){
 const item=themeById.get(theme)?.[trace.field]?.[trace.index];
 return trace.theme===theme&&!!item&&trace.kind===item.kind&&eq(trace.passageIds,[...new Set((item.evidence??item.inspiration).map(e=>e.passage_id))]);
}
function inputFor(fixture){
 const values={...fixtures.baseline,...fixture.patch};
 const descriptors=Object.entries(values).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic acceptance fixture"}));
 return {values,input:{status:"ok",message:"Synthetic acceptance fixture",descriptors,threeSections:{upper:.32,middle:.33,lower:.35}}};
}
function culture(r,fixture,input,values,lang,actual){
 const expectedVisible=input.descriptors.filter(d=>d.certainty==="clear"&&d.usable).map(d=>d.id).sort();
 const byId=new Map(input.descriptors.map(d=>[d.id,d]));
 const expectedMatched=catalog.cards.filter(c=>c.mode==="geometry_only"&&c.conditions.length>0&&c.conditions.every(rule=>{
  const d=byId.get(rule.metric);
  return d?.certainty==="clear"&&d.usable&&Number.isFinite(d.ratio)&&(rule.operator==="gt"?d.ratio>rule.value:rule.operator==="lt"&&d.ratio<rule.value);
 })).map(c=>c.id);
 const visible=r.visibleGroups.flatMap(g=>g.observations.map(o=>o.id)).sort();
 const links=r.sourceLinks.filter(s=>s.status==="related-observation");
 const matched=links.map(s=>s.cardId);
 const sources=r.sourceLinks.filter(s=>fixture.requiredCardIds.includes(s.cardId)).map(s=>({id:s.cardId,term:s.historicalTerm,source:s.source,status:s.status}));
 const matchedEvidence=links.map(s=>({id:s.cardId,term:s.historicalTerm,source:s.source,status:s.status,observation:s.observation,explanation:s.explanation,caveat:s.caveat,historicalView:s.historicalView,conditions:cardById.get(s.cardId)?.conditions??[]}));
 const frameworks=r.frameworkNotes.filter(s=>fixture.frameworkIds.includes(s.id));
 const checks={
  completeVisible:eq(visible,expectedVisible),
  excludedOmitted:fixture.excludedMetrics.every(id=>!visible.includes(id)),
  requiredCultureAvailable:fixture.requiredCardIds.every(id=>matched.includes(id)),
  frameworkAvailable:fixture.frameworkIds.every(id=>frameworks.some(f=>f.id===id)),
  noUntranslated:!actual.includes("Untranslated experimental observation"),
  noUnsupportedNarrative:r.lifeNarratives.every(n=>matched.includes(n.sourceCardId)),
  uncertainNotMatched:links.every(s=>!fixture.excludedMetrics.some(id=>s.observation.includes(values[id]?.[1]??"__missing__"))),
  exactConditionMatches:eq(sorted(matched),sorted(expectedMatched)),
  sourceIdentity:links.every(s=>{const c=cardById.get(s.cardId);return !!c&&c.conclusion_from_metric_allowed===false&&sourceOK(s.source)&&eq(s.source,c.source)&&s.historicalTerm===c.source_phrase&&s.conditionCount===c.conditions.length;})&&frameworks.every(f=>sourceOK(f.source)),
  noUncertainCondition:links.every(s=>cardById.get(s.cardId)?.conditions.every(rule=>!fixture.excludedMetrics.includes(rule.metric)&&byId.get(rule.metric)?.certainty==="clear"&&byId.get(rule.metric)?.usable)),
 };
 return {id:fixture.id,lang,target:fixture.target[lang],actual,visible,matched,expectedMatched,selectedNarratives:r.lifeNarratives.map(n=>n.sourceCardId),sources,matchedEvidence,frameworks,checks};
}
const cultureIdentity=c=>({visible:c.visible,matched:c.matched,selectedNarratives:c.selectedNarratives,sources:c.sources,matchedEvidence:c.matchedEvidence,frameworks:c.frameworks});
const bilingualIdentity=c=>({visible:c.visible,matched:c.matched,selectedNarratives:c.selectedNarratives,sources:c.matchedEvidence.map(s=>({id:s.id,term:s.term,source:s.source,conditions:s.conditions})),frameworks:c.frameworks.map(f=>({id:f.id,source:f.source}))});
function routeCoverage(){
 const expected=branching.graphs.flatMap(g=>g.nodes.flatMap(n=>n.futures.filter(f=>f.requires===n.state).map(f=>[g.theme,n.id,n.state,f.id].join("|"))));
 const actual=literaryRoutes.map(r=>[r.theme,r.presentId,r.state,r.futureId].join("|"));
 return literaryRoutes.length===literaryRouteCount&&distinct(literaryRoutes.map(r=>r.id))&&distinct(expected)&&eq(sorted(actual),sorted(expected))&&eq(sorted([...new Set(literaryRoutes.map(r=>r.theme))]),sorted(cards.cards.map(c=>c.id)));
}
export function evaluateAcceptance(read=makeReading){
 const results=[],narratives=[];
 for(let route=0;route<literaryRouteCount;route++){
  const info=literaryRoutes[route];
  for(const fixture of fixtures.cases){
   const {input,values}=inputFor(fixture);
   for(const lang of langs){
    const r=read(input,lang,route);
    if(!r)throw new Error("Missing actual report "+fixture.id+"/"+route+"/"+lang);
    const actual=shortLifeReadingAsText(r,lang),c=culture(r,fixture,input,values,lang,actual);
    const t=r.oracle.literaryTrace??null, chapters=r.oracle.chapters;
    const expectsStory=c.expectedMatched.length>0;
    const node=branching.graphs.find(g=>g.theme===info.theme)?.nodes.find(n=>n.id===info.presentId);
    const future=node?.futures.find(f=>f.id===info.futureId);
    const checks={
     cultureChecks:all(c.checks),
     cultureUnchanged:route===0||eq(cultureIdentity(c),cultureIdentity(results.find(x=>x.id===fixture.id&&x.lang===lang))),
     chapterStructure:eq(chapters.map(ch=>ch.id),chapterIds)&&chapters.every(ch=>ch.text.trim().length>0&&(lang==="zh"?ch.text.includes("你"):/\byou(?:r|rs|rself)?\b/i.test(ch.text))),
     fictionNotice:lang==="zh"?r.oracle.notice.includes("虚构神谕")&&r.oracle.notice.includes("并非对你真实性格或命运的判断"):r.oracle.notice.includes("fictional oracle")&&r.oracle.notice.includes("not a reading of your actual personality or fate"),
     noKnownStyleRegression:oracleStyleFailures(chapters).length===0,
     noInternalLabels:!/MY1925-|MY25-|V[12]-[SL]\d|researchCommit|passageIds|PDF|T0[1-8]|古卷题记|From the old scroll/u.test(actual),
     correctFallback:expectsStory?!!t:!t&&r.oracle.cardIds.length===0,
     stateContinuity:!t||t.routeId===info.id&&t.primaryTheme===info.theme&&t.supportingTheme===null&&eq(t.path,{presentId:info.presentId,state:info.state,futureId:info.futureId})&&node?.state===info.state&&future?.requires===info.state,
     fieldSources:!t||chapterIds.every(id=>Array.isArray(t.chapters[id])&&t.chapters[id].length>0&&t.chapters[id].every(x=>fieldTraceOK(x,info.theme)))&&["core","behavior","strength","weakness","conflict"].every(f=>Object.values(t.chapters).flat().some(x=>x.field===f)),
     photoSourceBoundary:!t||t.motifIds.every(id=>c.matched.includes(id))&&eq(sorted(t.motifIds),sorted(r.oracle.cardIds)),
    };
    if(route===0)results.push(c);
    narratives.push({fixture:fixture.id,route,routeId:info.id,lang,actual,chapters,trace:t,checks});
   }
  }
 }
 const bilingual=fixtures.cases.every(f=>{const [en,zh]=results.filter(c=>c.id===f.id);return !!en&&!!zh&&eq(bilingualIdentity(en),bilingualIdentity(zh));});
 const positive=results.filter(c=>c.lang==="en"&&c.expectedMatched.length>0);
 const cultureChecks={
  allCases:results.every(c=>all(c.checks)),
  bilingual,
  matchedProfilesDistinct:positive.length>1&&distinct(positive.map(c=>JSON.stringify(sorted(c.matched)))),
  cultureIndependentOfStory:narratives.every(n=>n.checks.cultureUnchanged&&n.checks.cultureChecks)
 };
 // One representative actual output for each path/language, only after all
 // matched fixture outputs are proved identical for that path and language.
 const storyFixture=positive[0]?.id;
 const routeReports=narratives.filter(n=>n.fixture===storyFixture);
 const groups=Map.groupBy(routeReports,n=>n.lang);
 const narrativeChecks={
  declaredPathCoverage:routeCoverage(),
  allActualReports:narratives.every(n=>all(n.checks)),
  sameInputAllPaths:langs.every(lang=>groups.get(lang)?.length===literaryRouteCount&&groups.get(lang).every(n=>!!n.trace)),
  distinctStoryBodies:langs.every(lang=>distinct((groups.get(lang)??[]).map(n=>signature(n.chapters)))),
  withinThemeVariation:cards.cards.every(card=>langs.every(lang=>{
   const rows=(groups.get(lang)??[]).filter(n=>n.trace?.primaryTheme===card.id);
   return rows.length>=3&&new Set(rows.map(n=>canon(n.chapters[0].text))).size===1&&new Set(rows.map(n=>canon(n.chapters[1].text))).size>=2&&distinct(rows.map(n=>canon(n.chapters[2].text)));
  })),
  photoIndependentStory:narratives.filter(n=>n.trace).every(n=>{
   const sample=routeReports.find(x=>x.route===n.route&&x.lang===n.lang);
   return !!sample&&n.actual===sample.actual&&eq({...n.trace,motifIds:[]},{...sample.trace,motifIds:[]});
  }),
  bilingualPath:literaryRoutes.every((_,route)=>fixtures.cases.every(f=>{
   const [en,zh]=narratives.filter(n=>n.route===route&&n.fixture===f.id);
   return !!en&&!!zh&&eq(en.trace,zh.trace)&&eq(en.chapters.map(c=>c.id),zh.chapters.map(c=>c.id));
  })),
  fallbackStable:fixtures.cases.filter(f=>!results.find(c=>c.id===f.id&&c.lang==="en").expectedMatched.length).every(f=>langs.every(lang=>{
   const rows=narratives.filter(n=>n.fixture===f.id&&n.lang===lang);
   return rows.length===literaryRouteCount&&rows.every(n=>!n.trace&&n.actual===rows[0].actual);
  })),
  fallbackKindsDistinct:langs.every(lang=>distinct(narratives.filter(n=>n.route===0&&n.lang===lang&&!n.trace).map(n=>signature(n.chapters))))
 };
 const culturePassed=all(cultureChecks),narrativePassed=all(narrativeChecks);
 // Kept for historical comparison only; not a gate in the owner-authorized R2.
 const legacyUnique=langs.every(lang=>distinct(results.filter(c=>c.lang===lang).map(c=>c.actual)));
 const payload={revision:acceptanceRevision,fixturesRevision:fixtures.revision,fixtures,literaryRoutes,cultureChecks,narrativeChecks,results,narratives};
 const digest=createHash("sha256").update(JSON.stringify(payload)).digest("hex");
 return {...payload,digest,culturePassed,narrativePassed,autoPassed:culturePassed&&narrativePassed,bilingual:bilingual&&narrativeChecks.bilingualPath,legacyUnique,unique:legacyUnique,routeReports};
}
function complete(rows,expected,keys,dims){
 return Array.isArray(rows)&&rows.length===expected.length&&expected.every(e=>rows.filter(row=>keys.every(k=>row[k]===e[k])&&dims.every(d=>row[d]===true)).length===1);
}
export function reviewApproved(e,review){
 return review.status==="approved"&&review.revision===acceptanceRevision&&review.userApprovedStandard===true&&review.userApprovedRelease===true&&typeof review.independentReviewer==="string"&&review.independentReviewer.trim().length>0&&review.reviewedDigest===e.digest&&complete(review.caseReviews,e.results,["id","lang"],caseDimensions)&&complete(review.routeReviews,e.routeReports,["routeId","lang"],routeDimensions);
}
export function releaseAllowed(e,review){return e.autoPassed&&reviewApproved(e,review);}
