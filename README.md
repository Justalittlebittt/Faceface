# Faceface — Traditional Face Reading, Reimagined for the Web

> **Historical milestone M16.13 (2026-11-19; not the current task):** Faceface remains a free international, mobile-first traditional Chinese physiognomy cultural website; accepted manual camera shutter, front/profile SVG outline with clockwise green readiness and user-initiated reports are unchanged. The full 1925 book consists of two fixed original PDFs / 268 scans; M16.9 OCR found 922 **lexical** shape search signals on 205 pages, not 922 verified rules. After M16.8's 35 genuine semantic role calls on noisy historical OCR yielded zero usable quote-backed research concepts, M16.13 has now **actually executed the pinned official Cangjie Stage-0 Adler SAMPLE and all five independent role extractors with the real local Qwen3 4B model** on 13 existing V5 short clean source-referenced excerpts (10 existing cards + 3 framework notes). After correcting malformed JSON by making two further genuine same-role requests, the actual CI verified **five of five roles completed and FOUR original quote-ID-bound semantic research draft concepts** referring to just THREE pre-existing historical frameworks (Five Mountains, Four Rivers, Three Sections). **These are NOT four new ancient findings or deployable face-reading rules.** The full 268-page original has NOT been semantically distilled, complete-page independently human-checked source remains 0/268, and zero new manually signed historical short ROIs were produced; no new live rules or photograph prediction claims.

**项目定位（中文）**：Faceface 是一款面向国际用户的免费、手机优先的传统面相文化解读网站。用户使用浏览器摄像头实时拍摄正脸，按需补拍可见耳部；系统将可观察的面部形态转为结构化、可读的描述，并与《麻衣相法》（历史版本有时称《麻衣神相》）及《易传·说卦》的传统取象知识关联，生成**简洁版报告**与**详细版报告**。报告包含历史相术观点、生活情境与可执行的人生启发。它不是科学人格诊断，也不是命运事实预测。

**Key experience:** live browser camera → model follows your actual face outline (no small fixed oval) → keep your face steady while a green line travels clockwise around it for 3 seconds → **tap the manual shutter** (never automatic capture) → browser-only face description → source-linked reading → user-initiated local save. Optional side-profile SVG is a visual preview only; analysis remains front-facing.

## Product decisions (approved)

- **Platform:** international website (responsive Web/PWA candidate), **not** WeChat Mini Program.
- **Camera:** use the live front-facing camera, never require gallery upload as the main flow. Ears may be captured via guided supplemental views if obscured; allow skip.
- **Privacy-by-design:** intended on-device inference and rule matching. Do not upload or retain face photos, landmarks, or reports by default. User explicitly saves their own report. Public claims must be backed by network/implementation audits; analytics and ads require separate disclosure.
- **User experience:** no personality confirmation questionnaire. Default **concise** report emphasizes traditional interpretations, practical behavior scenarios, and actionable advice. **Detailed** report exposes observations, source passages, conditions, and limits. Both free.
- **Knowledge:** build a complete, version-pinned 《麻衣相法》 source archive; use [cangjie-skill](https://github.com/kangarooking/cangjie-skill) to *assist* extraction/validation, not as a substitute for complete source preservation.
- **Interpretation:** integrate I Ching / Yijing **Eight Trigrams imagery** into relevant face-feature explanations; **no independent divination/hexagram-casting flow**. Do not invent rules such as “larger eyes mean stronger fire.”
- **Scientific boundary:** visible morphology does not establish personality, moral character, life events, or health; traditional claims must be attributed as historical beliefs. Suggestions are reflective rather than diagnostic.
- **Monetization intent:** free product supported by ads *if feasible and compliant*; no ads in camera capture; consent/privacy requirements for third-party advertising remain to be assessed.
- **Historical development status (M16.13; superseded):** [M16.13 PR #35](https://github.com/Justalittlebittt/Faceface/pull/35) / [actual pinned five-role + Adler successful CI](https://github.com/Justalittlebittt/Faceface/actions/runs/44463236836) / [first partial failed pilot](https://github.com/Justalittlebittt/Faceface/actions/runs/44461626484) / [permanent M16.13 source-bound metadata](research/M16_13_REAL_CLEAN_FIVE_EXTRACTORS_VERIFIED_PILOT.json). Exactly **13 already AI-visually original-page-checked V5 excerpts → 7 real local LLM role requests → 5 completed pinned Cangjie extractor roles + Adler small-sample → 4 draft semantic concepts from 3 ALREADY KNOWN historical framework references**. The original Cangjie role files were pinned and read; limited portions entered the 4096-context model, not the entire official method. Next: ingest genuinely new original-image-audited and locally human-attested short source ROIs into a clean private batch, classify only photograph-observable shape descriptions; no automatic rule publication or whole-book completion claim.

## Start here

The sole current task entry is [ACTIVE_HANDOFF.md](ACTIVE_HANDOFF.md). Product and acceptance requirements are governed by [product/REPORT_CONTRACT.md](product/REPORT_CONTRACT.md). All older milestones, priorities and roadmap links below are historical/reference material, not competing task instructions.

| File | What it answers |
| --- | --- |
| [docs/STATUS.md](docs/STATUS.md) | What is done, what is unverified, what is missing |
| [docs/PRODUCT.md](docs/PRODUCT.md) | End-to-end customer experience, concise/detailed report, scope |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones, prioritization, measurable acceptance gates |
| [docs/WEB_ARCHITECTURE.md](docs/WEB_ARCHITECTURE.md) | Web-first, mobile browser, camera, on-device processing |
| [docs/KNOWLEDGE_BASE.md](docs/KNOWLEDGE_BASE.md) | Full-book collection, Cangjie role, face-description ontology, matching |
| [docs/PRIVACY_AND_LAUNCH.md](docs/PRIVACY_AND_LAUNCH.md) | Privacy promises, auditable evidence, region-aware launch |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Confirmed decisions and explicitly unresolved choices |

## Run the M1 experiment locally

```bash
npm install
npm run dev
npm run build
npm test
```

The UI requests browser camera permission on a secure origin (localhost or HTTPS). The first analysis downloads version-pinned WASM and a public Google-hosted model; the input frame is processed in an in-memory canvas. The app defaults to **English with an immediate Chinese toggle**, and now shows **experimental geometric observations and a small, traceable classical-text reference section in both languages**. Original Chinese excerpts remain available alongside explicitly qualified English explanatory glosses. The ancient observations are partial/insufficient correlations, not authenticated automatic traditional face-type verdicts. See [docs/M1_IMPLEMENTATION.md](docs/M1_IMPLEMENTATION.md) for exact implementation and remaining verification.

## Historical priority (2026-11-17; superseded)

**Live HTTPS test site:** https://justalittlebittt.github.io/Faceface/ — GitHub Actions deployed the site and independently verified HTTP responses for the homepage and privacy page ([deployment and verification](https://github.com/Justalittlebittt/Faceface/actions/runs/43397158717)). **Next:** independently validate real iOS Safari and Android Chrome camera permissions, local processing, report download and privacy requests/storage using willing participants; assess real-world repeatability without uploading face photos. Expand source-checked cultural coverage in **other facial regions**, prioritizing observable conditions and original scan pages over more mouth-only vocabulary. Browser integration still uses a single public portrait and does not establish population accuracy; full-book archival continues separately.

### Repository scope

The repository contains the project's **canonical planning/handoff documents plus experimental M1 Web source code**. Legacy V0.x–V2.8 research packages are referenced by status but have not been automatically imported or declared validated. Future source-data imports require provenance and acceptance.

CI verification: [PR #4](https://github.com/Justalittlebittt/Faceface/pull/4) (first source-linked reports), [PR #5](https://github.com/Justalittlebittt/Faceface/pull/5) (HTTPS test-site pipeline; Pages now enabled), [PR #6](https://github.com/Justalittlebittt/Faceface/pull/6) (WebKit file fallback), [PR #7](https://github.com/Justalittlebittt/Faceface/pull/7) (geometry boundary stability), [PR #8](https://github.com/Justalittlebittt/Faceface/pull/8) (English-first UI, Chinese toggle), [PR #9](https://github.com/Justalittlebittt/Faceface/pull/9) (eight descriptors, conditional historical associations), [PR #10](https://github.com/Justalittlebittt/Faceface/pull/10) (mouth-corner shape and Five Mountains/Four Rivers context), [PR #11](https://github.com/Justalittlebittt/Faceface/pull/11) (lip visibility and multi-condition matches), [PR #12](https://github.com/Justalittlebittt/Faceface/pull/12) (focused cultural summary and complete evidence panel), [PR #13](https://github.com/Justalittlebittt/Faceface/pull/13) (1925 scan-verified face, nose and chin sources), [PR #14](https://github.com/Justalittlebittt/Faceface/pull/14) (14-run public-image reproducibility suite), [PR #15](https://github.com/Justalittlebittt/Faceface/pull/15) (private two-photo check), [PR #16](https://github.com/Justalittlebittt/Faceface/pull/16) (first fixed SVG camera guide), [PR #17](https://github.com/Justalittlebittt/Faceface/pull/17) (user-approved clockwise green face contour), [PR #18](https://github.com/Justalittlebittt/Faceface/pull/18) (borderline source-match safeguard plus scan-verified volume-one Three Sections photo-study; 61/61 tests, [real-model checks](https://github.com/Justalittlebittt/Faceface/actions/runs/44023255670), [HTTPS deployment](https://github.com/Justalittlebittt/Faceface/actions/runs/44023589921)).

**Historical README baseline:** 2026-11-17. Current-task entry clarified 2026-12-14.
