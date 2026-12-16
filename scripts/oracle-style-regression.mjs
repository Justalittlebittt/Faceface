// Supplemental editorial regression checks, not a substitute for human review.
export function oracleStyleFailures(chapters){
 const problems=[];
 const texts=chapters.map(c=>c.text);
 const all=texts.join("\n");
 if(/[？?]/u.test(all))problems.push("questionnaire");
 if(/你(?:可以|应该|应当|不妨|需要|须要)|请你|(?:^|[.!?]\s+)You (?:should|can|must|need to)\b/iu.test(all))problems.push("advice");
 const normalized=texts.flatMap(t=>t.split(/[。！？.!?\n]+/u).map(s=>s.trim()).filter(s=>s.length>=12));
 if(new Set(normalized).size!==normalized.length)problems.push("repeated_sentence");
 if(/牛形圆灯|牛形陶器|丝带|ox-shaped lantern|ox-shaped vessel|slender ribbon/iu.test(all))problems.push("rejected_imagery");
 if(/古卷题记：|From the old scroll:/u.test(all))problems.push("forced_epigraph");
 if(chapters.slice(1).some(c=>/古卷题记：|From the old scroll:/u.test(c.text)))problems.push("repeated_frame");
 return problems;
}
