import assert from "node:assert/strict";
import test from "node:test";
import catalog from "../src/knowledge/maiyi-source-checked-v5.json" with { type: "json" };
import { makeReading, readingAsText, shortLifeReadingAsText } from "../src/reading.ts";

const descriptors = [
  { id: "face.aspect", region: "整体脸型", measurement: "face ratio", ratio: 1.4, text: "面部长宽比例相对均衡", caveat: "仅技术观察" },
  { id: "eyes.openness", region: "眼部", measurement: "eye ratio", ratio: .2, text: "当前眼部开合比例偏小", caveat: "表情会影响" },
  { id: "nose.width", region: "鼻部", measurement: "nose ratio", ratio: .31, text: "鼻翼横向比例处于中间区间", caveat: "角度会影响" },
  { id: "mouth.width", region: "口部", measurement: "mouth ratio", ratio: .39, text: "口部横向比例处于中间区间", caveat: "表情会影响" },
  { id: "jaw.width", region: "下颌", measurement: "jaw ratio", ratio: .71, text: "下颌与颧部宽度比例居中", caveat: "角度会影响" }
];
const ok = { status: "ok", message: "geometry data", descriptors };

test("no readings generated for absent, multiple, or low-quality faces", () => {
  for (const status of ["no-face", "multiple-faces", "poor-quality"]) {
    assert.equal(makeReading({ status, message: "retake", descriptors: [] }), null);
  }
});

test("preserves nine earlier verified cards and adds one source-checked mouth illustration", () => {
  const reading = makeReading(ok);
  assert.deepEqual(reading.sourceLinks.map(x => x.cardId),
    catalog.cards.map(c=>c.id));
  assert.deepEqual(reading.sourceLinks.map(x=>x.source.pdf_page_zero_based), catalog.cards.map(c=>c.source.pdf_page_zero_based));
  assert.ok(reading.sourceLinks.every(x => x.source.source_url.includes("commons.wikimedia.org")));
});

test("an incomplete metric never becomes a historical face-type verdict", () => {
  const reading = makeReading(ok);
  assert.deepEqual(reading.sourceLinks.filter(x=>x.status==="related-observation").map(x=>x.cardId), ["MY25-EYE-01"]);
  assert.ok(reading.sourceLinks.every(x => x.status !== "confirmed"));
  assert.match(reading.overview, /不足以判定完整的传统相型/);
});

test("no substitution of nose-wing width for classical nose bridge straightness", () => {
  const reading = makeReading(ok);
  const nose = reading.sourceLinks.find(x => x.cardId === "MY25-NOSE-01");
  assert.equal(nose.status, "insufficient");
  assert.match(nose.explanation, /不据此作出相型判断/);
});

test("report preserves observed differences without inventing personality scores", () => {
  const changed = { ...ok, descriptors: descriptors.map(x =>
    x.id === "eyes.openness" ? { ...x, text: "当前眼部开合比例偏大", ratio: .4 } : x) };
  const a = makeReading(ok), b = makeReading(changed);
  assert.notEqual(readingAsText(a), readingAsText(b));
  assert.equal(a.sourceLinks[0].historicalTerm, b.sourceLinks[0].historicalTerm);
});

test("downloadable text includes concise/detailed source and explicit limitations", () => {
  const text = readingAsText(makeReading(ok));
  assert.match(text, /简洁报告/);
  assert.match(text, /文化材料/);
  assert.match(text, /梁柱端直/);
  assert.match(text, /条件不足/);
  assert.match(text, /1925年文明书局/);
  assert.match(text, /扫描 PDF 零起页27/);
  assert.match(text, /现代几何阈值是项目实验设定/);
});

test("historical excerpts are conditionally related only when measured direction supports them", () => {
  const onlyMouth = {
    ...ok, descriptors: descriptors.map(d => d.id === "eyes.openness"
      ? { ...d, ratio: .22, text: "眼部开合比例接近实验分类边界，暂不判定偏小、居中或偏大" }
      : d.id === "mouth.width"
        ? { ...d, ratio: .53, text: "口部横向比例相对偏大" } : d)
  };
  const reading = makeReading(onlyMouth);
  assert.deepEqual(reading.sourceLinks.filter(x=>x.status==="related-observation").map(x=>x.cardId), ["MY25-MOUTH-01"]);
  assert.match(reading.sourceLinks[1].explanation, /局部相似/);
  const neither = {
    ...onlyMouth, descriptors: onlyMouth.descriptors.map(d => d.id === "mouth.width"
      ? { ...d, ratio: .43, text: "口部横向比例处于中间区间" } : d)
  };
  assert.equal(makeReading(neither).sourceLinks.filter(link => link.status === "related-observation").length, 0);
});

test("expanded narrative remains cross-region rather than repeating a fixed fate verdict", () => {
  const extended = { ...ok, descriptors: [...descriptors,
    { id:"eyes.spacing",region:"双眼间距",measurement:"inter-eye",ratio:1.01,text:"双眼内眼角间距与眼宽比例居中",caveat:"实验" },
    { id:"nose.length",region:"鼻部纵向",measurement:"nose",ratio:.21,text:"照片中鼻部纵向比例处于中间区间",caveat:"实验" },
    { id:"chin.height",region:"下巴纵向",measurement:"chin",ratio:.24,text:"照片中下巴纵向比例处于中间区间",caveat:"实验" }
  ]};
  const reading = makeReading(extended);
  assert.match(reading.patternSummary, /跨部位外观观察/);
  assert.match(reading.patternSummary, /眼部开合比例/);
  assert.match(reading.patternSummary, /鼻部纵向比例/);
  assert.match(readingAsText(reading), /下巴纵向比例/);
});

test("mouth-corner source is conditional, and no complete illustrated type is confirmed", () => {
  const curve=(ratio)=>({...ok,descriptors:[
    ...descriptors,
    {id:"mouth.corner",region:"口角走势",measurement:"corner index",ratio,
      text: ratio>.55?"本次照片中双侧口角相对上扬":"本次照片中口角与唇中线接近水平",
      caveat:"当次表情可能改变"}
  ]});
  const neutral=makeReading(curve(.51)),smiling=makeReading(curve(.62));
  assert.equal(neutral.sourceLinks[3].status,"insufficient");
  assert.equal(smiling.sourceLinks[3].status,"related-observation");
  assert.equal(smiling.sourceLinks[3].historicalTerm,"仰月口");
  assert.match(smiling.sourceLinks[3].caveat,/笑容和表情/);
  assert.doesNotMatch(readingAsText(smiling),/已确认仰月口/);
});
test("non-personal Five Mountains and Four Rivers notes remain source-traceable in both languages", () => {
  const zh=makeReading(ok,"zh"),en=makeReading(ok,"en");
  assert.deepEqual(zh.frameworkNotes.map(x=>x.id),
    ["MY25-FRAME-MOUNTAINS-01","MY25-FRAME-RIVERS-01","MY25-FRAME-THREE-01"]);
  assert.deepEqual(zh.frameworkNotes.map(x=>x.source.pdf_page_zero_based),[27,28,35]);
  assert.deepEqual(en.frameworkNotes.map(x=>x.id),zh.frameworkNotes.map(x=>x.id));
  assert.match(readingAsText(zh),/古籍取象背景/);
  assert.match(readingAsText(zh),/鼻為濟/);
  assert.match(readingAsText(en,"en"),/HISTORICAL SYSTEM/);
  assert.match(readingAsText(en,"en"),/Four Rivers/);
  assert.match(readingAsText(en,"en"),/vol\. 1|卷一/);
});

test("ox-mouth source only relates when BOTH width and reliable lip thickness agree", () => {
  const shape=(width,lip,usable=true)=>({...ok,descriptors:[
    ...descriptors.map(d=>d.id==="mouth.width"?{...d,ratio:width,text:"口部横向比例相对偏大"}:d),
    {id:"mouth.lip",region:"唇部厚度",measurement:"lip height / mouth width",ratio:lip,
      text:usable?"本次照片中唇部可见厚度相对偏丰":"照片中嘴唇有明显张开，暂不判断唇部厚薄",usable,caveat:"当次照片"}
  ]});
  const final=(x)=>makeReading(x).sourceLinks.find(link=>link.cardId==="MY25-MOUTH-OX-01");
  assert.equal(final(shape(.53,.15)).status,"related-observation");
  assert.equal(final(shape(.43,.15)).status,"insufficient");
  assert.equal(final(shape(.53,.06)).status,"insufficient");
  assert.equal(final(shape(.53,.15,false)).status,"insufficient");
  const matched=final(shape(.53,.15));
  assert.match(matched.observation,/口部横向比例/);
  assert.match(matched.observation,/唇部可见厚度/);
  assert.match(matched.historicalView,/传统说法/);
  assert.doesNotMatch(matched.historicalView,/你.*富/);
});

test("ox-eye illustration has a separate eye-opening condition", () => {
  const large={...ok,descriptors:descriptors.map(d=>d.id==="eyes.openness"
    ? {...d,ratio:.38,text:"当前眼部开合比例偏大"}:d)};
  const ox=makeReading(large).sourceLinks.find(link=>link.cardId==="MY25-EYE-OX-01");
  assert.equal(ox.status,"related-observation");
  assert.match(ox.historicalView,/历史的象形比喻/);
  const borderline={...ok,descriptors:descriptors.map(d=>d.id==="eyes.openness"
    ? {...d,ratio:.329,text:"眼部开合比例接近实验分类边界"}:d)};
  assert.equal(makeReading(borderline).sourceLinks.find(x=>x.cardId==="MY25-EYE-OX-01").status,"insufficient");
});

test("missing or unusable metrics never trigger composite historical labels", () => {
  const bare={...ok,descriptors:descriptors.filter(x=>x.id!=="mouth.width")};
  const reading=makeReading(bare);
  assert.equal(reading.sourceLinks.find(x=>x.cardId==="MY25-MOUTH-OX-01").status,"insufficient");
  assert.equal(reading.sourceLinks.find(x=>x.cardId==="MY25-NOSE-01").status,"insufficient");
  assert.match(readingAsText(reading),/卷二/);
});

test("historic interpretation remains attributed culture rather than predicting user wealth", () => {
  const src=makeReading(ok);
  assert.equal(src.sourceLinks.length,catalog.cards.length);
  const en=readingAsText(makeReading(ok,"en"),"en");
  assert.match(en,/What the historic text says/);
  assert.match(en,/Original wording: 牛口/);
  assert.match(en,/PDF zero-based page 87/);
  const zh=readingAsText(src);
  assert.match(zh,/古籍文化解读（非现实预测）/);
  assert.match(zh,/吉祥寓意/);
});

test("short report prioritizes composite evidence and diverse face regions", () => {
  const d=[
    ...descriptors.map(item => item.id === "mouth.width"
      ? {...item,ratio:.54,text:"口部横向比例相对偏大"} : item),
    {id:"mouth.corner",region:"口角走势",measurement:"corner",ratio:.60,text:"本次照片中双侧口角相对上扬",caveat:"表达影响"},
    {id:"mouth.lip",region:"唇部厚度",measurement:"lip",ratio:.16,text:"本次照片中唇部可见厚度相对偏丰",usable:true,caveat:"表情影响"}
  ];
  const reading=makeReading({...ok,descriptors:d});
  assert.ok(reading.sourceLinks.filter(item=>item.status==="related-observation").length >= 4);
  assert.deepEqual(reading.featuredLinks.map(item=>item.cardId),
    ["MY25-MOUTH-OX-01","MY25-EYE-01"]);
  assert.equal(new Set(reading.featuredLinks.map(item=>item.organ)).size,2);
  assert.equal(reading.featuredLinks[0].conditionCount,2);
  assert.equal(reading.briefInsights.length,2);
  assert.match(reading.briefInsights[0],/牛口/);
  assert.match(reading.briefInsights[1],/或細長/);
});

test("no-match report stays useful without manufacturing ancient classifications", () => {
  const withoutMatches={...ok,descriptors:descriptors.map(d => {
    if(d.id==="eyes.openness")return {...d,ratio:.25,text:"当前眼部开合比例居中"};
    return d;
  })};
  const reading=makeReading(withoutMatches);
  assert.equal(reading.featuredLinks.length,0);
  assert.equal(reading.briefInsights.length,1);
  assert.match(reading.briefInsights[0],/不勉强套用传统相型/);
  assert.equal(reading.sourceLinks.length,catalog.cards.length);
  const asText=readingAsText(reading);
  assert.match(asText,/详细版：全部面部形态观察/);
  assert.match(asText,/条件不足/);
});

test("download export has a genuinely short narrative before detailed measurements", () => {
  const bilingual=["zh","en"];
  for(const lang of bilingual){
    const reading=makeReading(ok,lang);
    const exported=readingAsText(reading,lang);
    const detailedStart=lang==="en"?"DETAILED OBSERVATIONS":"【详细版：全部面部形态观察";
    const start=lang==="en"?"SHORT REPORT":"【简洁报告】";
    const short=exported.split(start)[1].split(detailedStart)[0];
    assert.ok(short.length>30);
    assert.equal((short.match(/face ratio/g)||[]).length,0);
    assert.ok(!short.includes("jaw ratio"));
    assert.equal(reading.featuredLinks.length,1);
    assert.ok(exported.includes("牛口")); // source archive is always traceable
    assert.ok(exported.includes(reading.evidenceNotice));
  }
});

test("bilingual highlights identify identical evidence and remain limited to two", () => {
  const zh=makeReading(ok,"zh");
  const en=makeReading(ok,"en");
  assert.deepEqual(zh.featuredLinks.map(x=>x.cardId),en.featuredLinks.map(x=>x.cardId));
  assert.deepEqual(zh.featuredLinks.map(x=>x.status),en.featuredLinks.map(x=>x.status));
  assert.match(en.briefInsights[0],/Only a photographic resemblance/);
  assert.ok(zh.featuredLinks.length<=2);
});

test("three verified face, nose and chin source cards use distinct scan pages", () => {
  const reading=makeReading(ok);
  const expected={
    "MY25-FACE-ROUND-01":{page:52,volume:"卷二",phrase:"面圓光澤"},
    "MY25-NOSE-LONG-01":{page:76,volume:"卷二",phrase:"鼻長有壽"},
    "MY25-CHIN-WIDE-01":{page:34,volume:"卷一",phrase:"頦為地，欲方而闊"}
  };
  for(const [id,exp] of Object.entries(expected)){
    const link=reading.sourceLinks.find(x=>x.cardId===id);
    assert.ok(link,id);
    assert.equal(link.source.pdf_page_zero_based,exp.page);
    assert.equal(link.source.volume,exp.volume);
    assert.equal(link.historicalTerm,exp.phrase);
    assert.equal(link.status,"insufficient");
    assert.match(link.source.source_url,/commons.wikimedia.org/);
  }
});

test("face, nose and chin can become partial cultural references from actual corresponding metrics", () => {
  const observed=[
    ...descriptors.map(d =>
      d.id==="face.aspect"?{...d,ratio:1.22,text:"面部轮廓在画面中相对偏宽"}:
      d.id==="jaw.width"?{...d,ratio:.83,text:"下颌相对颧部偏宽"}:d),
    {id:"nose.length",region:"鼻部纵向",measurement:"nose / face",ratio:.28,
      text:"照片中鼻部纵向比例相对偏长",caveat:"实验阈值"}
  ];
  const zh=makeReading({...ok,descriptors:observed},"zh");
  const en=makeReading({...ok,descriptors:observed},"en");
  for(const id of ["MY25-FACE-ROUND-01","MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"]){
    assert.equal(zh.sourceLinks.find(x=>x.cardId===id)?.status,"related-observation",id);
    assert.equal(en.sourceLinks.find(x=>x.cardId===id)?.status,"related-observation",id);
  }
  // Underrepresented regions enter the two-slot short view instead of
  // being pushed out by a single existing eye or mouth card.
  assert.deepEqual(zh.featuredLinks.map(x=>x.cardId),["MY25-FACE-ROUND-01","MY25-NOSE-LONG-01"]);
  assert.deepEqual(zh.featuredLinks.map(x=>x.cardId),en.featuredLinks.map(x=>x.cardId));
  assert.match(zh.briefInsights.join(" "),/论面|鼻長|相鼻/);
  assert.match(readingAsText(en,"en"),/PDF zero-based page 52/);
  assert.match(readingAsText(en,"en"),/PDF zero-based page 34/);
});

test("modern proportion near a boundary cannot trigger a new ancient type", () => {
  const observed=[
    ...descriptors.map(d =>
      d.id==="face.aspect"?{...d,ratio:1.26}:d.id==="jaw.width"?{...d,ratio:.785}:d),
    {id:"nose.length",region:"鼻部纵向",measurement:"nose",ratio:.255,text:"鼻部纵向比例接近实验分类边界",caveat:"实验"}
  ];
  const reading=makeReading({...ok,descriptors:observed});
  for(const id of ["MY25-FACE-ROUND-01","MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"]){
    assert.equal(reading.sourceLinks.find(x=>x.cardId===id)?.status,"insufficient",id);
  }
  assert.equal(reading.sourceLinks.find(x=>x.cardId==="MY25-NOSE-01").status,"insufficient");
});

test("the nasal length reference never substitutes for nasal bridge straightness", () => {
  const observed=[...descriptors,{id:"nose.length",region:"鼻部纵向",measurement:"nose",ratio:.30,text:"照片中鼻部纵向比例相对偏长",caveat:"实验"}];
  const reading=makeReading({...ok,descriptors:observed});
  assert.equal(reading.sourceLinks.find(x=>x.cardId==="MY25-NOSE-LONG-01").status,"related-observation");
  assert.equal(reading.sourceLinks.find(x=>x.cardId==="MY25-NOSE-01").status,"insufficient");
  assert.match(reading.sourceLinks.find(x=>x.cardId==="MY25-NOSE-LONG-01").historicalView,/不是对本人的健康或寿命预测/);
});

test("M12: reported borderline or unavailable metrics must NEVER trigger historical-source associations", () => {
  // These ratios cross the old historical card cutoffs, but the actual
  // photo classification considers them too close to experimental bands.
  const observed=[
    ...descriptors.map(d => d.id==="eyes.openness"
      ? {...d,ratio:.203,certainty:"borderline",text:"眼部开合比例接近实验分类边界"}
      : d.id==="mouth.width"
      ? {...d,ratio:.497,certainty:"borderline",text:"口部横向比例接近实验分类边界"}
      : d),
    {id:"nose.length",region:"鼻部纵向",ratio:.256,measurement:"nose",
      text:"鼻部纵向比例接近实验分类边界",caveat:"实验",certainty:"borderline"},
    {id:"jaw.width",region:"下颌",ratio:.787,measurement:"jaw",
      text:"下颌与颧部宽度比例接近实验分类边界",caveat:"实验",certainty:"borderline"},
    {id:"mouth.lip",region:"唇部厚度",ratio:.16,measurement:"lip",
      text:"本次照片中唇部可见厚度相对偏丰",caveat:"实验",certainty:"clear",usable:true}
  ];
  const input={...ok,descriptors:observed};
  for(const lang of ["zh","en"]){
    const reading=makeReading(input,lang);
    for(const id of ["MY25-EYE-01","MY25-MOUTH-01","MY25-MOUTH-OX-01",
                      "MY25-NOSE-LONG-01","MY25-CHIN-WIDE-01"]){
      const link=reading.sourceLinks.find(x=>x.cardId===id);
      assert.equal(link.status,"insufficient",id+" "+lang);
      assert.match(link.explanation,lang==="en"?/near a provisional boundary/:/实验分类边界/);
    }
  }
  const confident=input.descriptors.map(d => d.certainty==="borderline"
    ? {...d,certainty:"clear"}:d);
  const allowed=makeReading({...ok,descriptors:confident});
  assert.equal(allowed.sourceLinks.find(x=>x.cardId==="MY25-MOUTH-01").status,"related-observation");
  assert.equal(allowed.sourceLinks.find(x=>x.cardId==="MY25-NOSE-LONG-01").status,"related-observation");
});

test("M12: source-checked Three Sections adds a photo-specific, not fate-predicting cultural note",()=>{
  const input={...ok,threeSections:{upper:.30,middle:.28,lower:.42}};
  const zh=makeReading(input,"zh");
  const en=makeReading(input,"en");
  assert.equal(zh.frameworkNotes.length,3);
  assert.equal(zh.frameworkNotes[2].quote,"面上三停仔細看");
  assert.equal(zh.frameworkNotes[2].source.pdf_page_zero_based,35);
  assert.ok(zh.threeSections);
  assert.deepEqual(zh.threeSections.parts.map(x=>x.percent),[30,28,42]);
  assert.equal(zh.threeSections.source.pdf_page_zero_based,35);
  assert.match(zh.threeSections.summary,/下段.*相对更长/);
  assert.match(zh.threeSections.caveat,/不是真正发际线/);
  assert.match(en.threeSections.summary,/lower portion looks relatively longer/i);
  assert.match(en.threeSections.caveat,/not the real hairline/i);
  assert.match(readingAsText(zh),/PDF零起页35/);
  assert.match(readingAsText(en,"en"),/PDF zero-based page 35/);
  assert.doesNotMatch(zh.threeSections.summary,/富贵|贫贱|寿命/);
  assert.equal(makeReading(ok).threeSections,null);
});


test("M14: source-backed reading combines two DIFFERENT regions without inventing a compound face type", () => {
  const input={...ok,descriptors:descriptors.map(d =>
    d.id==="mouth.width" ? {...d,ratio:.53,text:"口部横向比例相对偏大",certainty:"clear"} : d)};
  const zh=makeReading(input,"zh"),en=makeReading(input,"en");
  assert.deepEqual(zh.featuredLinks.map(x=>x.cardId),["MY25-EYE-01","MY25-MOUTH-01"]);
  assert.deepEqual(en.featuredLinks.map(x=>x.cardId),zh.featuredLinks.map(x=>x.cardId));
  assert.ok(zh.crossRegionStudy);
  assert.match(zh.crossRegionStudy.narrative,/或細長/);
  assert.match(zh.crossRegionStudy.narrative,/口須方大/);
  assert.match(zh.crossRegionStudy.narrative,/独立作局部文化对照/);
  assert.match(zh.crossRegionStudy.narrative,/尚无依据合成为一个古籍相型/);
  assert.match(en.crossRegionStudy.narrative,/independent terms/i);
  assert.match(en.crossRegionStudy.narrative,/not been verified as a single classical type/i);
  assert.match(readingAsText(zh),/跨部位古籍文化并读/);
  assert.match(readingAsText(en,"en"),/Reading across two facial regions/);
  assert.equal(zh.featuredLinks[0].source.pdf_page_zero_based,27);
  assert.equal(zh.featuredLinks[1].source.pdf_page_zero_based,27);
});

test("M14: one region or no matched source does not fabricate cross-region classical readings",()=>{
  assert.equal(makeReading(ok).crossRegionStudy,null);
  const neutral={...ok,descriptors:descriptors.map(d=>
    d.id==="eyes.openness" ? {...d,ratio:.24,text:"眼部开合比例居中"}:d)};
  assert.equal(makeReading(neutral).crossRegionStudy,null);
  const sameOrgan={...ok,descriptors:[
    ...descriptors.map(d=>d.id==="mouth.width"?{...d,ratio:.55,text:"口部横向比例偏大"}:
      d.id==="eyes.openness"?{...d,ratio:.26,text:"眼部开合比例居中"}:d),
    {id:"mouth.corner",region:"口角",ratio:.62,measurement:"corner",text:"双侧口角上扬",caveat:"expression",certainty:"clear"}
  ]};
  assert.equal(makeReading(sameOrgan).crossRegionStudy,null);
});

test("M14: borderline and unavailable metrics never enter the across-face summary or source synthesis",()=>{
  const input={...ok,descriptors:descriptors.map(d=>
    d.id==="eyes.openness" ? {...d,certainty:"borderline",text:"眼部开合比例接近实验分类边界"}:
    d.id==="mouth.width" ? {...d,certainty:"unavailable",usable:false,text:"口部不可测"}:
    d.id==="face.aspect" ? {...d,certainty:"clear"}:d)};
  const reading=makeReading(input);
  assert.doesNotMatch(reading.patternSummary,/眼部开合比例接近实验分类边界|口部不可测/);
  assert.match(reading.patternSummary,/面部长宽比例相对均衡/);
  assert.equal(reading.featuredLinks.length,0);
  assert.equal(reading.crossRegionStudy,null);
  const allUnusable={...input,descriptors:input.descriptors.map(d=>({...d,certainty:"unavailable",usable:false}))};
  assert.match(makeReading(allUnusable).patternSummary,/缺少足够可用/);
});


test("M15: archived catfish-mouth phrase requires BOTH clear broad width AND lowered mouth-corner directions", () => {
  const mouth=(width,corner,widthCertainty="clear",cornerCertainty="clear",usable=true)=>({
    ...ok,descriptors:[
      ...descriptors.map(d => d.id==="mouth.width"
        ? {...d,ratio:width,certainty:widthCertainty,text:"口部横向比例相对偏大",usable}
        : d),
      {id:"mouth.corner",region:"口角走势",measurement:"photo corner ratio",ratio:corner,
        certainty:cornerCertainty,usable:true,caveat:"本次照片",text:"本次照片中双侧口角相对向下"}
    ]
  });
  const get=(a,lang="zh")=>makeReading(a,lang).sourceLinks.find(x=>x.cardId==="MY25-MOUTH-CATFISH-01");
  const hit=get(mouth(.54,.41));
  assert.equal(hit.status,"related-observation");
  assert.equal(hit.conditionCount,2);
  assert.equal(hit.source.pdf_page_zero_based,89);
  assert.equal(hit.source.volume,"卷二");
  assert.equal(hit.historicalTerm,"鮎魚口闊角低尖");
  assert.match(hit.observation,/口部横向比例/);
  assert.match(hit.observation,/口角/);
  assert.match(hit.caveat,/不能证明全部条件/);
  assert.match(hit.historicalView,/旧式贬抑说法/);
  assert.equal(get(mouth(.46,.41)).status,"insufficient");
  assert.equal(get(mouth(.54,.50)).status,"insufficient");
  assert.equal(get(mouth(.54,.41,"borderline")).status,"insufficient");
  assert.equal(get(mouth(.54,.41,"clear","borderline")).status,"insufficient");
  assert.equal(get(mouth(.54,.41,"clear","clear",false)).status,"insufficient");
  const en=get(mouth(.54,.41),"en");
  assert.equal(en.status,"related-observation");
  assert.match(en.historicalGloss,/broad opening and lowered corners/);
  assert.match(en.historicalView,/not a judgment about the person/);
  assert.match(readingAsText(makeReading(mouth(.54,.41)),"zh"),/扫描 PDF 零起页89/);
  assert.match(readingAsText(makeReading(mouth(.54,.41),"en"),"en"),/PDF zero-based page 89/);
});

test("M15: new mouth-source must not be inferred from upturned corners or treated as confirmed",()=>{
  const adjusted={...ok,descriptors:[...descriptors.map(d=>d.id==="mouth.width"
    ? {...d,ratio:.54,text:"口部横向比例相对偏大",certainty:"clear"}:d),
    {id:"mouth.corner",region:"口角",measurement:"corner",ratio:.62,
      text:"本次照片中双侧口角相对上扬",certainty:"clear",caveat:"expression"}]};
  const report=makeReading(adjusted);
  assert.equal(report.sourceLinks.find(x=>x.cardId==="MY25-MOUTH-CATFISH-01").status,"insufficient");
  assert.equal(report.sourceLinks.find(x=>x.cardId==="MY25-MOUTH-ARC-01").status,"related-observation");
  assert.ok(report.sourceLinks.every(link=>link.status!=="confirmed"));
});


test("modern story prompts are clearly separated from old text and face-based claims", () => {
  const en = makeReading(ok, "en");
  const zh = makeReading(ok, "zh");
  assert.ok(en.modernReflections.length > 0);
  assert.deepEqual(en.modernReflections.map(x => x.sourceCardId),
    en.featuredLinks.map(x => x.cardId));
  assert.deepEqual(en.modernReflections.map(x => x.sourceCardId),
    zh.modernReflections.map(x => x.sourceCardId));
  assert.ok(en.modernReflections.every(x =>
    x.provenance === "modern-editorial-reflection" &&
    x.question.endsWith("?") &&
    x.scene.length > 40));
  const exported = readingAsText(en, "en");
  assert.match(exported, /MODERN REFLECTIONS/);
  assert.match(exported, /not translated ancient advice or a facial personality assessment/i);
  assert.match(readingAsText(zh), /现代生活情境与反思/);
  assert.match(readingAsText(zh), /不是根据外貌得出的人格判断/);
});

test("no source overlap means no forced personality reflection or stock flattering verdict", () => {
  const noSource = { ...ok, descriptors: descriptors.map(d =>
    d.id === "eyes.openness" ? { ...d, ratio: 0.25, text: "Eye opening is near the middle" } : d) };
  const en = makeReading(noSource, "en");
  assert.equal(en.featuredLinks.length, 0);
  assert.deepEqual(en.modernReflections, []);
  assert.doesNotMatch(readingAsText(en, "en"), /You are (naturally|definitely|always)/);
});

test("different eligible source shapes produce different editorial scenes, not a fixed reading", () => {
  const modified = { ...ok, descriptors: [
    ...descriptors.map(d => d.id === "eyes.openness"
      ? { ...d, ratio: .25, text: "Eye opening in middle range" }
      : d.id === "mouth.width"
        ? { ...d, ratio: .54, text: "Relatively wide mouth" }
        : d)
  ] };
  const a = makeReading(ok, "en"), b = makeReading(modified, "en");
  assert.notDeepEqual(a.modernReflections.map(x => x.sourceCardId),
    b.modernReflections.map(x => x.sourceCardId));
  assert.ok(b.modernReflections.some(x => x.question.includes("understood")));
});


test("each displayed modern story offers one bounded action and a traceable original classical source", () => {
  for (const language of ["en", "zh"]) {
    const reading = makeReading(ok, language);
    for (const item of reading.modernReflections) {
      const link = reading.featuredLinks.find(link => link.cardId === item.sourceCardId);
      assert.ok(link);
      assert.equal(link.status, "related-observation");
      assert.ok(link.source.source_url.includes("commons.wikimedia.org"));
      assert.ok(item.practice.length >= 18);
      assert.ok(item.scene.length >= 35);
      assert.equal(item.provenance, "modern-editorial-reflection");
    }
    const exportText = readingAsText(reading, language);
    assert.ok(exportText.includes(reading.modernReflections[0].practice));
    assert.ok(exportText.includes(language === "en"
      ? "One small thing to try:" : "一个可以试试的小行动："));
  }
});

test("historical shape notes are never reclassified as scan-backed personality diagnoses", () => {
  const reading = makeReading(ok, "en");
  const exported = readingAsText(reading, "en");
  assert.match(exported, /not translated ancient advice or a facial personality assessment/i);
  assert.doesNotMatch(exported, /your eyes mean you are|your mouth proves you are|your face reveals your personality/i);
  assert.ok(reading.sourceLinks.every(link => link.status !== "confirmed"));
});

test("concise life reading is separated from detailed book citations and source diagnostics", () => {
  for (const lang of ["en","zh"]) {
    const reading=makeReading(ok,lang);
    const brief=shortLifeReadingAsText(reading,lang);
    assert.equal(reading.lifeNarratives.length, reading.featuredLinks.length);
    assert.equal(reading.oracle.chapters.length,3);
    assert.ok(reading.oracle.chapters.every(c=>brief.includes(c.text)));
    assert.ok(brief.includes(reading.oracle.title));
    assert.doesNotMatch(brief,/OBSERVED BASIS|对应的形态依据|PHOTO DETAILS|照片局部观察/);
    for (const item of reading.lifeNarratives) {
      const evidence = reading.featuredLinks.find(link => link.cardId === item.sourceCardId);
      assert.ok(evidence);
      assert.ok(reading.oracle.cardIds.includes(evidence.cardId));
    }
    assert.doesNotMatch(brief, /source_url|Wenming Press|PDF zero-based page|扫描 PDF 零起页|原书位置|出典|《麻衣相法》/);
    const detailed=readingAsText(reading,lang);
    assert.match(detailed, lang==="en" ? /Original scan/ : /原始文件/);
  }
});

test("past and future interpretations are explicitly uncertain and never claim verification", () => {
  for (const lang of ["en","zh"]) {
    const reading=makeReading(ok,lang);
    for (const item of reading.lifeNarratives) {
      assert.equal(item.attribution,"speculative-modern-reading");
      assert.ok(reading.featuredLinks.some(link=>link.cardId===item.sourceCardId));
      assert.ok(item.temperament.length>30);
      assert.ok(item.retrospective.length>35);
      assert.ok(item.outlook.length>15);
    }
    const text=shortLifeReadingAsText(reading,lang);
    assert.doesNotMatch(text,/We know you|It is proven|You definitely experienced|我们证明了|你一定经历过/);
    assert.match(text,lang==="en" ? /not a reading of your actual personality/i : /并非对你真实性格/);
  }
});

test("no matching photographed shape produces no fabricated historical personal past", () => {
  const noSource={...ok,descriptors:descriptors.map(d=>
    d.id==="eyes.openness"?{...d,ratio:.25,text:"middle eye opening"}:d)};
  const reading=makeReading(noSource,"en");
  assert.equal(reading.featuredLinks.length,0);
  assert.equal(reading.lifeNarratives.length,0);
  const short=shortLifeReadingAsText(reading,"en");
  assert.match(short,/Your nature is not judged or named by an empty sheet/i);
  assert.doesNotMatch(short,/LOOKING BACK \(POSSIBILITY\)/);
});


test("only real source-checked classical outcome wording appears in detailed edition", () => {
  for (const lang of ["en","zh"]) {
    const reading=makeReading(ok,lang);
    assert.deepEqual(reading.classicalLifeOutcomes.map(x=>x.historicalQuote),
      ["鼻長有壽","平生衣祿更昌隆"]);
    assert.equal(reading.classicalLifeOutcomes.length,2);
    for (const record of reading.classicalLifeOutcomes) {
      assert.ok(reading.sourceLinks.some(x=>x.cardId===record.sourceCardId));
      assert.equal(record.appliesToUserAsFact,false);
      assert.equal(record.isVerifiedFuturePrediction,false);
      assert.match(record.source.source_url,/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.ok([76,87].includes(record.source.pdf_page_zero_based));
    }
    const brief=shortLifeReadingAsText(reading,lang);
    for (const quote of ["鼻長有壽","平生衣祿更昌隆"]) {
      assert.ok(!brief.includes(quote),"brief must not show ancient quote");
      assert.ok(readingAsText(reading,lang).includes(quote),"details cite original wording");
    }
    assert.match(readingAsText(reading,lang),lang==="en"
      ? /DIRECT HISTORICAL LIFE-OUTCOME STATEMENTS/ : /原书记载的生平断语/);
  }
});

test("historical outcomes remain archived even when photo does not match their shape", () => {
  const reading=makeReading(ok,"en");
  const nose=reading.classicalLifeOutcomes.find(x=>x.historicalQuote==="鼻長有壽");
  const ox=reading.classicalLifeOutcomes.find(x=>x.historicalQuote==="平生衣祿更昌隆");
  assert.equal(nose?.sourceCardMatchStatus,"insufficient");
  assert.equal(ox?.sourceCardMatchStatus,"insufficient");
  assert.ok(readingAsText(reading,"en").includes("do not apply the historical claim"));
  assert.ok(!shortLifeReadingAsText(reading,"en").includes("longevity"));
});

test("public optional reflection has a general fallback without inventing a match",()=>{
 const neutral={...ok,descriptors:descriptors.map(d=>({...d,usable:false}))};
 for(const lang of ["zh","en"]){const r=makeReading(neutral,lang);assert.equal(r.lifeNarratives.length,0);assert.equal(r.culturalPrompts.length,1);assert.equal(r.culturalPrompts[0].kind,"general-reflection");assert.ok(shortLifeReadingAsText(r,lang).includes(r.oracle.chapters[0].text));}
});
test("matched optional reflection remains cultural rather than a personal claim",()=>{
 const r=makeReading(ok,"en");assert.ok(r.culturalPrompts.length);assert.ok(r.culturalPrompts.every(p=>p.kind==="matched-symbolism"));assert.equal(new Set(r.culturalPrompts.map(p=>p.topicId)).size,r.culturalPrompts.length);
});
