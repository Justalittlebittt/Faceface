import pilot from "./knowledge/narrative-pilot-v1.json" with { type: "json" };
import type {Language} from "./i18n.ts";
type ChapterId = "past"|"present"|"future";
type SourceTrace = {theme:string;field:string;index:number;kind:string;passageIds:string[]};
export type Oracle = {
 title:string; notice:string; chapters:{id:ChapterId;heading:string;text:string}[]; cardIds:string[];
 literaryTrace?: {routeId:string;primaryTheme:string;supportingTheme:string|null;motifIds:string[];chapters:Record<ChapterId,SourceTrace[]>;researchCommit:string};
};
// User-approved migration lock: one fictional story until the user approves actual exports.
export const literaryRouteCount=1;
const chapterIds:ChapterId[]=["past","present","future"];
export function buildOracle(cardIds:string[], language:Language, hasUncertainFeatures=false, _storyRoute=0):Oracle {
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
 const story=pilot.story;
 const motifs=pilot.motifs.filter(m=>ids.includes(m.id));
 // One optional cultural epigraph, never a scene or personality selector.
 const words=motifs.map(m=>m[language]);
 const caption=en?words.join(" · "):words.join("、");
 const epigraph=en?"From the old scroll: "+caption+".\n\n":"古卷题记："+caption+"。\n\n";
 return {
  title:en?"The Fool's Oracle":"愚者的神谕",notice,cardIds:ids,
  chapters:chapters({past:epigraph+story.beats.past.text[language],present:story.beats.present.text[language],future:story.beats.future.text[language]}),
  literaryTrace:{routeId:story.id,primaryTheme:story.primaryTheme,supportingTheme:null,motifIds:motifs.map(m=>m.id),chapters:{past:story.beats.past.trace,present:story.beats.present.trace,future:story.beats.future.trace},researchCommit:pilot.research_commit}
 };
}
