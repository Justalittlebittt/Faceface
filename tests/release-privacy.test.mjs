import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("production pages restrict resource destinations and referrers",()=>{
 const html=readFileSync("index.html","utf8");
 const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
 assert.ok(csp);
 assert.match(csp,/default-src 'self'/);
 assert.match(csp,/object-src 'none'/);
 assert.match(csp,/form-action 'none'/);
 assert.match(csp,/connect-src 'self' https:\/\/cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@1\.2\.3\/wasm\/ https:\/\/storage\.googleapis\.com\/mediapipe-models\/face_landmarker\/face_landmarker\/float16\/1\/face_landmarker\.task;/);
 assert.ok(!csp.includes("'unsafe-eval'"));
 for(const file of ["index.html","public/privacy.html"]) assert.match(readFileSync(file,"utf8"),/name="referrer" content="no-referrer"/);
});
