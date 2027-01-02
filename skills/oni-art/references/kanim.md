# KAnim / kanim 结构与约定（build 766861 实测）

## 1. 三件套与加载规则

一个 kanim 由 3 个文件组成，放在 **`<mod>/anim/assets/<name>/`** 下（`anim` 与 `<name>` 之间可以有一层任意分组目录，常见为 `assets`）：

```
<mod>/anim/assets/<name>/
  <name>.png          # 图集贴图（任意 *.png 都会被读入，一般只放一张）
  <name>_anim.bytes   # 动画数据（二进制，文件头 "ANIM"）
  <name>_build.bytes  # 符号/帧/UV 数据（二进制，文件头 "BILD"）
```

- 游戏代码里通过 `<name>_kanim` 引用（`Assets.GetAnim("<name>_kanim")` 或 `BuildingDef` 的 `anim` 参数）。
- 加载逻辑（`KMod/Mod.cs` 的 `LoadAnimation`）：扫描 `anim/*/*` 目录，**目录名 + `_kanim` 即 kanim 名**；目录内所有 `.png` 读成纹理，`*_anim.bytes`、`*_build.bytes` 按后缀识别。mod 根目录有 `anim` 文件夹时 `mod.yaml` 的 content 会自动含 `Animation`。
- 贴图和 bytes 都要能随编译输出：csproj 里 `IceBox.csproj` 已有：
  ```xml
  <Content Include="anim\**\*" CopyToOutputDirectory="PreserveNewest" />
  ```
  新 mod 加动画资源时照抄这段。
- **不要手改/自己拼 `_anim.bytes` / `_build.bytes`**；统一由 SCML + `kanimal-cli`（或等效工具）生成。

## 2. 坐标系与尺寸（重要）

以下约定由现有可用 kanim（`IceBox` 3x3、`Buildable Natural Tile` 1x1）反推并验证：

- 单位：**像素，1 格 = 100 像素**（建筑 3x3 → 占地 300x300）。
- 原点：**占地区域顶部中心**；**x 向右、y 向下**。
  - 3x3 建筑：占地区域 x ∈ [-150, 150]，y ∈ [0, 300]；主体贴图中心一般放在 **(0, 150)**。
  - 1x1 建筑：x ∈ [-50, 50]，y ∈ [0, 100]；主体中心放 **(0, 50)**。
- 贴图可以比占地略大（向外溢出的描边/阴影/管线），不会裁剪；但别让可见主体和占地差太多。
- SCML 里 `object` 的 `x, y` = **贴图 pivot 像素落在世界坐标的位置**。
  - 默认建议所有贴图 `pivot = [0.5, 0.5]`（图心），此时 `(x, y)` 就是贴图中心位置。
  - 也可以用非中心 pivot（`symbols` 里给单帧指定 `"pivot": [px, py]`，取值 0..1 分数）。
- `z`（SCML `z_index`）：**数值越大越靠上（越晚绘制）**。`body=1`、前景/发光层=2…、`ui` 单独动画无所谓。
- `scale` / `angle` / `alpha` 可写常数或逐帧数组；`seq: [0,1,...]` 选择该 symbol 的第几帧（多帧 symbol 用来做逐帧动画）。
- 时间：`interval` 毫秒/帧，常用 **30fps → 33ms**；`length = frames * interval`。静态动画习惯放 4 帧（132ms），1 帧也能工作（`frames: 1`）。

## 3. 建筑常用符号 / 动画名

游戏侧约定（`BuildingDef`、`BuildingLoader`、`PlanScreen` 等源码核实）：

| 名称 | 类型 | 作用 |
|---|---|---|
| `body` | symbol | 建筑主体（默认动画 `off` 显示） |
| `place` | symbol | 放置/建造预览（`BuildingLoader` 用 `"place"` 动画） |
| `ui` | symbol | 建造菜单/界面图标（`BuildingDef.GetUISprite("ui")`） |
| `sweep` | symbol | 清扫提示小图标（部分 mod 用，可选） |
| `off` | animation | `BuildingDef.DefaultAnimState` 默认值，建筑默认/停用状态 |
| `on` | animation | 启用/运行（如设备开关状态） |
| `working` | animation | 工作动画；若建筑使用 `Workable` 的工作状态机（默认 `workAnims={"working_pre","working_loop"}`）则按需提供 `working_pre` / `working_loop` / `working_pst` |
| `place` | animation | 放置预览播放 |
| `ui` | animation | 图标（`ui` 动画里的 `ui` 符号） |

- `IceBox` 实际使用：animations `off / on / working / place / ui`；
  symbols：`body`（开门后内部）、`door`（关门的整机外观，`on/off` 用；`working` 里逐帧切换开门姿态）、`sweep`、`place`、`ui`。
- 新建简单建筑最小可用集合：
  - symbols：`body`、`place`、`ui`；
  - animations：`off`、`on`、`working`、`place`、`ui`（后四个静态 4 帧即可）。
- 如果建筑配置了自定义状态机/`workAnims` 播放了别的动画名，在 `animations` 里补同名动画即可；缺失时游戏会在日志报找不到动画/显示空白。
- 非建筑实体（物品/植物/生物等）：动画名由对应配置/状态机决定（常见 `idle`、`ui`、`place`、`working_*`）；不确源码时用 `$ONI_CACHE_DIR/oni-src`（`skills/oni-modding/scripts/oni-src.sh`）查 `Play("...")` / `QueueAnim("...")`。
- 建筑配置里引用示例（`IceBoxConfig.cs`）：`BuildingTemplates.CreateBuildingDef(id, width, height, anim: "icebox_kanim", ...)`，`anim` 参数传 `"<name>_kanim"`。

## 4. SCML ↔ kanim 工具链

底层转换用 `kanimal-cli`（由 `bash scripts/bootstrap.sh` 安装到 `$ONI_TOOLS_DIR/kanimal/dep/kanimal-cli.exe`，默认 `<仓库>/.tools` 或 `~/.oni-modding/tools`，Windows .NET dependent 版；调用与 build 一样需要自动探测 `DOTNET_ROOT`，`scripts/_lib.mjs` 会自动设置 `DOTNET_ROOT` + `DOTNET_ROLL_FORWARD=Major`）：

```bash
# kanim → SCML（拆出每个 symbol 每帧的 PNG + scml，适合参考/改现有 kanim）
node skills/oni-art/scripts/kanim-extract.mjs <kanim目录或 png+anim+build> [输出目录]

# SCML → kanim（一般直接用 kanim-pack.mjs 即可，它负责生成 SCML 并调用 kanimal-cli）
kanimal-cli kanim <name>.scml -o <输出目录>
```

`kanimal-cli` 限制/坑（实测）：

- 只接受 **`<symbol>_<帧号>.png`** 命名的贴图文件（按文件名后缀数字拆 symbol 与帧号）；`kanim-pack.mjs` 会自动把任意源文件名复制成这种格式。
- `object_ref` 必须带 `z_index`，否则 `PackAnim` 会 NullReference（自己手写 SCML 时注意）。
- 每个动画的 keyframe 时间间隔必须一致（不要混用 33ms 和 50ms）；主时间线每帧都要有 key，每个 timeline 也要有对应 key。
- 单帧动画也能处理（`interval` 由实现按单帧兜底）。
- 生成时会自动拼图集（2 的幂，如 512x512 / 1024x1024；Sprite 少时很小）。输出文件名由 SCML `<entity name="...">` 决定：`<name>.png`、`<name>_anim.bytes`、`<name>_build.bytes`。

## 5. 与代码的接入

1. 把生成的 3 个文件放到 `mods/<Mod>/anim/assets/<name>/`。
2. 确认 `<Mod>.csproj` 有 `<Content Include="anim\**\*" CopyToOutputDirectory="PreserveNewest" />`。
3. 建筑配置把 `anim` 参数写 `"<name>_kanim"`；`BuildingDef` 的宽高（格数）要和贴图按 100px/格 的占地一致。
4. 构建并本地安装测试：`bash scripts/build-mod.sh <Mod> --install`；日志查 `Player.log`（缺动画/贴图时会有 warning/显示空白）。
5. 打包脚本会自动把 `anim/` 带进 release zip（无需改 package-mod.sh）。

## 6. 复制人交互动画（Workable.overrideAnims）——扁平逐帧方案

`Workable.overrideAnims`（如 `CookerStartWorkable`）接一个 kanim 名，工作时会 `AddAnimOverrides` 到复制人的 `KBatchedAnimController` 上，按动画名覆盖 `working_pre` / `working_loop` / `working_pst`（`WorkingPstComplete`）。两种做法：

- **原版做法（骨骼）**：`anim_interacts_*_kanim` 里只有额外的道具符号（如 `spatula`），其余是 1x1 占位；动画 key 驱动复制人自带 `body_comp_default` 的各个部件（`torso`、`arm_upper`、`hand_paint`、`snapto_*` 等按名字匹配）做骨骼姿势。自己改姿势很麻烦。
- **扁平逐帧做法（推荐做自定义动作）**：整段动作（复制人 + 道具）直接画进逐帧 PNG，用 `kanim-pack.mjs` 打成单个 symbol（如 `actor`）的 kanim：
  - 坐标系：原点 = 复制人脚底/地面，x 向右（复制人默认朝右、`FlipX=false`），y 向上，1 格 = 100px（写进 art.json 的 `x/y` 只是 0,0，真正定位靠贴图 pivot）。
  - 帧画布用 `ctx.translate(OX, OY); ctx.scale(1, -1)` 按世界坐标（y 向上）画；art.json 里每个 frame 的 `pivot = [OX/W, OY/H]`（脚底中心像素比例），layer 写 `x:0, y:0`。这样与游戏里 vanilla 交互动画的原点一致，不需要猜 y 轴方向。
  - 动画名仍用 `working_pre`（放道具）→ `working_loop`（循环：按面板等）→ `working_pst`（收尾），`fps: 15`（interval 67ms）卡通手感即可；`Workable.workTime`（如 2.5s）结束时会自动切 `working_pst`。
  - 复制人站位 = 建筑 origin 格（`OffsetGroups.Use = { (0,0) }`，即占地左下格中心，地面高度）；朝向由 `StandardWorker` 自动朝右。建筑 kanim 坐标换算到复制人世界帧：`world_x = kanim_x + 100`（3 格宽建筑；origin 格中心在 kanim x=-100）、`world_y = 200 - kanim_y`（2 格高，kanim y 从占地上边向下）。建筑画布 (px,py) ↔ kanim (px-170, py-30) 当画布 340x260、layer y=100。
  - 可以在建造/工作动画里加一个与交互帧同位置的道具 symbol（如 `pot`），复制人放下离开后由建筑动画继续显示；两边坐标按上面公式对齐。
  - 验证：可写临时合成脚本把建筑 body/pot 和交互帧按世界坐标叠起来检查对齐（示例做法见 `skills/oni-art/examples/` 或参考项目实现）。
- **拆原版 kanim 做参考**：原版 `anim_interacts_*` / `body_comp_default` 等 KAnimFile 存在游戏的 `OxygenNotIncluded_Data/sharedassets0.assets` 里，可用 `bash scripts/bootstrap.sh` 安装的 `$ONI_TOOLS_DIR/assetstudio/AssetStudioModCLI.exe`（需要的 .NET 运行时自动探测）按名字导出 TextAsset（anim/build 的 `.txt` 其实是 ANIM/BILD 二进制）和 Texture2D（`*_0.png` 图集），改名成 `<name>_anim.bytes` / `<name>_build.bytes` 后用 `kanim-extract.mjs` 拆开查看。
- 踩坑：`kanim-pack` 的 `--preview` 是按建筑坐标系（y 向下）画的，做复制人交互帧时预览图会上下颠倒/偏移，属正常；用自写世界坐标合成脚本检查即可。
