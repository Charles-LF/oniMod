# 缺氧风格贴图 / 动画绘制指南（原版建筑图标风）

**先看参考**：`references/vanilla-icons-sheet.png`（从 wiki 抓的 11 个原版食物建筑图标，3.6 倍放大：燃气灶、电动烤炉、油炸锅、脱水机、小型冰箱、香料研磨器、寿司台、熏炉、口粮盒、食物压制器、烹饪工具），另有 `ref-gas-range.png`、`ref-dehydrator.png` 单图。也可以拆自己 mod 的 kanim（`mods/IceBox/anim/assets/icebox/`）做参照。

> 这是从原版图标里提取的实际画风。之前两版失败教训：❌ 现代扁平矢量 + 镜面金属渐变 + 蓝色霓虹（太干净、太科幻）；❌ 只有灰绿单色 + 满屏排线划痕（太阴郁、太糙）。**原版是色彩丰富的复古工业卡通。**

## 0. 原版图标画风要点（硬指标）

1. **复古工业彩色分块（最关键）**：每个建筑有 2~4 个明确主色，大块面平涂、对比鲜明：
   - 燃气灶 = 奶油 + 砖红 + 深棕 + 黄铜；
   - 脱水机 = 砖红 + 奶油/米白 + 青绿罐 + 深棕底座；
   - 油炸锅 = 米白 + 锈棕 + 炭黑 + 一点青绿喷嘴；
   - 小型冰箱 = 青绿/湖蓝 + 深色玻璃 + 白高光；
   - 熏炉 = 焦橙 + 青绿罐 + 炭灰；
   - 口粮盒 = 芥末黄 + 橄榄棕 + 红按钮；
   - 电动烤炉/食物压制器 = 冷灰蓝金属 + 淡青玻璃 + 暖橙炉火。
   不要只画单一灰绿/全暗色；主色 + 对比色 + 少量暖橙/黄铜/青绿点缀。
2. **3/4 立体造型**：正面为主，露出顶面（灶台/罐顶/箱顶）或一侧立面，有厚度感；造型敦实、略不对称、手绘卡通比例（矮胖、圆角大、腿短粗）。不要正投影扁平矩形。
3. **墨线层级**：外轮廓是**粗暖黑墨线**（`#17110f`，在 100px 图标尺度约 4~5px；我们 340px 画布用 6~7px），内部结构线更细（2~3.5px，可用深棕 `#3a2a1e`）。线条是平滑的手绘曲线带温和抖动（`inkStroke` 的 `jitter≈0.22`、`wobble amp≈0.8~1.1`、点距 step≈14~18），**不要每个点都高频乱抖**。
4. **明暗**：平涂 2~3 个色块（受光面亮一档、背光/底部暗一档）+ 1~2 条粗笔刷高光（`brushStroke`，淡色半透明）+ 少量短划痕/污点。排线（`hatch`）只用在很小暗部点缀，**不要满屏排线**；不要金属镜面渐变、不要霓虹 `shadowBlur` 辉光。
5. **软边地面阴影**：底部一个柔和的深灰绿椭圆（径向渐变 fade 到透明，`softShadow` 辅助），比硬边色块/排线更像原版。
6. **复古细节**：圆角小铆钉/螺丝、黄铜旋钮/指针、彩色指示灯（橙/黄/青绿小圆点）、青绿 CRT 小屏或仪表、铜管/烟囱管、散热槽（短横划）、小铭文/刻度短划、角部磨损。细节大而清楚，不要碎成噪点。
7. **发光**：炉火/加热用**暖橙-米黄**（`#df7b29` / `#ffcf6f` / `#fff2c6`）：多层不规则色块光晕 + 手绘亮环 + 放射短划；不要青蓝霓虹。蒸汽/烟雾用带墨线的米白卡通卷须。
8. **放置预览 `place`**：按 ONI 惯例是**半透明白色手绘线稿**（`rgba(246,250,244,0.8)` 左右，带断线），不是填色图（拆 IceBox `place_0.png`：白色线稿、alpha≈150）。
9. **UI 图标 `ui`**：100~130px 透明底，最能代表该建筑的 3/4 视角小图——粗描边、彩色分块、暖橙/黄铜亮点、底部小软阴影，一眼能认出来。

## 1. 工具：`scripts/ink.mjs`

```js
import {
  makeRng, roundRectPts, ellipsePts, polyPts, wobble,
  path, inkStroke, fillInk, hatch, brushStroke, scratches, INK,
} from 'skills/oni-art/scripts/ink.mjs';
```

- `makeRng(seed)` 确定性随机；`roundRectPts(x,y,w,h,r,step)` / `ellipsePts(cx,cy,rx,ry,n)` / `polyPts([...],step)` 生成形状点集。
- `wobble(pts, rng, amp)` 温和手抖；`inkStroke(ctx, pts, rng, {width,color,jitter})` 逐段墨线（画图时用本地 `ink()` 包装把 jitter 调到 0.22）。
- `hatch` 少量暗部排线；`brushStroke` 粗笔刷高光；`scratches` 少量划痕；`fillInk` 填充+描边。
- 画图用 Node + `@napi-rs/canvas`（`_lib.mjs`）；建议 2x 超采样绘制再缩回输出尺寸（`emit` 模式）。
- **完整可运行的 ONI 风格范例**：`skills/oni-art/examples/commercial-induction/draw.mjs`（完整 3x2 建筑范例，输出 body/glow/energy/indicators/place/ui）。`examples/demo-building/draw.mjs` 只演示打包流程，画风不是参考。

### 一个形状的画法顺序

1. `pts = wobble(roundRectPts(...), rng, amp≈0.9)`；
2. 填主色（平涂）；
3. `ctx.save(); path(ctx, pts); ctx.clip();` → 画受光/背光色块（多边形，直接换色，不用渐变）、`brushStroke` 高光、少量 `scratches`；`ctx.restore();`；
4. `ink(ctx, pts, rng, { width: 6~7 })` 暖黑粗轮廓压边；
5. 细节（铆钉、旋钮、灯、铜管、刻度、屏显）用同样 wobble + 填色 + 细墨线；
6. 整体软阴影 `softShadow` 画在最底层。

## 2. 尺寸与布局

- 1 格 = 100 px；建筑画布 = `100*W (+边距)` × `100*H (+边距)`；可见主体居中、底部对齐占地底边（y ≈ 100*H）。
- 主体中心 `(0, 50*H)`（art.json 里 layer 的 x/y）。
- 画布留 10~25px 给描边/把手/管道（可稍微超出占地，如烟囱管、把手）。
- `ui` 约 100~130px 透明底；`place` 与主体同画布同位置。

## 3. 完整流程（建筑 kanim）

1. 源码目录 `mods/<Mod>/art/<name>/`（草稿可放 `.cache/art/drafts/<name>/`，临时目录不入库）：`draw.mjs` + `<name>.art.json` + `sprites/`。
2. `draw.mjs` 用 `ink.mjs` 画 `sprites/body_0.png`、`place_0.png`、`ui_0.png`、发光/蒸汽帧。
3. `<name>.art.json` 写 `symbols`（`body`、`place`、`ui`、可选 `glow`/`energy`/`door`/`sweep`）与 `animations`（建筑：`off`/`on`/`working`/`place`/`ui`；`Workable` 状态机需要时加 `working_pre`/`working_loop`，见 `references/kanim.md`）。
4. `node skills/oni-art/scripts/kanim-pack.mjs <art.json> --preview`，**Read** 看 `dist/art/<name>-preview.png` 对照第 0 节硬指标，并和 `vanilla-icons-sheet.png` 并排比较。
5. 输出到 `mods/<Mod>/anim/assets/<name>/`（`outDir` 自动复制）；csproj 需 `<Content Include="anim\**\*" CopyToOutputDirectory="PreserveNewest" />`。
6. `bash scripts/build-mod.sh <Mod> --install` 进游戏验证。

## 4. 修改现有 kanim / 独立贴图

- 拆：`node skills/oni-art/scripts/kanim-extract.mjs <kanim目录> [输出目录]`；改色/重画保持手绘风格与 symbol/动画名/pivot，再 `kanimal-cli kanim <scml> -o <out>` 或按 art.json 重打。
- 独立贴图：`preview.png`（mod 根目录，512²/900² 不透明底，主体用同一套手绘贴图渲染）；UI/图标 PNG 透明底，Read 自检。
- 找原版参考：`https://wiki.biligame.com/oni/建筑` 页面里的 100px 图标（参考图已随技能放在 `references/vanilla-icons-sheet.png`）。

## 7. 建筑状态可视化（信号灯 / 指示灯 / 屏幕）

带自动化或工作状态的建筑，建议把"亮灯/屏幕"做成**独立叠加 symbol**（不要画进 `body`），各动画用 `seq` 切不同帧，这样状态切换只换叠加层、body 不重复：

- 常见状态与颜色语义（可直接沿用）：
  - `off`（停用 / 自动化禁用）：红 —— 顶部信号灯红、自动化灯红、电源/工作灯灭、屏幕熄灭或红色待机符；
  - `on`（待机 / 自动化已使能）：绿 —— 信号灯绿、自动化灯绿、电源灯青绿，屏幕暗色待机条，炉圈/负载低亮；
  - `working`（工作中）：橙黄脉冲 —— 信号灯暖橙 + 工作灯橙黄 + 屏幕数据条跳动（多帧循环），同时叠 `glow` 负载发光与 `energy` 蒸汽。
- 造型建议：顶部一个小信号灯（红/绿/橙镜片 + 光晕）在游戏里最醒目，面板上配暗色灯座 + 3 个小指示灯（自动化 / 工作 / 电源）+ 青绿小屏。
- 例：`skills/oni-art/examples/commercial-induction/` 的 `indicators_0..4.png`（off/standby/workA/workB/workC）与 `commercial_induction.art.json` 的 `working.seq = [2,3,4,3,...]`。
