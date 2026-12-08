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
 // Modern reflection bridges are editorial, not a new compound ancient rule.
 const pair = (a:string,b:string)=>keys.includes(a as typeof keys[number])&&keys.includes(b as typeof keys[number]);
 let recall=chosen[1], next=chosen[2];
 if(pair("observation","expression")){
  recall=en?"Recall a conversation you actually had. What did listening reveal, and what became clearer when you spoke?":"回想一次真实的谈话：倾听让你了解了什么，开口又让哪些事情变得清楚？";
  next=en?"In your next conversation, listen to the whole point before expressing your own.":"下次重要交流，先听完整，再说出自己的重点。";
 }else if(pair("observation","foundation")){
  recall=en?"Recall an unfamiliar situation you actually encountered. What did you notice, and what support helped you move forward?":"回想一次真正遇到的陌生情境：你留意到了什么，又有哪些支持让你能够继续？";
  next=en?"For your next undertaking, identify one fact to check and one dependable resource.":"下一项计划开始前，找出一个需要核实的事实和一个可靠的支点。";
 }else if(pair("balance","longview")){
  recall=en?"Recall a real choice between commitments. How did its longer-term consequences affect the rest of your life?":"回想一次真实的取舍：它的长期影响如何改变了生活中的其他责任？";
  next=en?(keys.includes("foundation")?"Choose a practical step toward a long-term goal that also protects a dependable daily routine.":"Choose one small step toward a longer-term goal while protecting time for other priorities."):(keys.includes("foundation")?"选一个能推进长期目标、同时维持日常稳定的小行动。":"选一个推进长期目标的小行动，同时为其他重要事项留出时间。");
 }else if(selected.some(l=>l.cardId==="MY25-MOUTH-SMALL-01")&&selected.some(l=>l.cardId==="MY25-LIP-THIN-01")){
  recall=en?"Recall an aesthetic expectation you have actually encountered. Which part is useful, and which would you reconsider?":"回顾一种你真正接触过的审美观念：哪些值得保留，哪些可以重新理解？";
  next=en?"Choose a form of self-expression that does not depend on appearance.":"选择一种不依赖外貌的自我表达方式。";
 }else if(selected.some(l=>l.cardId==="MY25-MOUTH-ARC-01")&&keys.length===1){
  recall=en?"Recall a first meeting you remember. Which actual words or actions made the exchange easier?":"回想一次真实的初次见面：哪些具体言行让交流更自在？";
  next=en?"Begin your next encounter with a genuine question.":"下一次相遇，不妨从一个真诚的问题开始。";
 }
 return {title,culture,cardIds:entries.map(c=>c.id),observed:selected.map(l=>l.observation),frameworkIds:entries.length?[]:["MY25-FRAME-THREE-01"],uncertainty,recall,next};
}
