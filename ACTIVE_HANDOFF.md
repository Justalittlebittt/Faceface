# Faceface 当前交接
开发基线：M16.24 正脸体验与可靠性收敛（2026-12-01）。

## 核心目标
尽快上线免费、手机优先的国际面相文化体验网站。正脸拍摄→可信的照片形态描述→可追溯的古籍文化对照→具体、有差异的简要/详细报告。传统相术不是科学人格、健康或命运判断；不编造个人过往。英文优先、中文可切换；人脸数据默认只在浏览器临时处理。

## 当前状态
- 首版只支持正脸；侧脸、耳部及双视角融合停止。docs/PRODUCT.md 已同步。
- 手动快门与绿色轮廓保留；拍摄提示要求自然表情、双唇轻闭，减少口角指标受微笑干扰。
- 10项正脸几何描述、10张文化卡；简报每个主题增加“对应的形态依据”，将实际测量与古籍短语直接关联；无匹配时明确不编造过往。界面与下载文本保持一致。
- 依据单张公开人像在两浏览器下的轻微变换测试，脸部长宽比最大漂移0.026；将该字段不确定区间由0.02扩大至0.03，并加入边界回归测试。仅为保守防抖，不是人群校准。
- 当前回归测试87/87通过，TypeScript/Vite构建通过；Pages发布成功（run 46584635260）。
- M1真实MediaPipe浏览器测试此前Chromium/WebKit通过；单张公开人像7种变体×两引擎无分类或古籍关联翻转。最新阈值版本浏览器复测run 46584635284进行中。
- 稳定性汇总（不含照片/关键点）保存在 research/M16_22_MEDIAPIPE_SINGLE_FIXTURE_STABILITY_2026-12-01.json。
- Google官方模型卡针对1700张、17个地区子组的自拍样本，报告跟踪模式2.62% IOD MAE、重新检测3.24%；仅支持保留其正脸自拍用途，不证明本项目自定义比例或相术预测准确：https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MediaPipe%20Face%20Mesh%20V2.pdf
- 自动化浏览器检查未发现意外网络写入/外部请求或持久浏览器存储；docs/PRIVACY_AND_LAUNCH.md 已记录范围与限制。真实手机摄像头、设备抓包、法律审核仍未完成。
- HTTPS测试站：https://justalittlebittt.github.io/Faceface/ 。最新代码阈值版本已部署；报告导出依据修复也已部署。

## 下一项
取得run 46584635284最终结果；通过后转向真实手机拍摄与隐私流量验收。当前单样例稳定性不等于跨人群识别精度；不要再扩侧脸、耳部模型或整书蒸馏。

## 按需索引
src/descriptors.ts、src/reading.ts、src/lifeReading.ts：识别和报告；src/knowledge/：已核对内容；docs/PRODUCT.md：首版范围；docs/PRIVACY_AND_LAUNCH.md：隐私验收；research/M16_22_MEDIAPIPE_SINGLE_FIXTURE_STABILITY_2026-12-01.json：单样例稳定性证据。
