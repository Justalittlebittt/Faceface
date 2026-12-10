import data from "./knowledge/literary-oracle-v1.json" with { type: "json" };
import type {Language} from "./i18n.ts";

type ChapterId = "past"|"present"|"future";
type SourceTrace = {theme:string;field:string;index:number;kind:string;recordIds:string[]};
export type Oracle = {
 title:string; notice:string; chapters:{id:ChapterId;heading:string;text:string}[]; cardIds:string[];
 literaryTrace?: {routeId:string;primaryTheme:string;supportingTheme:string;motifIds:string[];chapters:Record<ChapterId,SourceTrace[]>;researchCommit:string};
};
export const literaryRouteCount = data.routes.length;

/**
 * Cultural card IDs select imagery only. Theme choice is independent of the
 * photograph and is stable for a reading session. The default is deterministic
 * for acceptance fixtures. No trait, past event or future is inferred.
 */
export function buildOracle(cardIds:string[], language:Language, hasUncertainFeatures=false, storyRoute=0):Oracle {
 const en=language==="en";
 const ids=[...new Set(cardIds)].filter(id=>data.motifs.some(m=>m.id===id));
 const notice=en
  ? "A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate. Your photo supplies imagery only; the literary themes are chosen separately."
  : "一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。照片仅提供意象，文学主题独立选择。";
 const headings:Record<ChapterId,string>={past:en?"Echoes of the vanished years":"岁月的余烬",present:en?"The flame beneath the veil":"帷幕下的心火",future:en?"Beyond the mist":"雾中未启之门"};
 const chapters=(past:string,present:string,future:string):Oracle["chapters"]=>[
  {id:"past",heading:headings.past,text:past},{id:"present",heading:headings.present,text:present},{id:"future",heading:headings.future,text:future}
 ];
 if(!ids.length) return {
  title:hasUncertainFeatures?(en?"The Veiled Page":"雾隐之页"):(en?"The Unwritten Page":"未书之页"),
  notice,cardIds:[],
  chapters:chapters(
   en?"Look back along the road you have travelled. Which memories matter, and which are still changing in meaning?":"回望你已经走过的路。哪些经历值得记住，哪些事情的意义仍在改变？",
   en?"I leave this page open: no particular character is assigned. You can look to your actual choices and actions for the qualities that describe you.":"此刻，我不为你指定一种性格。你可以从自己真实的选择与行为中，寻找最能描述自己的心性。",
   hasUncertainFeatures?(en?"The mist need not be forced aside. You still have the next page to write.":"不必强求雾散。下一页依然由你书写。"):(en?"You still have the next page to write.":"下一页仍由你书写。"))
 };
 const route=data.routes[Number.isInteger(storyRoute)&&storyRoute>=0&&storyRoute<data.routes.length?storyRoute:0];
 // Canonical order prevents source ordering from changing the literary scene.
 const motifs=data.motifs.filter(m=>ids.includes(m.id));
 const words=motifs.map(m=>m[language]);
 const scene=words.length<2?words[0]:en?words.slice(0,-1).join(", ")+" and "+words[words.length-1]:words.slice(0,-1).join("、")+"与"+words[words.length-1];
 // All three chapters use the same cultural symbols; image clauses are fiction, not biography or forecasts.
 const imageLine=(chapter:"past"|"future")=>{
  const parts=motifs.map(m=>chapter==="past"?m.pastImage[language]:m.futureImage[language]);
  if(en) return (chapter==="past"?"In the imagined scene, ":"In the imagined next scene, ")+parts.join("; ")+". ";
  return (chapter==="past"?"在雾中的旧景里，":"在尚未写定的图景里，")+parts.join("；")+"。";
 };
 return {
  title:en?"The Fool's Oracle":"愚者的神谕",notice,cardIds:ids,
  chapters:chapters(imageLine("past")+route.past[language],route.present[language].replace("{scene}",scene),imageLine("future")+route.future[language]),
  literaryTrace:{routeId:route.id,primaryTheme:route.primary,supportingTheme:route.support,motifIds:motifs.map(m=>m.id),chapters:route.trace,researchCommit:data.research_commit}
 };
}
