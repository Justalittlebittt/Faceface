import data from "./knowledge/oracle-archetypes-v1.json" with { type: "json" };
import type {Language} from "./i18n.ts";
export type Oracle = {title:string; notice:string; chapters:{id:"past"|"present"|"future";heading:string;text:string}[]; cardIds:string[]};
export function buildOracle(cardIds:string[],language:Language):Oracle{
 const en=language==="en";
 const profiles=cardIds.flatMap(id=>data.profiles.filter(p=>p.id===id));
 const lead=(profiles[0]??data.profiles.find(p=>p.id==="general")!)[language];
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
