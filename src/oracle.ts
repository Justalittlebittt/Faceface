import data from "./knowledge/oracle-archetypes-v1.json" with { type: "json" };
import {oracleCombinations} from "./oracle-combinations.ts";
import type {Language} from "./i18n.ts";
export type Oracle = {title:string; notice:string; chapters:{id:"past"|"present"|"future";heading:string;text:string}[]; cardIds:string[]};
export function buildOracle(cardIds:string[],language:Language, hasUncertainFeatures=false):Oracle{
 const en=language==="en";
 const profiles=cardIds.flatMap(id=>data.profiles.filter(p=>p.id===id));
 const lead=(profiles[0]??data.profiles.find(p=>p.id==="general")!)[language];
 // No unsupported character is assigned when there is no reliable cultural match.
 // Incomplete observations deserve an honest, distinct invitation rather than
 // the same reading presented as if the photograph were fully understood.
 if(!profiles.length&&hasUncertainFeatures)return {
  title:en?"The Veiled Page":"雾隐之页",
  notice:en?"A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate.":"一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。",
  cardIds:[],chapters:[
   {id:"past",heading:en?"Echoes of the vanished years":"岁月的余烬",text:en?"You may look back on pages worth remembering, even when their meaning remains open.":"你可以回望那些值得记住的篇页，它们的意义仍有待你理解。"},
   {id:"present",heading:en?"The flame beneath the veil":"帷幕下的心火",text:en?"I leave this page open for you. Some imagery remains unclear, and I will not assign you a character where it does not support one.":"我为你留下一页空白。意象尚不清晰，此处不为你指定一种性格。"},
   {id:"future",heading:en?"Beyond the mist":"雾中未启之门",text:en?"The mist need not be forced aside. Return with a clearer image if you wish; the next page remains unwritten.":"不必强求雾散。若愿再来，可换一张更清晰的照片；下一页依然未写。"}
  ]};
 // Explicitly written combinations are preferred to stitching full paragraphs.
 const ids=profiles.map(p=>p.id);
 const combination=oracleCombinations.find(c=>c.ids.length===ids.length&&c.ids.every(id=>ids.includes(id)));
 // Prefer direct textual themes when choosing the lead for other combinations.
 // Preserve the original card ID ordering for internal traceability.
 const weight=(p:typeof profiles[number])=>("basis" in p&&p.basis?.tier==="direct_character_theme")?0:("basis" in p&&p.basis?.tier==="direct_literary_theme")?1:2;
 const ordered=[...profiles].sort((a,b)=>weight(a)-weight(b));
 const first=(ordered[0]?.[language]??lead);
 const supporting=ordered.slice(1);
 const present=combination?.[language].present??[first.present,...supporting.map(p=>p[language].present)].join("\n\n");
 const title=profiles.length?(en?"The Fool's Oracle":"愚者的神谕"):first.title;
 return {title,notice:en?"A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate.":"一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。",
 cardIds:ids,chapters:[
 {id:"past",heading:en?"Echoes of the vanished years":"岁月的余烬",text:combination?.[language].past??[first.past,...supporting.map(p=>p[language].past)].join("\n\n")},
 {id:"present",heading:en?"The flame beneath the veil":"帷幕下的心火",text:present},
 {id:"future",heading:en?"Beyond the mist":"雾中未启之门",text:combination?.[language].future??(supporting.length?[first.future,...supporting.map(p=>p[language].future)].join(" "):first.future)}
 ]};
}
