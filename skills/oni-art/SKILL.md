---
name: oni-art
description: Use when the user asks to create, draw, modify, recolor, or package textures, sprites, icons, preview images, or KAnim animations (kanim / anim.bytes / build.bytes / SCML) for Oxygen Not Included (缺氧) mods - e.g. 给建筑画贴图/换皮/换色、给建筑或物品做/加动画、做建造菜单图标、画 mod 预览图 preview.png、改现有 kanim 贴图、拆 kanim 看帧/参考素材。用户只需描述想要什么效果，agent 负责出图、打包 kanim、生成预览并接入 mod。
---

# 缺氧贴图与动画制作（oni-art）

用户只需要"开口"说要什么（例如「给 IceBox 换个蓝白配色，再加个工作时冒冷气的动画」「新建筑 2x2，画一套贴图和放置预览」「把 WIKI 图标重画一下」），agent 就用本 skill 完成：**画图 → 生成 kanim → 预览自检 → 放进 mod →（可选）构建安装**。

## 工具与准备

技能目录 `skills/oni-art/`，可在任意目录运行（路径由 `scripts/_lib.mjs` 解析：默认取仓库根/当前目录，可用 `ONI_ROOT`、`ONI_TOOLS_DIR`、`ONI_CACHE_DIR`、`ONI_KANIMAL` 覆盖）。首次使用先装依赖：

```bash
bash scripts/bootstrap.sh     # 安装 @napi-rs/canvas 到 $ONI_TOOLS_DIR/art 与 kanimal-cli 到 $ONI_TOOLS_DIR/kanimal/dep
bash scripts/doctor.sh        # 检查 node / canvas / kanimal / 游戏路径
```

| 能力 | 位置 / 用法 |
|---|---|
| 画图 / 改图 / 拼图 | Node.js + `@napi-rs/canvas`（`$ONI_TOOLS_DIR/art/node_modules`，默认仓库 `.tools/art`），脚本里 `import { createCanvas, loadImage } from './_lib.mjs'` 或相对路径 `skills/oni-art/scripts/_lib.mjs` |
| kanim ↔ SCML | `kanimal-cli.exe`（`$ONI_TOOLS_DIR/kanimal/dep/`，Windows .NET 版；`_lib.mjs` 自动设置 `DOTNET_ROOT` 与 roll-forward；`ONI_KANIMAL` 可覆盖） |
| 缺氧手绘风渲染 | `scripts/ink.mjs`：`inkStroke` 逐段变宽手抖墨线、`wobble` 轮廓抖动、`hatch` 排线、`brushStroke` 笔刷高光、`scratches` 划痕、`fillInk`/`roundRectPts`/`ellipsePts`/`polyPts` |
| 打包项目 | `node skills/oni-art/scripts/kanim-pack.mjs <project.json> [--preview]` |
| 拆现有 kanim | `node skills/oni-art/scripts/kanim-extract.mjs <kanim目录> [输出目录]` |
| 看图自检 | `Read` 直接打开 PNG（sprite、`dist/art/<name>-preview.png`） |
| 本地构建安装 | `bash scripts/build-mod.sh <Mod> --install`（仓库内） |

**必须 Read 自己生成的图和预览图检查效果后再交付。**

## 参考文档

- [references/kanim.md](references/kanim.md)：kanim 三件套、加载目录规则、**坐标系（1 格=100px，原点=占地顶部中心，y 向下）**、建筑 symbol/动画名约定、kanimal-cli 的坑、代码接入方式、复制人交互动画（扁平逐帧）做法、用 AssetStudio 导出原版 kanim 参考。
- [references/art-style.md](references/art-style.md)：原版建筑图标画风硬指标（彩色复古工业配色、3/4 立体、外粗内细暖黑墨线、平涂色块+笔刷高光、软阴影、铜管/黄铜旋钮/青绿屏等细节）、尺寸、流程与检查清单；配套参考图 `references/vanilla-icons-sheet.png`、`ref-gas-range.png`、`ref-dehydrator.png`。
- `examples/demo-building/`：只演示打包流程的最小示例（其画风不是 ONI 参考，画风一律按 references/art-style.md + `ink.mjs`）。
- `examples/commercial-induction/`：完整手绘风范例（3x2 建筑：本体/glow/energy/indicators/place/ui 与 art.json），可直接运行生成贴图并按 art.json 打包。

## 标准流程（建筑 kanim）

1. **定目标**（用户没说清时才问，否则用合理默认）：
   - 哪个 mod（`mods/<Mod>/`）、kanim 名 `<name>`（小写英文/下划线，如 `icebox`、`demo_machine`）；
   - 建筑占地 `W x H` 格；需要哪些状态（默认 `off / on / working / place / ui`）。
2. **源码目录**：`mods/<Mod>/art/<name>/`（新建）。写 `draw.mjs` 时**必须按原版建筑图标风**（见 references/art-style.md 与 `references/vanilla-icons-sheet.png`，范例 `skills/oni-art/examples/commercial-induction/draw.mjs`）：彩色复古工业分块（砖红/奶油/黄铜/青绿/暖橙）、3/4 立体敦实造型、外粗内细的暖黑手绘墨线（`inkStroke` jitter≈0.22）、平涂明暗色块 + 少量笔刷高光、软边地面阴影、铜管/旋钮/灯/屏等细节；禁止光滑现代矢量/镜面渐变/霓虹光，也不要只做单色灰绿+满屏排线。
   - 1 格 = 100px；主体中心 `(0, 50*H)`；建议 2 倍尺寸画完再缩回一半输出。
   - 至少需要 `body`（主体）、`place`（放置预览：半透明虚线轮廓）、`ui`（约 100px 透明底图标）。
   - 要动起来就多画几张帧图（例如门开合 3~5 帧、灯光闪烁 2 帧），或加额外 symbol（如 `glow`、`door`、`sweep`、`indicators`）。
3. **写 `<name>.art.json`**（格式见下 / `examples/demo-building/demo.art.json`），`outDir` 设为 `../../anim/assets/<name>`。
4. **打包 + 预览**：
   ```bash
   node skills/oni-art/scripts/kanim-pack.mjs mods/<Mod>/art/<name>/<name>.art.json --preview
   ```
   生成 `mods/<Mod>/anim/assets/<name>/{<name>.png, <name>_anim.bytes, <name>_build.bytes}` 与 `dist/art/<name>-preview.png`（逐帧网格预览）。脚本默认会做反向 SCML 校验、检查文件头 `ANIM`/`BILD`。
5. **Read 检查**：看 `dist/art/<name>-preview.png`（比例/居中/层级/动画帧）与关键 sprite；不满意就改 `draw.mjs`/JSON 重来。
6. **接入 mod**：建筑配置 `anim` 传 `"<name>_kanim"`，`BuildingDef` 宽高与 `W×H` 一致；确认 csproj 有 `<Content Include="anim\**\*" CopyToOutputDirectory="PreserveNewest" />`。打包脚本会自动带上 `anim/`。
7. **验证（推荐）**：`bash scripts/build-mod.sh <Mod> --install`，进游戏看；日志看 `$ONI_PLAYER_LOG`（默认 `%LOCALAPPDATA%\..\LocalLow\Klei\Oxygen Not Included\Player.log`）里与 kanim 相关的 warning。

### `<name>.art.json` 速查

```json
{
  "name": "demo_machine",
  "outDir": "../../anim/assets/demo_machine",
  "grid": [2, 2],
  "symbols": {
    "body": ["sprites/body_0.png"],
    "glow": ["sprites/glow_0.png", "sprites/glow_1.png"],
    "place": ["sprites/place_0.png"],
    "ui": ["sprites/ui_0.png"]
  },
  "animations": {
    "off":  { "frames": 4, "fps": 30, "layers": [{ "symbol": "body", "x": 0, "y": 100, "z": 1 }] },
    "on":   { "frames": 4, "fps": 30, "layers": [{ "symbol": "body", "x": 0, "y": 100, "z": 1 }] },
    "working": { "frames": 6, "fps": 30, "layers": [
      { "symbol": "body", "x": 0, "y": 100, "z": 1 },
      { "symbol": "glow", "x": 0, "y": 90, "z": 2, "seq": [0,1,0,1,0,1], "alpha": [1,0.5,1,0.5,1,0.5], "scale": [1,1.1,1,1.1,1,1.1] }
    ]},
    "place": { "frames": 4, "fps": 30, "layers": [{ "symbol": "place", "x": 0, "y": 100, "z": 1 }] },
    "ui":    { "frames": 4, "fps": 30, "layers": [{ "symbol": "ui", "x": 0, "y": 0, "z": 1 }] }
  }
}
```

- `symbols.<名字>`：该 symbol 的帧贴图数组（1 张=静态；多张=逐帧）。字符串或 `{"file":"...","pivot":[0.5,0.5]}`。
- `layers[]`：`symbol` 必填；`x`/`y` 像素坐标（原点=占地顶部中心，y 向下）；`z` 越大越靠上；`scale`/`angle`/`alpha` 可写数字或**逐帧数组**；`seq` 逐帧选择 symbol 帧索引；`frames` 缺省取数组最大长度，否则默认 4（静态动画惯例）。
- `fps` 默认 30 → interval 33ms；`length = frames * 33`。
- `grid: [W,H]` 只影响预览图里画的占地参考框。

## 其他常见任务

- **改现有 kanim（配色/局部重画）**：
  ```bash
  node skills/oni-art/scripts/kanim-extract.mjs mods/IceBox/anim/assets/icebox .cache/art/icebox-edit
  ```
  得到 `*.scml` + 每帧 PNG；用 canvas 加载原 PNG 改色/叠加/重画后覆盖回拆出目录，再 `kanimal-cli kanim <scml> -o <out>`（或按上面的 art.json 重建）。保持原有 symbol/动画名与 pivot。
- **独立贴图**（`preview.png` 预览图、UI 图标、贴纸等）：写个 Node 脚本用 `createCanvas` 直接画并输出到目标路径；`preview.png` 放 mod 根目录，建议 512×512 或 900×900 不透明底；画完 Read 检查。
- **只重画 UI 图标**：只改 `ui` symbol 对应的贴图，其余沿用原图，重新打包即可（最小改动）。
- **查现成 kanim 结构**：`kanim-extract` 拆开看 symbol/动画名与坐标，参考 `examples/demo-building` 与 `examples/commercial-induction`。
- **复制人交互动画（拿锅放灶面等）**：扁平逐帧方案，见 `references/kanim.md` 第 6 节。
- **拆原版 kanim 参考**：用 `$ONI_TOOLS_DIR/assetstudio/AssetStudioModCLI.exe` 从游戏 `sharedassets0.assets` 导出，见 `references/kanim.md` 第 6 节。

## 规则与坑（务必遵守）

- **不要手写/修改 `_anim.bytes` / `_build.bytes`**；一律 `kanim-pack.mjs`（或 `kanimal-cli` + SCML）生成。
- 坐标：**1 格 = 100px，原点在占地区域顶部中心，x 右 y 下**；主体居中 `(0, 50*H)`。搞错会导致建筑偏移/悬空。
- `z` 越大越靠上（IceBox 实测：`door` z=3 压在 `body` z=1 上）。
- 动画名/符号名区分大小写；建筑默认 `BuildingDef.DefaultAnimState = "off"`；`place` 动画用于放置预览，`ui` 用于建造菜单图标。缺 `place`/`ui` 会导致预览或图标缺失。
- 贴图文件名在 kanimal 内部必须是 `<symbol>_<帧号>.png`；`kanim-pack` 自动重命名，无需自己操心。源文件名随意（建议 `sprites/body_0.png`）。
- **画风必须像原版建筑图标**：彩色复古工业分块 + 粗墨线 + 3/4 立体 + 软阴影 + 复古细节（先看 `references/vanilla-icons-sheet.png`）；不要干净矢量/镜面渐变/霓虹光，也不要单一灰绿+满屏排线。画完 Read 并和原版图标并排对比。
- 不要抄 Klei 原版或别人 mod 的贴图素材（除非有许可；自己 mod 的旧素材可以改）。
- 生成后检查图集尺寸（一般 512/1024/2048；精灵很多时可能到 4096，过大就缩小画布或合并重复贴图）。
- 缺失/多余的 `.bytes`、错误目录名会在游戏里表现为"找不到 `<name>_kanim`"或空白模型：确认输出在 `<mod>/anim/assets/<name>/` 且 csproj 有复制 `anim\**\*`。
- 工具缺失/报错先跑 `bash scripts/doctor.sh`；安装依赖用 `bash scripts/bootstrap.sh`。
