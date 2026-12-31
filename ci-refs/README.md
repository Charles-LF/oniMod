# ci-refs

仅用于 **GitHub Actions 编译** 的游戏程序集引用快照（从本地游戏安装目录 `OxygenNotIncluded_Data\Managed\` 复制的编译所需子集）。

- 本地开发不读取这里：`Directory.Build.props` 默认引用本机游戏安装目录里的 `Managed\*`。
- CI 构建时通过 `-p:ManagedDir=.../ci-refs` 使用本目录；`.github/workflows/*.yml` 已配置好。
- 这些文件不随 mod 打包、不会出现在 `dist/*.zip` 中。
- 游戏更新后在本机运行 `bash scripts/sync-refs.sh` 刷新本目录，并提交变更（同时按需更新各 mod 的 `minimumSupportedBuild`）。
- 文件校验值见 `MANIFEST.sha256`。
