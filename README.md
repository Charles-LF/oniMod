# oniMod

缺氧（Oxygen Not Included）自定义模组集合。SDK-style 工程，针对当前游戏版本 build 766861 维护。

开发与发布规范见 **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**。

## 模组

| 目录 | staticID | 版本 | 说明 |
|---|---|---|---|
| [`mods/IceBox`](mods/IceBox) | `IceBox` | 4.1.0 | 新增 3x3 冰柜建筑，并可配置原版冰箱/冰柜的容量、耗电、发热、内部温度（PLib 设置面板） |
| [`mods/JetSuitNoExhaust`](mods/JetSuitNoExhaust) | `Charles.JetSuitNoExhaust` | 0.0.2 | 喷气服飞行时不排放二氧化碳 |
| [`mods/loveFromWiki`](mods/loveFromWiki) | `Charles.LoveFromWiki` | 0.1.0 | 详情面板追加 WIKI 标签页，跳转到缺氧中文维基（BWiki / wiki.gg） |

## 目录结构

```
.github/workflows/   ci.yml（逐 mod 构建）/ release.yml（标签触发发布）
ci-refs/             仅 CI 编译用的游戏程序集引用快照（本地开发仍用游戏安装目录）
docs/DEVELOPMENT.md  开发规范
mods/<ModName>/      各个 mod：<ModName>.csproj、ModInfo.cs、Patches/、mod.yaml、mod_info.yaml …
scripts/             构建 / 打包 / 发布 / 校验 / 同步引用 脚本
Directory.Build.props / Directory.Build.targets   共享构建配置
oniMod.sln
```

## 构建

需要 .NET SDK 10.x（本机在 `C:\Users\Charles\.dotnet`，脚本会自动把该目录加入 PATH）。

```bash
bash scripts/build-mod.sh all                 # 构建全部 mod
bash scripts/build-mod.sh IceBox --install    # 构建单个并安装到 mods\Local\IceBox\
bash scripts/package-mod.sh IceBox            # 构建并打包 dist/IceBox-v4.1.0.zip
```

或直接使用 `dotnet`：

```bash
dotnet build oniMod.sln -c Release
dotnet build oniMod.sln -c Release -p:InstallMod=true   # 安装到 mods\Local\<工程名>\
```

默认路径：游戏 `D:\Program Files (x86)\Steam\steamapps\common\OxygenNotIncluded`，本地 mod `D:\Documents\Klei\OxygenNotIncluded\mods\Local\`。可用 `-p:GameDir=...` / `-p:LocalModsDir=...` 覆盖。

安装后在游戏 **主菜单 → 模组** 启用并重启；日志见 `C:\Users\Charles\AppData\LocalLow\Klei\Oxygen Not Included\Player.log`。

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
