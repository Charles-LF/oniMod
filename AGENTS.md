# AGENTS.md —— 缺氧（Oxygen Not Included）mod 仓库通用 AI 指南

本仓库是缺氧 mod 集合（SDK-style C# / `netstandard2.1`，针对游戏 build 766861 维护），并自带完整的开发、源码查询、贴图/动画技能。**克隆仓库后，任何 AI 编码代理或编辑器都应按本文件工作，无需额外配置。**

## 1. 开始前必读

1. 处理缺氧 mod 相关任务前，阅读 **`skills/oni-modding/SKILL.md`**（创建/修改/调试/构建/安装 mod、查游戏源码、官方中文名词）。
2. 涉及贴图、图标、动画（kanim）时，阅读 **`skills/oni-art/SKILL.md`**（附 `references/art-style.md`、`references/kanim.md`）。
3. 开发规范、版本与发布流程见 **`docs/DEVELOPMENT.md`**。

技能目录 `skills/` 是通用 Markdown + 脚本，不绑定特定编辑器。仓库同时内置了多种自动发现入口，克隆即用：

| 入口 | 适用工具 |
|---|---|
| `AGENTS.md` | Codex、Cursor、ZCode、Windsurf、Cline、Roo 等通用 AI 入口 |
| `CLAUDE.md` / `GEMINI.md` / `QWEN.md` / `CONVENTIONS.md` / `.github/copilot-instructions.md` | Claude Code、Gemini CLI、Qwen Code、Aider、GitHub Copilot |
| `.agents/skills/oni-*/SKILL.md`（Agent Skills 跨编辑器标准，指向 `skills/` 正文） | Codex、Cursor、GitHub Copilot、Gemini CLI/OpenCode/Amp/Cline 等支持 Agent Skills 标准的工具 |
| `.claude/skills/oni-*/SKILL.md`（指向 `skills/` 正文） | Claude Code（不扫描 `.agents/skills`） |
| `.cursor/rules/`、`.windsurf/rules/`、`.clinerules/`、`.roo/rules/`、`.kilocode/rules/`、`.continue/rules/` | 各编辑器规则文件（极简指针，指向 AGENTS.md 与 skills/） |

不支持自动发现的工具/版本：直接让它读 `AGENTS.md` 或 `skills/<name>/SKILL.md` 即可；也可运行 `bash scripts/install-skills.sh`（本机/其它工作区/`--global` 用户级）生成 `.agents/skills`、`.claude/skills`、`.zcode/skills` 等完整技能链接或副本。

## 2. 新环境初始化

```bash
bash scripts/bootstrap.sh     # 幂等安装外部工具（dnSpyEx / kanimal-cli / AssetStudioModCLI / @napi-rs/canvas）
bash scripts/doctor.sh        # 环境自检：游戏目录、.NET SDK、Node、工具、源码缓存
```

- 工具装在 `<仓库>/.tools`（不入 git，可用 `ONI_TOOLS_DIR` 覆盖）；缓存默认 `<仓库>/.cache`（或 `~/.oni-modding/cache`）。
- 环境变量覆盖：`ONI_GAME_DIR`（游戏安装目录）、`ONI_DATA_DIR`（`Klei/OxygenNotIncluded`）、`ONI_LOCAL_MODS_DIR`（本地 mod 目录）、`ONI_TOOLS_DIR`、`ONI_CACHE_DIR`、`ONI_KANIMAL`、`ONI_DNSPY`、`DOTNET_ROOT`。脚本和 MSBuild（`Directory.Build.props`）都会读取这些变量，未设置时自动探测常见 Steam/文档路径。
- 源码查询缓存首次需反编译（约 3 分钟）：`bash skills/oni-modding/scripts/oni-src.sh reindex`。

## 3. 常用命令

```bash
# 构建 / 安装 / 打包 / 校验
bash scripts/build-mod.sh <Mod> --install     # 构建并安装到 mods\Local\<Mod>\
bash scripts/build-mod.sh all                 # 构建全部 mod
bash scripts/build-mod.sh <Mod> --ci          # 用 ci-refs/ 快照构建（无游戏目录也可）
bash scripts/package-mod.sh <Mod>             # 生成 dist/<Mod>-v<version>.zip
bash scripts/validate-mod.sh <Mod>            # 校验 mod.yaml / mod_info.yaml / 结构
bash scripts/release.sh <Mod> --bump patch --push   # 改版本 + 提交 + 打标签触发 Release（需用户明确要求）

# 查游戏源码（build 766861）
S=skills/oni-modding/scripts/oni-src.sh
$S show <TypeName>       # 输出反编译源码（支持 KMod.UserMod2 等）
$S find <regex>          # 按类名/文件名查找
$S grep '<regex>' -C 2   # 全文检索
$S check                 # 检查源码缓存是否与游戏程序集一致

# 贴图 / 动画打包与拆包
node skills/oni-art/scripts/kanim-pack.mjs <art.json> --preview
node skills/oni-art/scripts/kanim-extract.mjs <kanim目录> [输出目录]

# 给其它工作区 / 用户全局安装完整技能（可选；本仓库已内置 .agents/skills 与 .claude/skills 指针，无需安装）
bash scripts/install-skills.sh --target <其它工作区> [--editor agents|claude|cursor|codex|copilot|zcode|all] [--copy]
bash scripts/install-skills.sh --global [--editor ...]   # 装到 ~/.agents/skills、~/.claude/skills 等，所有项目可用
bash scripts/install-skills.sh --remove [--target <dir> | --global]
```

## 4. 仓库结构

```
mods/<Mod>/                各个 mod（<Mod>.csproj、ModInfo.cs、Patches/、art/、anim/、Localization/、mod.yaml、mod_info.yaml）
skills/oni-modding/        源码查询/mod 开发技能（SKILL.md、scripts/、assets/ModTemplate/）
skills/oni-art/            贴图/动画技能（SKILL.md、scripts/、references/、examples/）
scripts/                   仓库脚本：build/package/release/validate/sync-refs + bootstrap/doctor/install-skills
docs/DEVELOPMENT.md        开发规范（含目录约定、贴图动画、版本发布）
ci-refs/                   仅 CI 构建用的游戏程序集引用快照
Directory.Build.props/.targets  共享 MSBuild 配置（从环境变量/默认路径取 GameDir、LocalModsDir）
AGENTS.md                  本文件（任意 AI / 编辑器的通用入口）
```

## 5. 硬性规则

- **语言**：与用户交流默认使用中文。
- **游戏内名词**：回答建筑、状态、任务、效果等游戏内名词时使用官方中文译名（以游戏 `OxygenNotIncluded_Data/StreamingAssets/strings/strings_preinstalled_zh_klei.po` 的 `msgstr` 为准），不用代码 ID、英文直译、自造意译或社区俗称。
- **游戏 API**：以当前游戏 build（766861）为准，写补丁前先用 `oni-src.sh show` 核对类名/方法签名/私有字段；游戏更新后先 `reindex`。
- **mod 结构**：每个 DLL 只能有一个 `KMod.UserMod2` 子类；`mod.yaml` 的 `staticID` 全局唯一；`mod_info.yaml` 需 `APIVersion: 2`、`minimumSupportedBuild`、`version`；不要把游戏自带程序集（`Assembly-CSharp*`、`0Harmony`、`UnityEngine*`）打进 mod；本地 mod 目录里 DLL 必须在 mod 根目录。
- **贴图/动画**：源文件放 `mods/<Mod>/art/<name>/`（`draw.mjs` + `<name>.art.json` + `sprites/`），用 `skills/oni-art/scripts/kanim-pack.mjs` 生成 `<mod>/anim/assets/<name>/`；**不要手写或修改 `_anim.bytes` / `_build.bytes`**；画风按 `skills/oni-art/references/art-style.md`（原版建筑图标手绘风），生成后必须看图自检。
- **许可证**：仓库代码 MIT + Klei 非商用声明（见 `LICENSE.txt`、`THIRD-PARTY-NOTICES.md`），不得加入与 Klei 指南冲突的付费/混淆内容。
- **版本与发布**：每个 mod 在 `mod_info.yaml` 独立维护 `<X.Y.Z>`；发布标签 `<ModName>-v<X.Y.Z>` 触发 GitHub Actions 构建并创建 Release。不要手动改发布产物。
- **Git 提交**：不要添加 AI 协作者署名或 `Co-authored-by` 等 trailer，作者/提交者使用用户本人身份；**只在用户明确要求时 commit / push / 发版**。
- **不要提交** `.tools/`、`.cache/`、`dist/`、`.zcode/`、`.claude/`、`.cursor/`、`.codex/` 等本地目录（已在 `.gitignore`）。

## 6. 技能工作方式（给 AI 代理）

- 技能正文在 `skills/<name>/SKILL.md`（YAML frontmatter：`name` / `description`）。开始对应领域任务前先读对应 `SKILL.md`，再按其中流程使用 `scripts/` 里的工具。
- 已提交的 `.agents/skills/<name>/SKILL.md`（跨编辑器 Agent Skills 标准）与 `.claude/skills/<name>/SKILL.md` 只是指向 `skills/<name>/SKILL.md` 的指针；若自动加载了指针，请立即按指示阅读 `skills/` 下的完整正文与脚本。
- 脚本通过 `skills/oni-modding/scripts/_env.sh` 与 `skills/oni-art/scripts/_lib.mjs` 解析路径，可在仓库内或其它目录运行；需要新工具时调用 `bash scripts/bootstrap.sh`。
- 其它工作区或用户级全局使用：`bash scripts/install-skills.sh --target <工作区>` 或 `--global`（生成 `.agents/skills`、`.claude/skills`、`.cursor/skills`、`.zcode/skills` 等链接/副本；仓库内置指针不会被覆盖或删除）。
- 遇到环境/工具报错，先运行 `bash scripts/doctor.sh` 定位；游戏日志路径见 `ONI_PLAYER_LOG`（默认 `%LOCALAPPDATA%\..\LocalLow\Klei\Oxygen Not Included\Player.log`）。
