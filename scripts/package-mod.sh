#!/usr/bin/env bash
# 构建并打包单个 mod 为 dist/<ModName>-v<version>.zip
# 压缩包顶层目录为 <ModName>/，解压到 mods\Local\ 即可安装。
# 用法: package-mod.sh <ModName> [--debug] [--no-build] [--ci]
set -euo pipefail
source "$(dirname "$0")/_common.sh"

CONF=Release
NO_BUILD=0
CI=0
MOD=""
for a in "$@"; do
	case "$a" in
		--debug) CONF=Debug ;;
		--no-build) NO_BUILD=1 ;;
		--ci) CI=1 ;;
		-*) die "未知参数: $a" ;;
		*)
			[ -z "$MOD" ] || die "只能指定一个 mod"
			MOD="$a"
			;;
	esac
done
[ -n "$MOD" ] || die "用法: $0 <ModName> [--debug] [--no-build] [--ci]"
mod_exists "$MOD" || die "mod 不存在: mods/$MOD"

if [ "$NO_BUILD" = "0" ]; then
	build_args=("$MOD")
	[ "$CONF" = "Debug" ] && build_args+=(--debug)
	[ "$CI" = "1" ] && build_args+=(--ci)
	bash "$ONI_ROOT/scripts/build-mod.sh" "${build_args[@]}"
fi

ver="$(mod_version "$MOD")"
semver_valid "$ver" || die "版本号不是 x.y.z 形式: $ver"

out_dir="$(mod_dir "$MOD")/bin/$CONF"
[ -d "$out_dir" ] || die "找不到构建输出: $out_dir（先运行 build-mod.sh $MOD）"

stage_root="$DIST_DIR/.stage/$MOD"
rm -rf "$stage_root"
mkdir -p "$stage_root/$MOD"

# 拷贝构建输出，去掉调试符号 / 依赖清单等非运行时文件
cp -r "$out_dir/." "$stage_root/$MOD/"
find "$stage_root/$MOD" -type f \( -name '*.pdb' -o -name '*.deps.json' -o -name '*.xml' -o -name '*.tmp' \) -delete

# 随包分发第三方组件时附上许可声明（例如 PLib.dll，MIT）
if [ -f "$stage_root/$MOD/PLib.dll" ] && [ -f "$ONI_ROOT/THIRD-PARTY-NOTICES.md" ]; then
	cp "$ONI_ROOT/THIRD-PARTY-NOTICES.md" "$stage_root/$MOD/"
fi

# 完整性检查
[ -f "$stage_root/$MOD/mod.yaml" ] || die "打包内容缺少 mod.yaml"
[ -f "$stage_root/$MOD/mod_info.yaml" ] || die "打包内容缺少 mod_info.yaml"
ls "$stage_root/$MOD/"*.dll >/dev/null 2>&1 || die "打包内容缺少 DLL"
for forbidden in Assembly-CSharp.dll Assembly-CSharp-firstpass.dll 0Harmony.dll; do
	if [ -f "$stage_root/$MOD/$forbidden" ]; then
		die "打包内容不应包含游戏自带程序集: $forbidden"
	fi
done

zip_file="$DIST_DIR/${MOD}-v${ver}.zip"
rm -f "$zip_file"
make_zip "$stage_root" "$MOD" "$zip_file"
rm -rf "$stage_root"
rmdir "$DIST_DIR/.stage" 2>/dev/null || true

info "已打包: dist/${MOD}-v${ver}.zip ($(du -h "$zip_file" | cut -f1))"
echo "$zip_file"
