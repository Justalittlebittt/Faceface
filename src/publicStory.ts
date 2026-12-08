import content from "./knowledge/public-story-v1.json" with { type: "json" };
import catalog from "./knowledge/maiyi-source-checked-v5.json" with { type: "json" };
import type {Language} from "./i18n.ts";
import type {CulturalLink} from "./reading.ts";
export type PublicStory = {title:string; culture:string[]; cardIds:string[]; observed:string[]; frameworkIds:string[]; uncertainty:string; recall:string; next:string};
export function buildPublicStory(links:CulturalLink[], preferred:CulturalLink[], uncertainty:string, language:Language):PublicStory{
 const en=language==="en";
 const selected:CulturalLink[]=[];
 const used=new Set<string>();
 // Richer compound conditions first; prefer different regions, then add
 // non-overlapping evidence in a region (e.g. small mouth + thin lips).
 const candidates=[...preferred,...links.filter(l=>l.status==="related-observation")];
 for(const link of candidates){
  if(selected.length>=3 || link.status!=="related-observation") continue;
  const metrics=catalog.cards.find(c=>c.id===link.cardId)?.conditions.map(c=>c.metric)??[];
  if(!metrics.length||metrics.some(m=>used.has(m)))continue;
  selected.push(link);metrics.forEach(m=>used.add(m));
 }
 const entries=selected.map(l=>content.cards.find(c=>c.id===l.cardId)).filter((c):c is typeof content.cards[number]=>!!c);
 const keys=[...new Set(entries.map(c=>c.theme))] as (keyof typeof content.themes)[];
 const chosen=content.themes[keys[0]??"whole"][language];
 const names=keys.map(k=>content.themes[k][language][0]);
 const title=names.length?names.join(en?" · ":" · "):chosen[0];
 const culture=entries.length?entries.map(c=>c[language]):[en?
 "Traditional face-reading organizes appearance into upper, middle and lower regions. The available proportions do not establish a particular historical illustrated type; we will not invent one.":
 "传统相书以面部上、中、下区域组织整体观察。本次没有足够明确的图谱形态对应，不勉强套用相型。"];
 if(entries.length>1) culture.push(en?"These are separate visual parallels, not a combined classical type or evidence of personal history.":"这些是独立的局部形态对照，并非一个已确认的组合相型，也不能说明个人经历。");
 const recall=keys.length>1? (en?"Consider these images together as cultural metaphors, then recall a real experience. ":"将这些意象作为文化比喻并读，再从真实经历出发。")+chosen[1]:chosen[1];
 return {title,culture,cardIds:entries.map(c=>c.id),observed:selected.map(l=>l.observation),frameworkIds:entries.length?[]:["MY25-FRAME-THREE-01"],uncertainty,recall,next:chosen[2]};
}
