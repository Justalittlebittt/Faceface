import {mkdirSync,writeFileSync} from "node:fs";
import {makeReading,shortLifeReadingAsText} from "../src/reading.ts";
import {literaryRouteCount,literaryRoutes} from "../src/oracle.ts";
import fixtures from "../product/report-acceptance-fixtures.json" with {type:"json"};
const results=[];
for(let route=0;route<literaryRouteCount;route++)for(const f of fixtures.cases){
 const descriptors=Object.entries({...fixtures.baseline,...f.patch}).map(([id,[ratio,text,certainty="clear"]])=>({id,ratio,text,certainty,usable:certainty!=="unavailable",region:id.split(".")[0],measurement:id,caveat:"Synthetic fixture"}));
 for(const lang of ["en","zh"]){
  const r=makeReading({status:"ok",message:"Synthetic fixture",descriptors,threeSections:{upper:.32,middle:.33,lower:.35}},lang,route);
  results.push({route,fixture:f.id,lang,actual:shortLifeReadingAsText(r,lang),trace:r.oracle.literaryTrace??null});
 }
}
mkdirSync("report-review-output",{recursive:true});
writeFileSync("report-review-output/narrative-pilot-samples.json",JSON.stringify({status:"editorial_preview_not_approved",results},null,2)+"\n");
writeFileSync("report-review-output/narrative-pilot-samples.md",["# Actual makeReading exports — editorial preview, not independent approval",...results.filter(x=>["narrow-eye-wide-mouth","neutral","uncertain"].includes(x.fixture)).map(x=>"## "+x.route+" / "+x.lang+"\n\n"+x.actual)].join("\n\n"));
console.log(JSON.stringify({routes:literaryRouteCount,routeInfo:literaryRoutes,outputs:results.length,matched:results.filter(x=>x.trace).length,examples:results.filter(x=>x.fixture==="narrow-eye-wide-mouth"||(x.route===0&&["neutral","uncertain"].includes(x.fixture))).map(x=>({route:x.route,fixture:x.fixture,lang:x.lang,actual:x.actual}))},null,2));
