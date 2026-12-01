# Faceface 当前交接
开发基线：M16.22 正脸首版质量验证（2026-12-01）。

## 核心目标
尽快上线免费、手机优先的国际面相文化体验网站。正脸拍摄→可靠的可观察形态→可追溯古籍文化对照→自然、有差异的简要/详细报告。传统相术不是科学人格、健康或命运判断；不编造个人过往。英文优先、中文可切换；人脸数据默认仅在浏览器临时处理。

## 当前状态
- 首版只保留正脸；侧脸、耳部及双视角融合停止。docs/PRODUCT.md 已同步此范围。
- 正脸10项比例、10张文化卡；条件不足时不强行匹配。无匹配简报明确说明不编造过往。
- 回归测试86/86通过；TypeScript检查与Vite生产构建成功。证据：Web checks run 46583702049；测试日志含86 pass/0 fail，产物 JS 446.93 kB（gzip 143.58 kB）。
- 首次测试发现无匹配文案遗漏“不编造”承诺，已修复，提交 d9a2dd4。
- 重用既有 .github/workflows/ci.yml；移除重复临时 verify workflow，避免双重CI。
- browser-model-smoke 已移除过时侧脸预览断言，并增加 main 推送触发；真实 MediaPipe Chromium/WebKit与单图稳定性测试运行中（run 46583828741）。
- 实验站：https://justalittlebittt.github.io/Faceface/ 。页面可访问；正式隐私网络审计、真实手机验收和线上部署版本一致性尚未完成。

## 下一项
先取得 run 46583828741 结果，分析真实 MediaPipe测量与轻微图像变换稳定性；这是单张官方样例测试，不等于跨人群准确率。修复实际问题后，再检查真实部署版本、手机摄像头和隐私数据流。不要增加侧脸、耳部模型或整书蒸馏。

## 按需索引
src/descriptors.ts、src/reading.ts、src/lifeReading.ts：识别和报告；src/knowledge/：已核对内容；docs/PRODUCT.md：首版产品范围；docs/PRIVACY_AND_LAUNCH.md：隐私验收要求。
