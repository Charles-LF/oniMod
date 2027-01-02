# oniMod

缺氧（Oxygen Not Included）自定义模组集合。SDK-style 工程，针对当前游戏版本 build 766861 维护；仓库自带可直接被任意 AI / 编辑器使用的开发与美术技能。

- 人类开发规范与发布流程：**[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**
- 任意 AI / 编辑器入口：**[AGENTS.md](AGENTS.md)**（技能索引、环境初始化、硬性规则）
- 技能目录：**[skills/oni-modding](skills/oni-modding/SKILL.md)**（mod 开发 / 游戏源码查询）、**[skills/oni-art](skills/oni-art/SKILL.md)**（贴图与 kanim 动画）

## 快速开始（新克隆 / 新机器）

```bash
bash scripts/bootstrap.sh     # 安装外部工具：dnSpyEx / kanimal-cli / AssetStudioModCLI / @napi-rs/canvas（幂等）
bash scripts/doctor.sh        # 环境自检：游戏目录、.NET SDK、Node、工具、源码缓存
```

需要：.NET SDK 10.x、Node.js（画图技能用）、Windows + Git Bash（或 Linux/macOS 上的 bash；本地构建/安装需要游戏）。工具装在仓库 `.tools/`（不入库），可自动下载；离线时用 `ONI_DNSPY_ZIP` / `ONI_KANIMAL_ZIP` / `ONI_ASSETSTUDIO_ZIP` 指定本地压缩包。

## 模组

| 目录 | staticID | 版本 | 说明 |
|---|---|---|---|
| [`mods/IceBox`](mods/IceBox) | `IceBox` | 4.1.1 | 新增 3x3 冰柜建筑，并可配置原版冰箱/冰柜的容量、耗电、发热、内部温度（PLib 设置面板） |
| [`mods/JetSuitNoExhaust`](mods/JetSuitNoExhaust) | `Charles.JetSuitNoExhaust` | 0.0.2 | 喷气服飞行时不排放二氧化碳 |
| [`mods/loveFromWiki`](mods/loveFromWiki) | `Charles.LoveFromWiki` | 0.1.1 | 详情面板追加 WIKI 标签页，跳转到缺氧中文维基（BWiki / wiki.gg） |

## 目录结构

```
AGENTS.md / CLAUDE.md / GEMINI.md / .github/copilot-instructions.md  # 任意 AI / 编辑器入口
skills/                    可移植 AI 技能（标准 SKILL.md）
  oni-modding/             mod 开发、游戏源码查询（oni-src.sh）、官方中文名词
  oni-art/                 贴图/动画（手绘风 canvas 库、kanim 打包/拆包、示例与参考图）
mods/<ModName>/            各个 mod：<ModName>.csproj、ModInfo.cs、Patches/、art/、anim/、mod.yaml、mod_info.yaml …
scripts/                   构建/打包/发布/校验/同步引用 + bootstrap.sh、doctor.sh、install-skills.sh
docs/DEVELOPMENT.md        开发规范
ci-refs/                   仅 CI 编译用的游戏程序集引用快照
Directory.Build.props / Directory.Build.targets   共享构建配置（读取 ONI_GAME_DIR 等环境变量）
.github/workflows/         ci.yml（逐 mod 构建）/ release.yml（标签触发发布）
oniMod.sln
```

## 构建与安装

```bash
bash scripts/build-mod.sh all                 # 构建全部 mod
bash scripts/build-mod.sh IceBox --install    # 构建单个并安装到 <数据目录>/mods/Local/IceBox/
bash scripts/build-mod.sh IceBox --ci         # 用 ci-refs/ 快照构建（不依赖游戏目录）
bash scripts/package-mod.sh IceBox            # 构建并打包 dist/IceBox-v4.1.1.zip
```

或直接使用 `dotnet`：

```bash
dotnet build oniMod.sln -c Release
dotnet build oniMod.sln -c Release -p:InstallMod=true
```

路径默认自动探测常见 Steam/文档位置；可用环境变量或 MSBuild 参数覆盖：

| 路径 | 环境变量 | MSBuild 参数 |
|---|---|---|
| 游戏安装目录 | `ONI_GAME_DIR` | `-p:GameDir=...` |
| 本地 mod 目录 | `ONI_LOCAL_MODS_DIR`（或 `ONI_DATA_DIR`） | `-p:LocalModsDir=...` |
| 工具 / 缓存目录 | `ONI_TOOLS_DIR` / `ONI_CACHE_DIR` | — |

安装后在游戏 **主菜单 → 模组** 启用并重启；日志路径见 `ONI_PLAYER_LOG`（默认 `%LOCALAPPDATA%\..\LocalLow\Klei\Oxygen Not Included\Player.log`）。

## 给 AI / 其它编辑器使用

仓库自带多种自动发现入口，** clone 后无需配置**（都指向 `AGENTS.md` 与 `skills/` 真源）：

| 入口 | 适用工具 |
|---|---|
| `AGENTS.md` | Codex、Cursor、ZCode、Windsurf、Cline、Roo 等通用 AI 入口 |
| `CLAUDE.md` / `GEMINI.md` / `QWEN.md` / `CONVENTIONS.md` / `.github/copilot-instructions.md` | Claude Code、Gemini CLI、Qwen Code、Aider、GitHub Copilot |
| `.agents/skills/oni-*/SKILL.md` | 支持 Agent Skills 标准的工具：Codex、Cursor、GitHub Copilot、Gemini CLI、OpenCode、Amp、Cline 等 |
| `.claude/skills/oni-*/SKILL.md` | Claude Code（不扫描 `.agents/skills`） |
| `.cursor/rules/`、`.windsurf/rules/`、`.clinerules/`、`.roo/rules/`、`.kilocode/rules/`、`.continue/rules/` | 各编辑器规则文件（指针） |

- 不支持自动发现的工具：让它直接读 `AGENTS.md` 或 `skills/<name>/SKILL.md`。
- 给其它工作区 / 用户级全局 / 固定目录发现的编辑器安装完整技能（`--editor agents|claude|cursor|codex|copilot|zcode|all`，默认链接，可 `--copy`）：
  ```bash
  bash scripts/install-skills.sh --target <其它工作区>
  bash scripts/install-skills.sh --global          # ~/.agents/skills、~/.claude/skills 等，所有项目可用
  bash scripts/install-skills.sh --remove [--target <dir> | --global]
  ```
- 第三方生态也可用：Vercel `npx skills add <owner>/<repo>` 或 GitHub CLI `gh skill install <owner>/<repo> <name> --agent <host>` 会按各自工具的目录把技能装好。
- 典型流程：
  - 查游戏源码 / 写补丁：`skills/oni-modding/SKILL.md` → `skills/oni-modding/scripts/oni-src.sh show <Type>`
  - 画贴图 / 打包 kanim：`skills/oni-art/SKILL.md` → `node skills/oni-art/scripts/kanim-pack.mjs <art.json> --preview`
  - 示例：`skills/oni-art/examples/commercial-induction/`（完整手绘风建筑）、`examples/demo-building/`（最小打包流程）

## 发布

每个 mod 独立版本号，写在各自的 `mod_info.yaml` 中；标签格式 `<ModName>-v<X.Y.Z>`。

```bash
bash scripts/release.sh IceBox --bump patch --push
```

推送标签后 GitHub Actions 会构建该 mod 的 `dist/<ModName>-v<X.Y.Z>.zip` 并创建对应的 GitHub Release。完整流程见 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#7-版本与发布)。

## 许可证

- 本仓库代码采用 **MIT License**，见 [LICENSE.txt](LICENSE.txt)。
- 缺氧 mod 基于 Klei Entertainment 的游戏程序集构建，依据 [Klei General Mod and UGC Guidelines](https://support.klei.com/hc/en-us/articles/27787028069012-General-Mod-and-UGC-Guidelines) 分发：**禁止付费/付费墙/付费抢先体验，禁止混淆代码**；该非商用限制叠加在 MIT 之上，MIT 的出售许可不适用于属于 Klei 的游戏代码与素材。
- 发布包内随附的第三方组件（`PLib.dll`）的许可声明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，打包时会一并放入 zip。
