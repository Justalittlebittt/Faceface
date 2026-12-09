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
   {id:"past",heading:en?"Echoes of the vanished years":"岁月的余烬",text:en?"Even an unfinished story has pages worth remembering. Their meaning need not be decided today.":"未写完的故事，也有值得回望的篇页。它们的意义，不必在今日定下。"},
   {id:"present",heading:en?"The flame beneath the veil":"帷幕下的心火",text:en?"The image has left some symbols hidden in mist. No character is assigned where the signs remain unclear.":"此番意象仍有一部分隐于雾中。未能看清之处，不为任何人指定性格。"},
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
 const trimSubject=(text:string)=>en?text.replace(/^(?:This fictional character|This character|The character in this story|The character)\s+/,"They "):text.replace(/^(?:此人|这个人物|这个角色)/,"");
 const continuations=supporting.map(p=>trimSubject(p[language].present));
 const present=combination?.[language].present??[first.present,...continuations.map(t=>en?t:"此外，"+(t.startsWith("他")?t:"他"+t))].join(en?" ":"");
 const title=profiles.length?(en?"The Fool's Oracle":"愚者的神谕"):first.title;
 return {title,notice:en?"A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate.":"一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。",
 cardIds:ids,chapters:[
 {id:"past",heading:en?"Echoes of the vanished years":"岁月的余烬",text:combination?.[language].past??first.past},
 {id:"present",heading:en?"The flame beneath the veil":"帷幕下的心火",text:present},
 {id:"future",heading:en?"Beyond the mist":"雾中未启之门",text:combination?.[language].future??(supporting.length?[first.future,...supporting.map(p=>p[language].future)].join(" "):first.future)}
 ]};
}
