---
name: oni-modding
description: Use when creating, modifying, debugging, building or installing Oxygen Not Included (缺氧 / ONI) mods, or when looking up ONI game source code (Assembly-CSharp / Assembly-CSharp-firstpass decompiled source, building/element configs, Harmony patches, KMod.UserMod2, mod.yaml, local mods). Also use when asked what an ONI class/method/field does or how the game implements a mechanic.
---

# 缺氧（Oxygen Not Included）Mod 开发

本 skill 自带：源码查询脚本、编译/安装脚手架、可直接复制的 mod 模板。位于仓库 `skills/oni-modding/`，可在任意目录使用（路径由 `scripts/_env.sh` 解析，支持环境变量覆盖）。

> 在 mod 仓库中使用时，先读仓库根 `AGENTS.md`（通用 AI 指南）与 `docs/DEVELOPMENT.md`（仓库规范/发布流程）；在仓库里新建 mod 会建到 `mods/<ModName>/` 并加入解决方案。独立使用本 skill（非仓库环境）时则建在当前目录。

## 0. 环境准备

```bash
bash scripts/bootstrap.sh      # 在 mod 仓库根运行：安装 dnSpyEx / kanimal-cli 等外部工具到 .tools（幂等）
bash scripts/doctor.sh         # 环境自检（游戏目录、.NET SDK、工具、源码缓存）
bash skills/oni-modding/scripts/oni-src.sh reindex   # 首次反编译游戏源码（约 3 分钟）
```

脚本使用以下环境变量，未设置时自动探测常见路径：

| 项 | 环境变量 | 默认 / 说明 |
|---|---|---|
| 游戏目录 | `ONI_GAME_DIR` | 自动探测 Steam 常见安装目录（如 `D:\Program Files (x86)\Steam\steamapps\common\OxygenNotIncluded`）；当前针对 build **766861** |
| 游戏程序集 | — | `<游戏目录>/OxygenNotIncluded_Data/Managed/`：`Assembly-CSharp.dll`（主逻辑）、`Assembly-CSharp-firstpass.dll`、`0Harmony.dll`（**Harmony 2.4.2，命名空间 `HarmonyLib`**）、`UnityEngine*.dll` |
| 数据目录（`Util.RootFolder()`） | `ONI_DATA_DIR` | 自动探测 `<文档>\Klei\OxygenNotIncluded`（本机“文档”可能被重定向到其它盘）；`KMod.Manager.GetDirectory()` = 此目录 + `mods/` |
| 本地 mod 目录 | `ONI_LOCAL_MODS_DIR`（旧别名 `ONI_LOCAL_MODS`） | `<数据目录>/mods/Local/<文件夹>/`（`Global.cs:348` 注册；`mods/Dev` 也会被扫描，`Local` 足够） |
| 已装 Steam mod | — | `<数据目录>/mods/Steam/<workshopId>/`（含 `PLib.dll`，多个 mod 随包附带） |
| 启用状态 | — | `<数据目录>/mods/mods.json`（游戏自己维护，不要手改，进游戏“模组”菜单启用/重启） |
| 游戏日志 | `ONI_PLAYER_LOG` | 默认 `%LOCALAPPDATA%\..\LocalLow\Klei\Oxygen Not Included\Player.log`（上一份 `Player-prev.log`） |
| 工具目录 | `ONI_TOOLS_DIR` | 默认 `<仓库>/.tools`，仓库外 `~/.oni-modding/tools`（由 `scripts/bootstrap.sh` 安装） |
| 缓存目录 | `ONI_CACHE_DIR` | 默认 `<仓库>/.cache`，仓库外 `~/.oni-modding/cache` |
| 构建工具链 | `DOTNET_ROOT` / `PATH` | .NET SDK 10.x；脚本会依次尝试 `PATH`、`DOTNET_ROOT`、`~/.dotnet`、`C:\Program Files\dotnet` |

## 1. 查游戏源码（核心能力）

用 dnSpyEx 把两个程序集反编译到 **`$ONI_CACHE_DIR/oni-src/`**（默认 `~/.cache` 或 `~/.oni-modding/cache`，已去掉 `// Token:` 噪声注释）：

- `Assembly-CSharp/` — 4500+ 个 `.cs`，全局命名空间的类型在根目录，带命名空间的在子目录（如 `KMod/UserMod2.cs`、`KMod/DLLLoader.cs`、`Global.cs`）
- `Assembly-CSharp-firstpass/` — 3500+ 个 `.cs`（worldgen / ProcGen 等）

直接用 `Read` / `Grep` 或 `bash` 搜索读 `$ONI_CACHE_DIR/oni-src/...`，或者用脚本（在任意目录可执行）：

```bash
S=skills/oni-modding/scripts/oni-src.sh
$S show LiquidConditionerConfig      # 输出类型完整源码（支持 KMod.UserMod2 这种带命名空间写法；嵌套类型也能找到）
$S find LiquidConditioner            # 按类名/文件名找（列出文件路径）
$S grep 'EnergyConsumptionWhenActive' # 全文正则检索，输出 文件:行:内容；可追加 grep 参数如 -C 3
$S check                             # 检查缓存是否与当前游戏程序集一致
$S reindex                           # 游戏更新后重建缓存（Assembly-CSharp 约 2 分钟，firstpass 约 45 秒）
```

注意：

- 反编译代码逻辑准确，但局部变量名是 `text` / `num` / `num2`，需要结合上下文读。
- `show/find/grep` 会自动检查游戏 `Assembly-CSharp.dll` 的修改时间/大小；若游戏更新了会提示 `reindex`。
- 需要 GUI 浏览时可运行 `$ONI_TOOLS_DIR/dnspy/dnSpy.exe`（dnSpyEx）。
- 只反编译了游戏自带程序集；PLib 等 mod 的源码不在此缓存，需要时用 `$ONI_TOOLS_DIR/dnspy/dnSpy.Console.exe -t <Type> --asm-path <mod目录> <mod的dll>` 单独查。

### 1.1 官方名称/术语：以翻译文件为准

回答关于建筑、状态、家务、效果等游戏内名词的问题时，**必须使用翻译文件里的官方中文名**（界面实际显示的文字），不要用代码 ID、英文直译或社区俗称。例如 `Campfire` 的官方中文名是“柴火炉”而不是“篝火”。

本地化文件位于 `<游戏目录>/OxygenNotIncluded_Data/StreamingAssets/strings/`：

```
strings_preinstalled_zh_klei.po   # 简中（中文问题默认用这个）
strings_preinstalled_ko_klei.po   # 韩文
strings_preinstalled_ru_klei.po   # 俄文
strings_template.pot              # 英文模板（msgid）
```

查法：`.po` 的 `msgctxt` 就是反编译源码里 `STRINGS.*` 的完整键路径（如 `STRINGS.DUPLICANTS.CHORES.RECOVERWARMTH.NAME`、`STRINGS.BUILDINGS.PREFABS.CAMPFIRE.NAME`），`msgid` 是英文，`msgstr` 是官方译文；若 `msgstr` 为空则回退到 `msgid`。搜索时先按源码里的 `LocString` 类名或 `CreateStatusItem`/`ChoreTypes` 的 ID 找到键，再查翻译：

```bash
PO="$ONI_GAME_DIR/OxygenNotIncluded_Data/StreamingAssets/strings/strings_preinstalled_zh_klei.po"
grep -n -A2 -B1 'msgctxt "STRINGS.BUILDINGS.PREFABS.CAMPFIRE.NAME"' "$PO"
# msgid "<link=\"CAMPFIRE\">Wood Heater</link>"
# msgstr "<link=\"CAMPFIRE\">柴火炉</link>"
```

注意 `msgstr` 里可能带 `<link="...">`、`<style=...>` 等标记，回答时剥掉标记只保留文字；同一名词的 NAME / TOOLTIP / DESCRIPTION 分开查，不要互相顶替。常见误译：代码里的 `Chore` / `ChoreType` 指复制人要执行的“任务/工作/杂务”（官方译文随语境用“任务”“杂务”“工作”），不要译成“家务”。

## 2. 写一个 mod 的标准流程

### 2.1 新建工程

```bash
skills/oni-modding/scripts/oni-new-mod.sh MyMod YourName.MyMod "我的模组" "描述"
```

- 仓库内（存在 `mods/`）会生成到 `mods/MyMod/`，并提示 `dotnet sln oniMod.sln add mods/MyMod/MyMod.csproj`；
- 非仓库环境生成到 `<当前目录>/MyMod/`。

模板内容（来自 `assets/ModTemplate/`）：

```
ModName/
  ModName.csproj     # netstandard2.1，引用 Managed 下游戏 DLL（Private=false，不打包）
  ModInfo.cs         # 入口：唯一一个 KMod.UserMod2 子类
  mod.yaml           # title / description / staticID
  mod_info.yaml      # APIVersion: 2 / supportedContent: ALL / minimumSupportedBuild: 766861 / version
  ExamplePatch.cs.example   # Harmony 补丁示例（不会被编译，用的时候改成 .cs）
```

### 2.2 入口与加载规则（已从源码 `KMod/DLLLoader.cs`、`KMod/UserMod2.cs`、`KMod/Mod.cs` 核实）

- 游戏只加载 **mod 根目录这一层** 的 `*.dll`（`DirectoryInfo.GetFiles()`，不递归子目录）；`._` 开头的忽略。
- Harmony ID 就是 `mod.yaml` 里的 `staticID`（`Mod.cs:764` 传入 `this.staticID`）。
- 每个 DLL **只能有一个** `KMod.UserMod2` 子类，多了直接 `LogError("Found more than one class inheriting `UserMod2`...")` 并中止加载；没有的话（Dev 模式）自动 new 一个空 `UserMod2`。
- 入口 API：
  ```csharp
  namespace KMod {
      public class UserMod2 {
          public Assembly assembly { get; set; }
          public string path { get; set; }
          public Mod mod { get; set; }
          public virtual void OnLoad(Harmony harmony) { harmony.PatchAll(this.assembly); } // base 已含 PatchAll
          public virtual void OnAllModsLoaded(Harmony harmony, IReadOnlyList<Mod> mods) { }
      }
  }
  ```
  重写 `OnLoad` 时要么调用 `base.OnLoad(harmony)`，要么自己 `harmony.PatchAll(assembly)`；跨 mod 引用（别的 mod 加的建筑/元素）放 `OnAllModsLoaded`。
- 加载异常会被捕获并记录：日志出现 `Exception while loading mod <staticID> at <path>.` 时去 `Player.log` 看完整堆栈。

### 2.3 修改游戏行为

- 优先用 Harmony **Postfix/Prefix**，少用 Transpiler（易碎）。`using HarmonyLib;`
- 改配置类（建筑、元素、配方、世界生成）通常 patch `*Config` 的方法：
  - `IBuildingConfig.CreateBuildingDef()` 返回 `BuildingDef`（例：`LiquidConditionerConfig.cs` 里就是设 `EnergyConsumptionWhenActive = 1200f` 等）
  - `ConfigureBuildingTemplate(GameObject, Tag)`、`DoPostConfigureComplete(GameObject)`
  - `ElementLoader`/`Elements`（元素定义）、`RecipeManager`/`ComplexRecipe`（配方）等 — 用 `oni-src.sh` 查准确签名再写
- 私有成员：`AccessTools.Field/Method`，或 `[HarmonyPatch]` 手写 `TargetMethod()`；Prefix 里改参数用 `__instance` / `___私有字段名` / `ref __result`。
- 不要引用或打包 `Assembly-CSharp.dll`、`0Harmony.dll`、`UnityEngine*.dll`（`Private=false`，游戏自带）。
- 需要其他 Unity 模块类型时，把 `Managed/` 下对应 `UnityEngine.*Module.dll` 加进 csproj 的 `<Reference>`。

### 2.4 构建

```bash
# 仓库内：
bash scripts/build-mod.sh MyMod --install     # 构建并安装到 mods\Local\MyMod\
# 或直接在工程目录：
dotnet build                                  # 首次约 15 秒（restore），之后 1 秒左右；输出 bin\Debug\MyMod.dll
dotnet build -c Release -p:InstallMod=true    # 构建并自动复制 dll+mod.yaml+mod_info.yaml 到 LocalModsDir\MyMod\
```

- 找不到 dotnet 时：`export PATH="$PATH:$HOME/.dotnet"`（或安装 .NET SDK 10.x）。
- `GameDir` / `LocalModsDir` 会读取 `ONI_GAME_DIR` / `ONI_LOCAL_MODS_DIR` / `ONI_DATA_DIR` 环境变量；也可用 `-p:GameDir=... -p:LocalModsDir=...` 覆盖。
- `bin/Release` 里还会生成 `*.deps.json` / `*.pdb`：安装脚本和 `InstallMod` 目标只复制 `*.dll` 与两个 yaml，`deps.json` 不需要进 mod 目录。

### 2.5 安装 & 生效

```bash
# 方式 A：构建时自动安装（见上）
# 方式 B：脚本安装指定工程（默认取 bin/Release，没有则 bin/Debug）
skills/oni-modding/scripts/oni-install.sh MyMod
# 方式 C：手动拷贝到 $ONI_LOCAL_MODS_DIR/MyMod/
cp MyMod/bin/Debug/MyMod.dll MyMod/mod.yaml MyMod/mod_info.yaml "$ONI_LOCAL_MODS_DIR/MyMod/"
```

- 目标目录名 = mod 文件夹名（建议与项目名一致）；`mod.yaml` 和 `mod_info.yaml` 必须和 DLL 同级。
- 首次安装后进入游戏 **主菜单 → 模组 → 勾选启用**（本地 mod 在对应列表里），按提示重启/重载；之后改代码只需重新 build + 重启游戏。
- 生效验证：`Player.log` 里应出现 `Loading MOD dll: MyMod.dll` 和你在 `OnLoad` 里打的日志；报错/无效果就 `grep -n "MyMod\|Exception while loading mod" "$ONI_PLAYER_LOG" | tail -30`。
- 下载来的 DLL 若被 Windows 标记阻止，`Unblock-File` 处理（自己编译的一般没有）。

### 2.6 元数据格式（对照已装 mod 核实）

`mod.yaml`：
```yaml
title: "MyMod"
description: "我的模组"
staticID: "YourName.MyMod"
```
`mod_info.yaml`：
```yaml
APIVersion: 2
supportedContent: ALL
minimumSupportedBuild: 766861
version: 0.1.0
```
- `staticID` 全局唯一，也是 Harmony ID 与启用状态的键；改了之后游戏会当作新 mod（`Mod.cs:173` 会对旧的 label 与 mod.yaml 不一致给出提示并改用 mod.yaml 的）。
- 本地化翻译放 `<mod>/Translations/<lang>.po`（如 `zh.po`），参考已装 Steam mod 下的 `Translations/`。

## 3. 常见坑

- DLL 放在子文件夹里不会被加载。
- 同一个 DLL 里两个 `UserMod2` 子类 → 整个 mod 中止加载。
- 忘了 `base.OnLoad(harmony)` 又没自己 `PatchAll` → DLL 加载了但补丁不生效（日志里能看到 loaded）。
- `using Harmony;` 是旧版写法，本作是 `using HarmonyLib;`。
- 补丁里的类型/方法签名必须对照 **当前游戏 build（本仓库维护 766861）** 的源码（用 `oni-src.sh show`），版本更新后先 `reindex` 再核对。
- 日志里可能存在启动宿主（如 OniMoono）的运行时提示，属于宿主输出，不一定是你的 mod 报错；先看 `Exception while loading mod` / 自己的日志前缀。
- 不要编辑 `mods.json` 来强制启用（游戏退出时会覆盖）；用游戏内模组界面。
- 环境/工具缺失先运行 `bash scripts/doctor.sh`，再按提示 `bash scripts/bootstrap.sh`。
