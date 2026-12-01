# Faceface 当前交接
开发基线：M16.24 正脸首版体验与可靠性收敛（2026-12-01）。

## 核心目标
尽快上线免费、手机优先的国际面相文化体验网站。正脸拍摄→可信的照片形态描述→可追溯古籍文化对照→具体、有差异的简要/详细报告。传统相术不是科学人格、健康或命运判断；不编造个人过往。英文优先、中文可切换；人脸数据默认仅在浏览器临时处理。

## 当前状态
- 首版仅正脸；侧脸、耳部及双视角融合停止。docs/PRODUCT.md 已同步。
- 手动快门与绿色轮廓保留；拍摄提示要求自然表情、双唇轻闭，减少微笑对口角测量的干扰。
- 10项正脸几何描述、10张文化卡；简报每个主题新增“对应的形态依据”，将照片测量与古籍短语关联；界面及下载文本一致。无匹配时不编造过往。
- 单样例轻微变换中脸部长宽比最大漂移0.026；不确定区间由0.02扩大至0.03，并有边界回归测试。仅为保守防抖，不是人群校准。
- 回归测试87/87通过，TypeScript/Vite生产构建通过。M1真实MediaPipe Chromium/WebKit测试及M8稳定性测试通过（run 46584635284）；单张公开人像7种输入×两引擎，分类及古籍关联均无翻转。
- 稳定性证据（不含照片/关键点）：research/M16_22_MEDIAPIPE_SINGLE_FIXTURE_STABILITY_2026-12-01.json。
- Google官方模型卡以1700张、17地区自拍评估，跟踪模式2.62% IOD MAE、重新检测3.24%；支持其正脸自拍用途，但不证明本项目自定义比例或相术预测准确：https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MediaPipe%20Face%20Mesh%20V2.pdf
- 自动化浏览器检查未发现意外网络写入/外部请求或持久浏览器存储。真实手机摄像头、设备抓包、第三方SDK全面审计及法律审核仍未完成；详见docs/PRIVACY_AND_LAUNCH.md。
- HTTPS测试站：https://justalittlebittt.github.io/Faceface/ 。阈值版本Pages发布成功（run 46584635260）；简报依据和导出修复已部署。

## 下一项
转向真实手机摄像头验收及设备级隐私流量检查；同时继续检查自定义形态阈值的人群适用性。当前单张公开人像稳定性不等于跨人群识别精度。不要重新扩展侧脸、耳部模型或整书蒸馏。

## 按需索引
src/descriptors.ts、src/reading.ts、src/lifeReading.ts：识别和报告；src/knowledge/：已核对内容；docs/PRODUCT.md：首版范围；docs/PRIVACY_AND_LAUNCH.md：隐私验收；research/M16_22_MEDIAPIPE_SINGLE_FIXTURE_STABILITY_2026-12-01.json：单样例证据。
