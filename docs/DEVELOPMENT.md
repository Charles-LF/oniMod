# 开发规范

本文档约定本仓库内缺氧（Oxygen Not Included）mod 的目录结构、编码与接口使用规范、构建方式、版本与发布流程。所有新增/修改代码都应按此执行。

当前目标游戏版本：**build 766861**（Unity 6，Harmony 2.4.2，APIVersion 2）。

---

## 1. 目录结构

```
.
├─ .github/workflows/
│  ├─ ci.yml                 # push/PR：自动发现 mods/* 并逐个校验、构建、打包
│  └─ release.yml            # 推送 <Mod>-v<ver> 标签：校验版本、构建、创建 GitHub Release
├─ AGENTS.md                 # 通用 AI / 编辑器入口（仓库地图、规范、工作流、技能索引）
├─ CLAUDE.md / GEMINI.md / QWEN.md / CONVENTIONS.md / .github/copilot-instructions.md  # 各工具指令指针
├─ .agents/skills/           # Agent Skills 跨编辑器标准入口（Codex/Cursor/Copilot/Gemini/OpenCode…）指针 -> skills/
├─ .claude/skills/           # Claude Code 技能入口指针 -> skills/
├─ .cursor/rules/ .windsurf/rules/ .clinerules/ .roo/rules/ .kilocode/rules/ .continue/rules/  # 编辑器规则指针
├─ ci-refs/                  # 仅 CI 编译用的游戏程序集引用快照（Managed 子集，不打包进 mod）
├─ docs/
│  └─ DEVELOPMENT.md         # 本文件
├─ skills/                   # 可移植 AI 技能（标准 SKILL.md，不绑定编辑器）
│  ├─ oni-modding/           # mod 开发 / 游戏源码查询 / 官方中文名词
│  └─ oni-art/               # 贴图与 kanim 动画（手绘风、打包/拆包、交互动画）
│     ├─ references/         # 画风与 kanim 规范、参考图
│     └─ examples/           # demo-building + commercial-induction 手绘范例
├─ mods/
│  └─ <ModName>/             # 每个 mod 一个目录，目录名 = DLL 名 = 命名空间
│     ├─ <ModName>.csproj    # SDK-style 工程，继承根目录 Directory.Build.props
│     ├─ ModInfo.cs          # 唯一入口：KMod.UserMod2 子类
│     ├─ Patches/            # Harmony 补丁，按功能/被补丁类型分文件
│     ├─ Localization/       # 字符串与本地化（如需要）
│     ├─ Settings.cs         # 模组设置（PLib 选项，如需要）
│     ├─ art/<name>/         # 贴图/动画源文件与生成脚本（如需要）
│     ├─ anim/assets/<name>/ # 生成的 kanim 资源（png / _anim.bytes / _build.bytes）
│     ├─ mod.yaml            # title / description / staticID
│     └─ mod_info.yaml       # APIVersion / supportedContent / minimumSupportedBuild / version
├─ scripts/
│  ├─ _common.sh             # 共享函数（被其他脚本 source）
│  ├─ build-mod.sh           # 构建单个/全部 mod
│  ├─ package-mod.sh         # 构建并打包 dist/<Mod>-v<ver>.zip
│  ├─ release.sh             # 版本号 -> 提交 -> 标签 -> 推送
│  ├─ validate-mod.sh        # 校验元数据与目录结构（CI 也调用）
│  ├─ get-version.sh         # 读取 mod_info.yaml 的 version
│  ├─ sync-refs.sh           # 游戏更新后从本机同步 ci-refs/
│  ├─ bootstrap.sh           # 新环境一键安装外部工具（dnSpyEx/kanimal/AssetStudio/canvas）
│  ├─ doctor.sh              # 环境自检（游戏目录、dotnet、node、工具、源码缓存）
│  └─ install-skills.sh      # 把 skills/ 链接/复制到编辑器技能发现目录（可选）
├─ Directory.Build.props     # 共享构建配置（TFM、引用、Harmony/PLib、InstallMod 目标）
├─ Directory.Build.targets   # mod.yaml / mod_info.yaml 复制到输出
├─ oniMod.sln                # 包含 mods/ 下所有工程
└─ README.md
```

生成的目录（不入库）：`mods/*/bin`、`mods/*/obj`、`dist/`（打包输出）、`.cache/`、`.tools/`、`.zcode/`、`.claude/`、`.cursor/`、`.codex/`。

### 新增一个 mod 的步骤

1. 在 `mods/<ModName>/` 创建目录（`ModName` 用 PascalCase，且为合法 C#/命名空间标识符）。
2. 复制现有 mod 的工程骨架：`<ModName>.csproj`、`ModInfo.cs`、`mod.yaml`、`mod_info.yaml`；命名空间与 `RootNamespace`/`AssemblyName` 用 `<ModName>`。
3. `staticID` 使用 `作者.<ModName>`（已发布 mod 保持原 staticID 不变）；补全 `title`、`description`、`minimumSupportedBuild`、`version: 0.1.0`。
4. `dotnet sln oniMod.sln add mods/<ModName>/<ModName>.csproj`。
5. 若依赖 PLib，在 csproj 里加 `<PackageReference Include="PLib" Version="4.26.0" />`。
6. 更新 `README.md` 的模组表；CI 会自动按目录发现新 mod，无需改 workflow。
7. 本地验证：`bash scripts/build-mod.sh <ModName> --install`。

---

## 2. 环境

| 项 | 环境变量（可选覆盖） | 默认 / 自动探测 |
|---|---|---|
| .NET SDK | `DOTNET_ROOT` / `PATH` | 10.x；`scripts/*` 会尝试 `PATH`、`DOTNET_ROOT`、`~/.dotnet`、`C:\Program Files\dotnet` |
| 目标框架 | — | `netstandard2.1`（`Directory.Build.props` 统一设置） |
| 游戏目录 | `ONI_GAME_DIR` | 自动探测常见 Steam 路径（如 `D:\Program Files (x86)\Steam\steamapps\common\OxygenNotIncluded`） |
| 数据目录 | `ONI_DATA_DIR` | 自动探测 `<文档>\Klei\OxygenNotIncluded`（文档可能被重定向到其它盘） |
| 本地 mod 目录 | `ONI_LOCAL_MODS_DIR`（兼容 `ONI_LOCAL_MODS`） | `<数据目录>\mods\Local\<ModName>\` |
| 游戏日志 | `ONI_PLAYER_LOG` | `%LOCALAPPDATA%\..\LocalLow\Klei\Oxygen Not Included\Player.log` |
| 工具 / 缓存 | `ONI_TOOLS_DIR` / `ONI_CACHE_DIR` | `<仓库>/.tools` / `<仓库>/.cache`；仓库外回退到 `~/.oni-modding/{tools,cache}` |

新环境（新克隆/新机器）先运行：

```bash
bash scripts/bootstrap.sh     # 安装 dnSpyEx / kanimal-cli / AssetStudioModCLI / @napi-rs/canvas 到工具目录（不入库）
bash scripts/doctor.sh        # 环境自检并给出修复提示
```

路径不在默认位置时，也可传 MSBuild 参数：`-p:GameDir=...`（或 `-p:ManagedDir=...`）与 `-p:LocalModsDir=...`（环境变量与参数都会被 `Directory.Build.props` 读取）。

### 游戏源码查询

反编译缓存位于 `.cache/oni-src/`（或 `~/.oni-modding/cache/oni-src`；Assembly-CSharp / Assembly-CSharp-firstpass，当前 build 766861）。修改任何游戏 API 调用前先核对：

```bash
S=skills/oni-modding/scripts/oni-src.sh
$S show RefrigeratorConfig          # 查看类型完整源码
$S find JetSuit                      # 按类名查找
$S grep 'EnergyConsumptionWhenActive' -C 2
$S reindex                           # 游戏更新后重建缓存（.cache 不入库）
```

`.cache/` 和 `.tools/` 不入库：新克隆后运行 `bash scripts/bootstrap.sh` 安装工具，首次查源码再运行 `skills/oni-modding/scripts/oni-src.sh reindex`（详见 `skills/oni-modding/SKILL.md`）。

---

## 3. 元数据规范

### mod.yaml

```yaml
title: "JetSuitNoExhaust"
description: "喷气服不出废气"
staticID: "Charles.JetSuitNoExhaust"
```

- `staticID` 全局唯一，也是 Harmony ID 与启用状态的键；**已发布 mod 不可更改**。
- `title` / `description` 必填。

### mod_info.yaml

```yaml
APIVersion: 2
supportedContent: ALL
minimumSupportedBuild: 766861
version: 0.0.2
```

- `APIVersion` 固定为 `2`（Harmony 2）。
- `minimumSupportedBuild` 是验证过的最低游戏 build；游戏更新并验证后同步提升。
- `version` 为 `X.Y.Z`（SemVer），**该 mod 的唯一版本来源**，发布标签与之一致。
- `supportedContent`：`ALL`、或 `VANILLA_ID, EXPANSION1_ID` 等。

---

## 4. 代码规范

### 4.1 入口与加载

- 每个 DLL **有且仅有一个** `KMod.UserMod2` 子类，放在 `ModInfo.cs`，类名为 `ModInfo`。
- `OnLoad(Harmony harmony)` 必须调用 `base.OnLoad(harmony)`（内部执行 `harmony.PatchAll(assembly)`），之后再做初始化（PLib 初始化、读取设置等）。
- 需要跨 mod 引用（其他 mod 添加的建筑/元素）时用 `OnAllModsLoaded`。
- 当前 DLL 内不要放多个 `UserMod2` 子类，否则游戏会中止加载整个 mod（`KMod/DLLLoader.cs`）。
- 游戏只加载 mod 根目录的 `*.dll`；子目录里的 dll 不加载。

### 4.2 Harmony 补丁

- 统一 `using HarmonyLib;`（不是旧版的 `Harmony`）。
- 补丁类放 `Patches/` 下，一个功能/目标类型一个文件；类名 `<目标类型><方法>Patch`，`internal static`。
- 用 `nameof(...)` 代替魔法字符串：
  ```csharp
  [HarmonyPatch(typeof(RefrigeratorConfig), nameof(RefrigeratorConfig.CreateBuildingDef))]
  internal static class RefrigeratorConfigPatches
  {
      [HarmonyPatch(nameof(RefrigeratorConfig.CreateBuildingDef))] ...
  }
  ```
- 优先 `Postfix`/`Prefix`；确实需要 IL 修改才用 `Transpiler`，并且：
  - 用 `CodeMatcher` 精确匹配指令，不要遍历下标或依赖顺序；
  - 找不到目标时必须 `Debug.LogError` 明确报错，保留原逻辑而不是静默失效。
- 访问私有成员用 `AccessTools.Method/Field`（或 `[HarmonyPatch]` 的 `TargetMethod`），拿到 null 要记录错误日志并安全返回。
- 涉及游戏对象/组件时做空值检查（`GameObject`、`Def`、`Techs.Get` 等可能为 null）。
- 日志统一带前缀：`Debug.Log("[ModName] ...")` / `Debug.LogError("[ModName] ...")`；失败路径必须可诊断。

### 4.3 代码风格

- 4 空格缩进、Allman 花括号，与仓库 `.editorconfig` 一致。
- `LangVersion` 为 latest，但保持 `Nullable=disable`、`ImplicitUsings=disable`（与游戏程序集互操作简单）。
- 一个文件一个主要类型；文件名 = 类型名（`WikiScreen.cs` 而不是 `wikiScreen.cs`）。
- 不提交 `Properties/AssemblyInfo.cs`（版本等由 SDK 自动生成）。
- 不提交/不复制 `Assembly-CSharp.dll`、`0Harmony.dll`、`UnityEngine*.dll` 等游戏自带程序集到输出或压缩包；引用一律 `Private=false`。

### 4.4 依赖

- **Harmony 2.4.2**：通过 `Lib.Harmony.Ref`（`Directory.Build.props` 统一引用），不打包 `0Harmony.dll`。
- **PLib 4.26.0**：`<PackageReference Include="PLib" Version="4.26.0" />`（仅用到 PLib 的工程添加）。PLib 是编译/运行依赖，`PLib.dll` 会随 mod 输出并一起打包；需要 PLib 的 mod 在 `OnLoad` 里调用 `PUtil.InitLibrary(false)`。
- 其他第三方库优先选 NuGet，且确认与游戏运行时版本兼容（如游戏自带 `Newtonsoft.Json 7.0.0.0`）。

---

## 5. 各类内容的实现规范

### 5.1 新建筑（参考 `mods/IceBox`）

- 继承 `IBuildingConfig`，实现 `CreateBuildingDef` / `ConfigureBuildingTemplate` / `DoPostConfigureComplete`；参考同版本原版同类建筑（如 `RefrigeratorConfig`）逐项对齐。
- `ConfigureBuildingTemplate` 里补上房间标签（如 `RoomConstraints.ConstraintTags.KitchenRefrigerator`）。
- `CreateBuildingDef` 里补 `def.AddSearchTerms(...)`、逻辑端口、`ViewMode` 等。
- 在 `Db.Initialize` 的 Postfix 中注册：
  - 科技解锁：`Db.Get().Techs.Get(techId)?.AddUnlockedItemIDs(ID)`（先判空）；
  - 建造菜单：**使用游戏自带的 `ModUtil.AddBuildingToPlanScreen`**，不要手写 `BUILDINGS.PLANORDER` 操作。
- 自定义动画放 `anim/assets/<name>/`（`<name>_anim.bytes`、`<name>_build.bytes`、贴图），CSProj 里 `<Content Include="anim\**\*" CopyToOutputDirectory="PreserveNewest" />`。

### 5.2 本地化（参考 `mods/IceBox/Localization`）

- 文本根类必须叫 `STRINGS`（位于 mod 命名空间内），这样 `LocString.CreateLocStringKeys(typeof(STRINGS), null)` 生成 `STRINGS.BUILDINGS.PREFABS.<ID>.NAME` 等标准键。
- 在 `Localization.Initialize` 的 Postfix 中调用统一入口：注册翻译树 → 加载 `translations/<locale.Code>.po` → 创建键 → 生成模板。
- 翻译文件目录为 `<mod>/translations/<语言代码>.po`（游戏语言代码见 `Localization.GetLocale().Code`）。
- `LocString` 字段必须为 `static`。

### 5.3 设置与配置（参考 `mods/IceBox/Settings.cs`）

- 用 PLib `POptions`：`[Option("标题", "提示")]` 加在公有属性上；`OnLoad` 中 `new POptions().RegisterOptions(this, typeof(Settings))` + `Settings.Init(POptions.ReadSettings<Settings>())`。
- 已有发布版本修改属性名时，用 `[JsonProperty("旧键名")]` 保持 `config.json` 兼容（依赖游戏自带 `Newtonsoft.Json`）。
- `ReadSettings` 首次安装返回 null，必须有默认值兜底。

### 5.4 UI 标签页（参考 `mods/loveFromWiki`）

- 调游戏私有方法统一用 `AccessTools.Method`，找不到就记录错误并返回，不要吞异常。
- 以“模板 GameObject”方式交给游戏克隆时，模板保持未激活（避免模板自身初始化/泄漏），克隆后销毁模板。
- 游戏面板 `Update` 会每帧调用 `Refresh`，刷新逻辑要按目标/状态变化缓存，避免每帧重建 UI。

### 5.5 贴图与动画（kanim）

- 资源目录：`<mod>/anim/assets/<name>/<name>.png`、`<name>_anim.bytes`、`<name>_build.bytes`；代码里用 `"<name>_kanim"` 引用；csproj 需有 `<Content Include="anim\**\*" CopyToOutputDirectory="PreserveNewest" />`。
- 源文件与生成脚本放 `mods/<Mod>/art/<name>/`（`draw.mjs` + `<name>.art.json` + `sprites/`），由 `oni-art` skill 的 `kanim-pack.mjs` 生成并校验，**不要手写 `.bytes`**。
- 坐标约定：**1 格 = 100px，原点 = 占地顶部中心，x 向右 y 向下**；主体中心 `(0, 50*H)`；`z` 越大越靠上。
- 建筑常用符号/动画：`body`/`place`/`ui`（可选 `sweep`、其它自定义层）；`off`/`on`/`working`/`place`/`ui`（`BuildingDef.DefaultAnimState` 默认 `"off"`）。
- 详细流程与风格做法见 `skills/oni-art/`（SKILL.md 与 references/kanim.md、references/art-style.md；范例 `skills/oni-art/examples/commercial-induction/`）。

---

## 6. 构建与本地调试

```bash
bash scripts/build-mod.sh all                 # 构建全部（Release）
bash scripts/build-mod.sh IceBox --debug      # 构建单个（Debug）
bash scripts/build-mod.sh IceBox --install    # 构建并安装到 mods\Local\IceBox\
bash scripts/package-mod.sh IceBox            # 构建并打包 dist/IceBox-v<ver>.zip

# 也可以直接使用 dotnet：
dotnet build oniMod.sln -c Release
dotnet build mods/IceBox/IceBox.csproj -c Release -p:InstallMod=true
```

- 本地默认引用游戏安装目录 `OxygenNotIncluded_Data\Managed\*`。
- 首次安装后需在游戏 **主菜单 → 模组** 勾选启用并重启；本地版与已订阅的 Steam 版同 `staticID` 时先停用 Steam 版再测试。
- 排错：`grep -n "\[IceBox\]\|Exception while loading mod" "$ONI_PLAYER_LOG" | tail -30`（日志路径见第 2 节环境表）。
- 若通过 OniMoono 等宿主启动游戏，日志里的 `[engine]` 行属于宿主，不是 mod 报错。

---

## 7. 版本与发布

### 版本规则

- 每个 mod **独立** SemVer（`MAJOR.MINOR.PATCH`），写在 `mods/<ModName>/mod_info.yaml`。
- `MAJOR`：不兼容改动（改 `staticID` 除外——绝不允许；配置/存档结构不兼容）；
- `MINOR`：新增功能、新建筑、新设置项（向后兼容）；
- `PATCH`：修复 bug、数值/文案微调、适配新游戏 build。
- 发布标签格式：**`<ModName>-v<version>`**，例如 `IceBox-v4.1.0`。
- 标签必须与 `mod_info.yaml` 的 `version` 完全一致；`release.yml` 会校验，不一致直接失败。
- 禁止删除/移动已发布标签；发错了就递增 PATCH 重新发。

### 发布命令

```bash
# 例：IceBox 修复一个小问题后发 4.1.1 并推送（推送标签后 CI 自动建 Release）
bash scripts/release.sh IceBox --bump patch --push

# 指定版本号
bash scripts/release.sh loveFromWiki --version 0.2.0 --push

# 只做本地检查
bash scripts/release.sh JetSuitNoExhaust --bump patch --dry-run
```

`release.sh` 的流程：

1. 校验 `mods/<Mod>/` 元数据；
2. 要求工作区干净（除本 mod 的 `mod_info.yaml` 外无未提交改动）；
3. 按 `--bump`/`--version` 更新 `mod_info.yaml`，提交 `release(<Mod>): v<ver>`；
4. 构建并打包 `dist/<Mod>-v<ver>.zip`（压缩包内含顶层 `<Mod>/` 目录）；
5. 创建附注标签 `<Mod>-v<ver>`；
6. `--push` 时推送当前分支和标签 → `.github/workflows/release.yml` 触发：
   校验版本 → 用 `ci-refs/` 构建 → 打包 → `gh release create` 上传 zip 创建 Release。

> 多个 mod 一起发版时，**建议逐个运行 `release.sh ... --push`**，不要一次性同时推送多个标签。GitHub 同时创建多个 Release 偶发 HTTP 5xx；workflow 对 5xx/429/网络错误做了退避重试（15s → 30s → 60s → 120s，最多 5 次），非临时错误（如 422）不会重试。

### 关于 ci-refs

GitHub Actions 的机器上没有安装缺氧，无法访问游戏 `Managed\*`；因此仓库保存了编译所需程序集的一个快照 `ci-refs/`（仅 CI 使用，不进入 mod 包，不进本地构建）。

- 游戏更新后在本机运行 `bash scripts/sync-refs.sh` 刷新并提交；
- 同时核对各 mod 在新 build 上是否仍可编译/运行，并更新 `minimumSupportedBuild`。
- 若以后改用自托管 runner（能访问游戏安装目录），可直接删除 `ci-refs/` 并让 workflow 指向游戏目录。

### 命名与提交规范

提交信息用 Conventional Commits，scope 用 mod 名或仓库级范围：

```
feat(IceBox): 新增冰柜设置项
fix(JetSuitNoExhaust): 适配新版本 Emit 常量
refactor(loveFromWiki): 拆分 WIKI 标签页补丁
docs: 补充开发规范
build: 升级 PLib 到 4.26.0
ci: 标签发布流程
release(IceBox): v4.1.1
```

---

## 8. 提交前检查清单

- [ ] `bash scripts/validate-mod.sh <Mod>` 通过
- [ ] `bash scripts/build-mod.sh <Mod>` 0 警告 0 错误
- [ ] 涉及的 API 已对照当前 build 源码（`.cache/oni-src` 或 `~/.oni-modding/cache/oni-src`）核对
- [ ] `mod_info.yaml` 的 `minimumSupportedBuild`/`version` 已按需更新
- [ ] 未把游戏自带程序集或 `*.pdb`/`*.deps.json` 打进 `dist/*.zip`
- [ ] 本地安装并进游戏验证过关键路径（加载日志无异常、游戏内行为符合预期）
- [ ] `README.md` 模组表/文档同步更新
- [ ] 如改动环境/技能脚本：`bash scripts/doctor.sh` 通过、`bash -n` 语法检查通过

---

## 9. 技能与 AI 协作

- 技能源码在 `skills/`（`oni-modding` / `oni-art`），采用通用 Agent Skills `SKILL.md` 格式，不绑定具体编辑器。
- 多编辑器兼容（克隆即用，全部入库）：
  - 通用指令入口：仓库根 `AGENTS.md`；各工具指针：`CLAUDE.md`、`GEMINI.md`、`QWEN.md`、`CONVENTIONS.md`、`.github/copilot-instructions.md`、`.cursor/rules/`、`.windsurf/rules/`、`.clinerules/`、`.roo/rules/`、`.kilocode/rules/`、`.continue/rules/`。
  - Agent Skills 标准目录 `.agents/skills/oni-modding|oni-art/SKILL.md`（跨编辑器标准，Codex/Cursor/Copilot/Gemini CLI/OpenCode/Amp/Cline 等自动发现）与 `.claude/skills/...`（Claude Code 不扫描 `.agents/skills`）：它们是指向 `skills/<name>/SKILL.md` 的**轻量指针**（保留相同 `name`/`description` frontmatter，正文指引读完整技能），`scripts/install-skills.sh` 不会覆盖/删除它们。
  - 给其它工作区、用户级全局或固定目录发现工具安装完整技能：`bash scripts/install-skills.sh [--target <工作区>] [--global] [--editor agents|claude|cursor|codex|copilot|zcode|all] [--copy|--link|--remove|--list]`；也可使用生态工具 `npx skills add <owner>/<repo>` / `gh skill install <owner>/<repo> <name> --agent <host>`。
- 技能依赖的外部工具（dnSpyEx / kanimal-cli / AssetStudioModCLI / `@napi-rs/canvas`）**不入库**：新环境运行 `bash scripts/bootstrap.sh` 安装到工具目录，`bash scripts/doctor.sh` 自检；`skills/` 与 `scripts/` 统一通过 `ONI_ROOT` / `ONI_GAME_DIR` / `ONI_DATA_DIR` / `ONI_LOCAL_MODS_DIR` / `ONI_TOOLS_DIR` / `ONI_CACHE_DIR` 环境变量解析路径（见第 2 节）。
- 技能目录与约定：
  - `skills/oni-modding/SKILL.md`：源码查询（`oni-src.sh`）、官方中文名词（游戏 `.po`）、mod 模板与构建安装、加载规则与常见坑。
  - `skills/oni-art/SKILL.md`：手绘风 canvas 库 `ink.mjs`、原版建筑图标画风（`references/art-style.md` + 参考图）、kanim 打包/拆包（`kanim-pack.mjs` / `kanim-extract.mjs`）、复制人交互动画（`references/kanim.md` 第 6 节）、范例 `examples/`。
- 修改技能或工具脚本时，同步检查 `AGENTS.md`、本文件与 `README.md` 中的路径/命令是否仍准确，并跑一遍 CI 的 `skills-check`。

---

## 10. 许可证与合规

- 代码许可：根目录 `LICENSE.txt`（MIT，Copyright (c) 2026 Charles-LF）。
- 缺氧 mod 基于 Klei 的游戏程序集运行，还须遵守 [Klei General Mod and UGC Guidelines](https://support.klei.com/hc/en-us/articles/27787028069012-General-Mod-and-UGC-Guidelines)：
  - 禁止出售 mod、付费墙、付费抢先体验/赞助者专享内容（可以接受捐赠，但不得以捐赠解锁功能）；
  - 禁止混淆代码；
  - 复用他人素材/代码必须获得许可并署名；
  - 不把不属于你的游戏代码/素材打包进 mod 或发布包。
  - 该非商用限制叠加在 MIT 之上；MIT 的出售许可不适用于 Klei 的游戏代码与素材。
- 随包分发的第三方组件（目前为 `PLib.dll`，MIT，© Peter Han）必须在发布包中附带版权与许可声明：由 `scripts/package-mod.sh` 自动把根目录 `THIRD-PARTY-NOTICES.md` 放入包含 `PLib.dll` 的 zip。新增其他第三方依赖时同步更新该文件。
- `ci-refs/` 与 `ci-refs/MANIFEST.sha256` 只用于 CI 编译，不得进入发布包；公开仓库分发游戏程序集存在版权风险，若要彻底规避可改用私有仓库 / 自托管 runner / 仅本机构建。
