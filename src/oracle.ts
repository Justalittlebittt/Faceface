import data from "./knowledge/literary-oracle-v2.json" with { type: "json" };
import type {Language} from "./i18n.ts";

type ChapterId = "past"|"present"|"future";
type SourceTrace = {theme:string;field:string;index:number;kind:string;passageIds:string[]};
export type Oracle = {
 title:string; notice:string; chapters:{id:ChapterId;heading:string;text:string}[]; cardIds:string[];
 literaryTrace?: {routeId:string;primaryTheme:string;supportingTheme:string;motifIds:string[];chapters:Record<ChapterId,SourceTrace[]>;researchCommit:string};
};
const routes=data.links.flatMap(link=>[
 {primary:link.themes[0],support:link.themes[1],link},
 {primary:link.themes[1],support:link.themes[0],link}
]);
export const literaryRouteCount=routes.length;
const chapterIds:ChapterId[]=["past","present","future"];
/** The photo selects imagery only. Route selection is independent of photo and language. */
export function buildOracle(cardIds:string[], language:Language, hasUncertainFeatures=false, storyRoute=0):Oracle {
 const en=language==="en";
 const ids=[...new Set(cardIds)].filter(id=>data.motifs.some(m=>m.id===id));
 const notice=en
  ?"A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate. Your photo supplies imagery only; the literary themes are chosen separately."
  :"一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。照片仅提供意象，文学主题独立选择。";
 const headings:Record<ChapterId,string>={past:en?"Your past · Echoes of the vanished years":"你的过去 · 岁月的余烬",present:en?"Your present · The flame beneath the veil":"你的现在 · 帷幕下的心火",future:en?"Your future · Beyond the mist":"你的未来 · 雾中未启之门"};
 const chapters=(past:string,present:string,future:string):Oracle["chapters"]=>[
  {id:"past",heading:headings.past,text:past},{id:"present",heading:headings.present,text:present},{id:"future",heading:headings.future,text:future}
 ];
 if(!ids.length)return {
  title:hasUncertainFeatures?(en?"The Veiled Page":"雾隐之页"):(en?"The Unwritten Page":"未书之页"),
  notice,cardIds:[],chapters:chapters(
   en?"Look back along the road you have travelled. Which memories matter, and which are still changing in meaning?":"回望你已经走过的路。哪些经历值得记住，哪些事情的意义仍在改变？",
   en?"I leave this page open: no particular character is assigned. You can look to your actual choices and actions for the qualities that describe you.":"此刻，我不为你指定一种性格。你可以从自己真实的选择与行为中，寻找最能描述自己的心性。",
   hasUncertainFeatures?(en?"The mist need not be forced aside. You still have the next page to write.":"不必强求雾散。下一页依然由你书写。"):(en?"You still have the next page to write.":"下一页仍由你书写。"))
 };
 const route=routes[Number.isInteger(storyRoute)&&storyRoute>=0&&storyRoute<routes.length?storyRoute:0];
 const primary=data.modules.find(m=>m.id===route.primary)!;
 const motifs=data.motifs.filter(m=>ids.includes(m.id));
 const words=motifs.map(m=>m[language]);
 const scene=en?words.length===1?words[0]:words.slice(0,-1).join(", ")+" and "+words.at(-1):words.join("、");
 // Cultural frame is separate from the fictional character. No causal link or object-to-trait mapping.
 const frame:Record<ChapterId,string>=en?{
  past:"The old scroll opens with "+scene+". ",
  present:"Amid "+scene+", a separate story unfolds. ",
  future:"Beyond "+scene+", the page is still unwritten. "
 }:{
  past:"古卷缓缓展开，浮现"+scene+"。",
  present:scene+"隐于雾中，另一段寓言展开。",
  future:scene+"渐入远处，前页尚未写定。"
 };
 const trace=(ch:ChapterId)=>[...new Map([...primary.trace[ch],...route.link.trace[ch]].map(t=>[t.theme+"/"+t.field+"/"+t.index,t])).values()];
 const compose=(ch:ChapterId)=>frame[ch]+primary[ch][language]+(en?" ":"")+route.link[ch][language];
 return {
  title:en?"The Fool's Oracle":"愚者的神谕",notice,cardIds:ids,
  chapters:chapters(compose("past"),compose("present"),compose("future")),
  literaryTrace:{routeId:route.primary+"-"+route.support,primaryTheme:route.primary,supportingTheme:route.support,motifIds:motifs.map(m=>m.id),chapters:{past:trace("past"),present:trace("present"),future:trace("future")},researchCommit:data.research_commit}
 };
}
