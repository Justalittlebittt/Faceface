import pilot from "./knowledge/narrative-pilot-v1.json" with { type: "json" };
import resolute from "./knowledge/narrative-t04-pilot-v1.json" with { type: "json" };
import batch from "./knowledge/narrative-batch-v1.json" with { type: "json" };
import branching from "./knowledge/narrative-branches-v1.json" with { type: "json" };
import type {Language} from "./i18n.ts";
type ChapterId = "past"|"present"|"future";
type SourceTrace = {theme:string;field:string;index:number;kind:string;passageIds:string[]};
export type Oracle = {
 title:string; notice:string; chapters:{id:ChapterId;heading:string;text:string}[]; cardIds:string[];
 literaryTrace?: {routeId:string;primaryTheme:string;supportingTheme:string|null;motifIds:string[];chapters:Record<ChapterId,SourceTrace[]>;researchCommit:string;path?:{presentId:string;state:string;futureId:string}};
};
// A path shares the original past; the selected present state constrains the future.
type Beat={text:Record<Language,string>;trace:SourceTrace[]};
type FutureNode={id:string;requires:string;source?:string;text?:Record<Language,string>;trace?:SourceTrace[]};
type PresentNode={id:string;state:string;source?:string;text?:Record<Language,string>;trace?:SourceTrace[];futures:FutureNode[]};
const stories=[pilot.story,resolute.story,...batch.stories];
const graphs=branching.graphs as {theme:string;nodes:PresentNode[]}[];
function resolveBeat(node:{source?:string;text?:Record<Language,string>;trace?:SourceTrace[]},reference:Beat):Beat {
 if(node.source==="reference")return reference;
 if(!node.text||!node.trace)throw new Error("Incomplete narrative beat");
 return {text:node.text,trace:node.trace};
}
const referencePaths=stories.map(story=>({story,routeId:story.id,presentId:"reference-present",state:"reference-consequence",futureId:"reference-future",beats:story.beats}));
const alternatePaths=stories.flatMap(story=>{
 const graph=graphs.find(g=>g.theme===story.primaryTheme);
 if(!graph)throw new Error("Missing narrative graph");
 return graph.nodes.flatMap(node=>node.futures.filter(f=>f.requires===node.state).filter(f=>!(node.source==="reference"&&f.source==="reference")).map(f=>({
  story,routeId:story.id+"/"+node.id+"/"+f.id,presentId:node.id,state:node.state,futureId:f.id,
  beats:{past:story.beats.past,present:resolveBeat(node,story.beats.present),future:resolveBeat(f,story.beats.future)}
 })));
});
const paths=[...referencePaths,...alternatePaths];
export const literaryRouteCount=paths.length;
export const literaryRoutes=paths.map(p=>({id:p.routeId,theme:p.story.primaryTheme,presentId:p.presentId,state:p.state,futureId:p.futureId}));
const chapterIds:ChapterId[]=["past","present","future"];
export function buildOracle(cardIds:string[], language:Language, hasUncertainFeatures=false, storyRoute=0):Oracle {
 const en=language==="en";
 const ids=[...new Set(cardIds)].filter(id=>pilot.motifs.some(m=>m.id===id));
 const notice=en
  ?"A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate. The story is invented; the photo supplies imagery only."
  :"一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。故事为虚构，照片仅提供文化意象。";
 const headings:Record<ChapterId,string>={past:en?"Your past · Echoes of the vanished years":"你的过去 · 岁月的余烬",present:en?"Your present · The flame beneath the veil":"你的现在 · 帷幕下的心火",future:en?"Your future · Beyond the mist":"你的未来 · 雾中未启之门"};
 const chapters=(text:Record<ChapterId,string>):Oracle["chapters"]=>chapterIds.map(id=>({id,heading:headings[id],text:text[id]}));
 if(!ids.length){
  const fallback=hasUncertainFeatures?pilot.fallback.uncertain:pilot.fallback.clear;
  return {title:fallback.title[language],notice,cardIds:[],chapters:chapters({past:fallback.past[language],present:fallback.present[language],future:fallback.future[language]})};
 }
 const path=paths[Number.isInteger(storyRoute)&&storyRoute>=0&&storyRoute<paths.length?storyRoute:0];
 const {story,beats}=path;
 const motifs=pilot.motifs.filter(m=>ids.includes(m.id));
 // The pilot has no natural public motif: retain cultural matches internally only.
 return {
  title:en?"The Fool's Oracle":"愚者的神谕",notice,cardIds:ids,
  chapters:chapters({past:beats.past.text[language],present:beats.present.text[language],future:beats.future.text[language]}),
  literaryTrace:{routeId:path.routeId,primaryTheme:story.primaryTheme,supportingTheme:null,motifIds:motifs.map(m=>m.id),chapters:{past:beats.past.trace,present:beats.present.trace,future:beats.future.trace},researchCommit:pilot.research_commit,path:{presentId:path.presentId,state:path.state,futureId:path.futureId}}
 };
}
