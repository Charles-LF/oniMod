#!/usr/bin/env bash
# 从本机游戏安装目录同步 CI 编译用的程序集引用快照到 ci-refs/
# 游戏更新后运行一次，然后提交 ci-refs/（必要时一并更新各 mod 的 minimumSupportedBuild）。
# 用法: sync-refs.sh    （可用 ONI_GAME_DIR 或 ONI_MANAGED_DIR 覆盖默认路径）
set -euo pipefail
source "$(dirname "$0")/_common.sh"

GAME_DIR="${ONI_GAME_DIR:-D:/Program Files (x86)/Steam/steamapps/common/OxygenNotIncluded}"
MANAGED="${ONI_MANAGED_DIR:-$GAME_DIR/OxygenNotIncluded_Data/Managed}"
[ -d "$MANAGED" ] || die "找不到游戏程序集目录: $MANAGED（可用 ONI_GAME_DIR 或 ONI_MANAGED_DIR 指定）"

# 与 Directory.Build.props 中 <Reference> 列表保持一致
files=(
	Assembly-CSharp.dll
	Assembly-CSharp-firstpass.dll
	Newtonsoft.Json.dll
	Unity.TextMeshPro.dll
	UnityEngine.dll
	UnityEngine.CoreModule.dll
	UnityEngine.UI.dll
	UnityEngine.UIModule.dll
	UnityEngine.IMGUIModule.dll
	UnityEngine.TextRenderingModule.dll
	UnityEngine.TextCoreFontEngineModule.dll
	UnityEngine.AnimationModule.dll
	UnityEngine.ImageConversionModule.dll
	UnityEngine.InputLegacyModule.dll
	UnityEngine.UnityWebRequestModule.dll
)

mkdir -p "$CI_REFS_DIR"
for f in "${files[@]}"; do
	[ -f "$MANAGED/$f" ] || die "游戏 Managed 目录缺少 $f"
	cp "$MANAGED/$f" "$CI_REFS_DIR/$f"
done

# 清理不再需要的 dll
for f in "$CI_REFS_DIR"/*.dll; do
	[ -e "$f" ] || continue
	base="$(basename "$f")"
	case " ${files[*]} " in
		*" $base "*) ;;
		*) rm -f "$f" ;;
	esac
done

if command -v sha256sum >/dev/null 2>&1; then
	( cd "$CI_REFS_DIR" && sha256sum *.dll > MANIFEST.sha256 )
fi

info "已同步 ${#files[@]} 个程序集到 ci-refs/（$(du -sh "$CI_REFS_DIR" | cut -f1)）"
