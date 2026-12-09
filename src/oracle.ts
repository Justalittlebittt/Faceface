import data from "./knowledge/oracle-archetypes-v1.json" with { type: "json" };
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
 const supporting=profiles.slice(1);
 // Use distinct literary images in the central chapter, without assigning
 // a disposition to the actual photographed person.
 const present=[lead.present,...supporting.map(p=>p[language].present)].join(" ");
 const title=[lead.title,...supporting.map(p=>p[language].title)].join(" · ");
 return {title,notice:en?"A fictional oracle inspired by traditional face-reading imagery, not a reading of your actual personality or fate.":"一则取意于传统面相文化的虚构神谕，并非对你真实性格或命运的判断。",
 cardIds:profiles.map(p=>p.id),chapters:[
 {id:"past",heading:en?"Echoes of the vanished years":"岁月的余烬",text:lead.past},
 {id:"present",heading:en?"The flame beneath the veil":"帷幕下的心火",text:present},
 {id:"future",heading:en?"Beyond the mist":"雾中未启之门",text:lead.future}
 ]};
}
