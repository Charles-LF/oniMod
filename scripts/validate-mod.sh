#!/usr/bin/env bash
# 校验单个 mod 的元数据与目录结构（CI 与 release.sh 使用）
# 用法: validate-mod.sh <ModName>
set -euo pipefail
source "$(dirname "$0")/_common.sh"

[ $# -eq 1 ] || die "用法: $0 <ModName>"
mod="$1"
dir="$(mod_dir "$mod")"
[ -d "$dir" ] || die "mod 不存在: mods/$mod"

for f in mod.yaml mod_info.yaml "$mod.csproj" ModInfo.cs; do
	[ -f "$dir/$f" ] || die "mods/$mod 缺少 $f"
done

for key in title description staticID; do
	val="$(yaml_scalar "$dir/mod.yaml" "$key")"
	[ -n "$val" ] || die "mods/$mod/mod.yaml 缺少 $key"
done

for key in APIVersion supportedContent minimumSupportedBuild version; do
	val="$(yaml_scalar "$dir/mod_info.yaml" "$key")"
	[ -n "$val" ] || die "mods/$mod/mod_info.yaml 缺少 $key"
done

[ "$(yaml_scalar "$dir/mod_info.yaml" APIVersion)" = "2" ] || die "mods/$mod/mod_info.yaml 的 APIVersion 必须为 2"

ver="$(mod_version "$mod")"
semver_valid "$ver" || die "mods/$mod/mod_info.yaml 的 version 不是 x.y.z 形式: $ver"

msb="$(yaml_scalar "$dir/mod_info.yaml" minimumSupportedBuild)"
[[ "$msb" =~ ^[0-9]+$ ]] || die "mods/$mod/mod_info.yaml 的 minimumSupportedBuild 不是纯数字: $msb"

info "校验通过: $mod v$ver (staticID=$(mod_static_id "$mod"))"
