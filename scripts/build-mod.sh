#!/usr/bin/env bash
# 构建指定 mod（或全部）
# 用法: build-mod.sh <ModName|all> [--debug] [--install] [--ci]
#   --install  构建后安装到 mods\Local\<ModName>\（-p:InstallMod=true）
#   --ci       使用仓库内 ci-refs/ 作为游戏程序集引用（GitHub Actions 用）
set -euo pipefail
source "$(dirname "$0")/_common.sh"

CONF=Release
INSTALL=0
CI=0
MOD=""
for a in "$@"; do
	case "$a" in
		--debug) CONF=Debug ;;
		--install) INSTALL=1 ;;
		--ci) CI=1 ;;
		-*) die "未知参数: $a" ;;
		*)
			[ -z "$MOD" ] || die "只能指定一个 mod 或 all"
			MOD="$a"
			;;
	esac
done
[ -n "$MOD" ] || die "用法: $0 <ModName|all> [--debug] [--install] [--ci]"

ensure_dotnet

if [ "$MOD" = "all" ]; then
	mods="$(list_mods)"
else
	mods="$MOD"
fi

props=()
if [ "$CI" = "1" ]; then
	ci_refs="$CI_REFS_DIR"
	if command -v cygpath >/dev/null 2>&1; then
		ci_refs="$(cygpath -m "$CI_REFS_DIR")" # Git Bash 下给 MSBuild 传 Windows 风格路径
	fi
	props+=("-p:ManagedDir=$ci_refs")
fi
[ "$INSTALL" = "1" ] && props+=("-p:InstallMod=true")

for m in $mods; do
	mod_exists "$m" || die "mod 不存在: mods/$m"
	info "构建 $m ($CONF)"
	dotnet build "$(mod_dir "$m")/$m.csproj" -c "$CONF" "${props[@]}" -nologo -v:minimal
done
