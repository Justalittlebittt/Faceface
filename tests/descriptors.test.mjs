import assert from "node:assert/strict";
import test from "node:test";
import { describeLandmarks } from "../src/descriptors.ts";

// These are synthetic geometry tests, NOT proof of real-device inference.
function sample() {
  const face = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  const set = (id, x, y) => { face[id] = { x, y }; };
  set(10,.5,.15);set(152,.5,.85);set(234,.2,.45);set(454,.8,.45);set(4,.5,.51);
  set(33,.3,.42);set(133,.43,.42);set(159,.365,.405);set(145,.365,.435);
  set(362,.57,.42);set(263,.7,.42);set(386,.635,.405);set(374,.635,.435);
  set(98,.42,.58);set(327,.58,.58);set(61,.35,.69);set(291,.65,.69);
  set(172,.29,.74);set(397,.71,.74);
  set(168,.5,.38);set(17,.5,.70);set(0,.5,.685);set(13,.5,.687);set(14,.5,.697);
  return face;
}
const image = { width: 800, height: 800 };

test("reports no-face and multiple-face states rather than guessing", () => {
  assert.equal(describeLandmarks([], image).status, "no-face");
  assert.equal(describeLandmarks([sample(), sample()], image).status, "multiple-faces");
});
test("outputs ten independently measured observations across the face", () => {
  const result = describeLandmarks([sample()], image);
  assert.equal(result.status, "ok");
  assert.deepEqual(result.descriptors.map(d => d.region), ["整体脸型", "眼部", "鼻部", "口部", "下颌", "双眼间距", "鼻部纵向", "下巴纵向", "口角走势", "唇部厚度"]);
  assert.ok(result.descriptors.every(d => d.ratio > 0 && d.text.length > 0 && d.measurement.length > 0));
});
test("repeated input is deterministic without using personality inference", () => {
  assert.deepEqual(describeLandmarks([sample()], image), describeLandmarks([sample()], image));
});
test("flags likely cropped faces", () => {
  const face = sample(); face[10] = { x:.5, y:.001 };
  assert.equal(describeLandmarks([face], image).status, "poor-quality");
});
test("flags strong left/right framing asymmetry", () => {
  const face = sample(); face[4] = { x:.83, y:.51 };
  assert.equal(describeLandmarks([face], image).status, "poor-quality");
});

test("rejects an obviously tilted head before assigning face ratio labels", () => {
  const face = sample();
  // Simulate the right eye being noticeably lower, without changing face width.
  face[362] = { x: .57, y: .55 };
  face[263] = { x: .70, y: .55 };
  assert.equal(describeLandmarks([face], image).status, "poor-quality");
});

test("rejects missing required landmark coordinates", () => {
  const face = sample();
  face[98] = { x: Number.NaN, y: .58 };
  assert.equal(describeLandmarks([face], image).status, "poor-quality");
});

test("changing observed eye and nose ratios changes the resulting descriptions", () => {
  const changed = sample();
  changed[98] = { x: .35, y: .58 };
  changed[327] = { x: .65, y: .58 };
  changed[159] = { x: .365, y: .38 };
  changed[145] = { x: .365, y: .46 };
  changed[386] = { x: .635, y: .38 };
  changed[374] = { x: .635, y: .46 };
  const original = describeLandmarks([sample()], image);
  const adjusted = describeLandmarks([changed], image);
  assert.equal(adjusted.status, "ok");
  for (const region of ["眼部", "鼻部"]) {
    assert.notEqual(original.descriptors.find(d => d.region === region).text,
      adjusted.descriptors.find(d => d.region === region).text);
  }
});

test("faces too small for meaningful pixel geometry are not labelled", () => {
  assert.equal(describeLandmarks([sample()], { width: 20, height: 20 }).status, "poor-quality");
});

test("nearly identical eye geometry on opposite sides of a provisional cutoff stays uncertain", () => {
  function eyesAtRatio(ratio) {
    const face = sample();
    const halfHeight = ratio * .13 / 2;
    for (const [upper, lower, x] of [[159, 145, .365], [386, 374, .635]]) {
      face[upper] = { x, y: .42 - halfHeight };
      face[lower] = { x, y: .42 + halfHeight };
    }
    return face;
  }
  const left = describeLandmarks([eyesAtRatio(.219)], image);
  const right = describeLandmarks([eyesAtRatio(.221)], image);
  assert.equal(left.status, "ok");
  assert.equal(right.status, "ok");
  const a = left.descriptors.find(d => d.id === "eyes.openness");
  const b = right.descriptors.find(d => d.id === "eyes.openness");
  assert.equal(a.ratio, .219);
  assert.equal(b.ratio, .221);
  assert.equal(a.text, b.text);
  assert.match(a.text, /分类边界/);
  assert.equal(a.certainty,"borderline");
  assert.equal(b.certainty,"borderline");
});

test("face-aspect labels stay uncertain across the measured single-image transform drift", () => {
  function faceAtAspect(ratio) {
    const face = sample();
    const height = ratio * .6;
    face[10] = { x: .5, y: (1 - height) / 2 };
    face[152] = { x: .5, y: (1 + height) / 2 };
    return face;
  }
  for (const ratio of [1.254, 1.306]) {
    const result = describeLandmarks([faceAtAspect(ratio)], image);
    assert.equal(result.status, "ok");
    const descriptor = result.descriptors.find(d => d.id === "face.aspect");
    assert.equal(descriptor?.certainty, "borderline");
    assert.match(descriptor?.text ?? "", /分类边界/);
  }
});

test("additional eye-gap, nose-length and chin-height fields respond independently", () => {
  const before = describeLandmarks([sample()], image);
  const face = sample();
  face[133] = { x: .40, y: .42 };
  face[362] = { x: .60, y: .42 };
  face[168] = { x: .5, y: .32 };
  face[17] = { x: .5, y: .62 };
  const after = describeLandmarks([face], image);
  assert.equal(before.status, "ok");
  assert.equal(after.status, "ok");
  for (const id of ["eyes.spacing", "nose.length", "chin.height"]) {
    const a = before.descriptors.find(d => d.id === id);
    const b = after.descriptors.find(d => d.id === id);
    assert.ok(a && b);
    assert.notEqual(a.ratio, b.ratio);
  }
});

test("newly required landmarks cannot be silently hallucinated", () => {
  const face = sample();
  face[168] = { x: Number.NaN, y: .39 };
  assert.equal(describeLandmarks([face], image).status, "poor-quality");
});

test("mouth-corner reading responds to current smile shape without changing mouth width", () => {
  const neutral=sample(), up=sample(), down=sample();
  up[0] = { x: .5, y: .72 }; up[17] = { x: .5, y: .73 };
  down[0] = { x: .5, y: .64 }; down[17] = { x: .5, y: .65 };
  const observations=[neutral,up,down].map(face => describeLandmarks([face],image));
  assert.ok(observations.every(value=>value.status==="ok"));
  const get=(x)=>x.descriptors.find(d=>d.id==="mouth.corner");
  const values=observations.map(get);
  assert.equal(values[0].text,"本次照片中口角与唇中线接近水平");
  assert.equal(values[1].text,"本次照片中双侧口角相对上扬");
  assert.equal(values[2].text,"本次照片中双侧口角相对向下");
  assert.ok(values[1].ratio>values[0].ratio&&values[0].ratio>values[2].ratio);
  assert.ok(observations.every(x=>x.descriptors.find(d=>d.id==="mouth.width").ratio===.5));
});
test("missing mouth center coordinate cannot yield an invented mouth-shape description", () => {
  const face=sample();face[0]={x:Number.NaN,y:.68};
  assert.equal(describeLandmarks([face],image).status,"poor-quality");
});

test("lip thickness is an observed ratio; smile or lip thickness can change it without inventing identity", () => {
  const narrow=sample(), full=sample();
  full[0]={x:.5,y:.668};full[13]={x:.5,y:.685};
  full[14]={x:.5,y:.692};full[17]={x:.5,y:.727};
  const a=describeLandmarks([narrow],image),b=describeLandmarks([full],image);
  assert.equal(a.status,"ok");assert.equal(b.status,"ok");
  const first=a.descriptors.find(d=>d.id==="mouth.lip");
  const second=b.descriptors.find(d=>d.id==="mouth.lip");
  assert.equal(first.usable,true);assert.equal(second.usable,true);
  assert.ok(first.ratio<second.ratio);
  assert.match(second.text,/偏丰/);
});
test("open mouth produces an explicit unusable lip descriptor, not a confident label", () => {
  const face=sample();face[13]={x:.5,y:.63};face[14]={x:.5,y:.75};
  const reading=describeLandmarks([face],image);
  assert.equal(reading.status,"ok");
  const lip=reading.descriptors.find(d=>d.id==="mouth.lip");
  assert.equal(lip.usable,false);
  assert.equal(lip.certainty,"unavailable");
  assert.match(lip.text,/暂不判断唇部厚薄/);
});
test("missing upper or lower lip contour cannot be silently filled in", () => {
  const face=sample();face[14]={x:Number.NaN,y:.7};
  assert.equal(describeLandmarks([face],image).status,"poor-quality");
});

test("M8: tiny chin ratio drift near the measured band edge remains explicitly uncertain", () => {
  const chinAt = ratio => {
    const face = sample();
    face[17] = { x:.5, y:.85-ratio*(.85-.15) };
    const analysis = describeLandmarks([face], image);
    assert.equal(analysis.status,"ok");
    return analysis.descriptors.find(d=>d.id==="chin.height");
  };
  const original=chinAt(.218), resized=chinAt(.220);
  assert.equal(original.ratio,.218);
  assert.equal(resized.ratio,.220);
  assert.equal(original.text,resized.text);
  assert.match(original.text,/实验分类边界/);
});

test("M12: real descriptor pipeline emits structured confidence instead of inferring it from Chinese text",()=>{
  const output=describeLandmarks([sample()],image);
  assert.equal(output.status,"ok");
  assert.equal(output.descriptors.length,10);
  assert.ok(output.descriptors.every(d=>["clear","borderline","unavailable"].includes(d.certainty)));
  for(const descriptor of output.descriptors){
    if(descriptor.text.includes("边界")){
      assert.equal(descriptor.certainty,"borderline",descriptor.id);
    }
  }
});

test("M12: approximate Three Sections are measured along the same real face-landmark photo axes",()=>{
  const output=describeLandmarks([sample()],image);
  assert.equal(output.status,"ok");
  assert.ok(output.threeSections);
  const parts=output.threeSections;
  assert.ok(Math.abs(parts.upper+parts.middle+parts.lower-1)<.00001);
  assert.ok(parts.upper>0&&parts.middle>0&&parts.lower>0);
  // This is not the old book's hairline-to-brow ruler; in this synthetic
  // photo, upper spans .15 -> .38, middle .38 -> .51, lower .51 -> .85.
  assert.ok(Math.abs(parts.upper-(.23/.70))<.00001);
  assert.ok(Math.abs(parts.middle-(.13/.70))<.00001);
  assert.ok(Math.abs(parts.lower-(.34/.70))<.00001);
  const invalid=sample();
  invalid[168]={x:.5,y:.11}; // an inverted upper section must not be reported
  const result=describeLandmarks([invalid],image);
  assert.equal(result.status,"ok");
  assert.equal(result.threeSections,undefined);
});
