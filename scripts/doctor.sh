#!/usr/bin/env bash
# 环境自检：确认克隆仓库后的完整开发/画图/查源码流程是否就绪
# 用法: bash scripts/doctor.sh [--help]
# 退出码: 0 表示没有致命项（✗）；! 为警告；✗ 为缺失且给出修复命令
set -uo pipefail

if [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
	sed -n '2,5p' "$0" | sed 's/^# \{0,1\}//'
	exit 0
fi

_doctor_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export ONI_ROOT="${ONI_ROOT:-$_doctor_root}"
# shellcheck source=/dev/null
source "$_doctor_root/scripts/_common.sh"

ERRORS=0
WARNS=0
ok()   { printf '  [✓] %s\n' "$*"; }
warn() { printf '  [!] %s\n' "$*"; WARNS=$((WARNS + 1)); }
fail() { printf '  [✗] %s\n' "$*"; ERRORS=$((ERRORS + 1)); }
section() { printf '\n== %s ==\n' "$*"; }

section "路径"
ok "仓库根 ONI_ROOT = $ONI_ROOT"
echo "      工具目录 ONI_TOOLS_DIR = ${ONI_TOOLS_DIR:-?}"
echo "      缓存目录 ONI_CACHE_DIR = ${ONI_CACHE_DIR:-?}"

section "构建环境"
if command -v dotnet >/dev/null 2>&1; then
	ok "dotnet: $(command -v dotnet) ($(dotnet --version 2>/dev/null || echo '?')）"
else
	fail "找不到 dotnet SDK 10.x（https://dotnet.microsoft.com/download，或设置 DOTNET_ROOT / PATH）"
fi
if command -v node >/dev/null 2>&1; then
	ok "node: $(command -v node) ($(node --version 2>/dev/null || echo '?')）"
else
	fail "找不到 Node.js 18+（画图/动画技能需要；安装后重新运行 bootstrap）"
fi
if command -v npm >/dev/null 2>&1; then
	ok "npm: $(command -v npm)"
else
	warn "找不到 npm（首次安装 @napi-rs/canvas 需要）"
fi

section "游戏与数据目录"
if [ -n "${ONI_GAME_DIR:-}" ] && [ -f "$ONI_GAME_DIR/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" ]; then
	ok "游戏目录: $ONI_GAME_DIR"
else
	warn "未找到游戏目录（本地构建/运行需要；可设置 ONI_GAME_DIR，CI 可用 --ci 走 ci-refs 快照）"
fi
if [ -d "${ONI_DATA_DIR:-}" ]; then
	ok "数据目录: $ONI_DATA_DIR"
else
	warn "未找到数据目录（本地 mod 安装/日志需要；可设置 ONI_DATA_DIR）"
fi

section "技能工具"
if [ -f "$ONI_KANIMAL" ]; then ok "kanimal-cli: $ONI_KANIMAL"; else fail "缺少 kanimal-cli（运行: bash scripts/bootstrap.sh）"; fi
if [ -f "$ONI_ASSETSTUDIO" ]; then ok "AssetStudioModCLI: $ONI_ASSETSTUDIO"; else fail "缺少 AssetStudioModCLI（运行: bash scripts/bootstrap.sh）"; fi
if [ -f "$ONI_DNSPY" ]; then ok "dnSpyEx Console: $ONI_DNSPY"; else fail "缺少 dnSpyEx Console（运行: bash scripts/bootstrap.sh）"; fi
if [ -d "$ONI_TOOLS_DIR/art/node_modules/@napi-rs/canvas" ]; then
	ok "@napi-rs/canvas: $ONI_TOOLS_DIR/art/node_modules"
else
	fail "缺少 @napi-rs/canvas（运行: bash scripts/bootstrap.sh）"
fi

section "源码缓存"
SRC_CACHE="$ONI_CACHE_DIR/oni-src"
if [ -d "$SRC_CACHE/Assembly-CSharp" ]; then
	ok "源码缓存: $SRC_CACHE ($(find "$SRC_CACHE" -name '*.cs' | wc -l | tr -d ' ') 个 .cs)"
	if [ -n "${ONI_GAME_DIR:-}" ] && [ -f "$ONI_GAME_DIR/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" ]; then
		now="$(stat -c '%Y-%s' "$ONI_GAME_DIR/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" 2>/dev/null || echo unknown)"
		old="$(cat "$SRC_CACHE/.assembly-stamp" 2>/dev/null || echo '')"
		if [ "$now" != "$old" ]; then
			warn "源码缓存与当前游戏程序集不一致（游戏更新后运行: bash skills/oni-modding/scripts/oni-src.sh reindex）"
		else
			ok "源码缓存与当前游戏程序集版本一致"
		fi
	fi
else
	warn "尚未生成源码缓存（查游戏源码前运行: bash skills/oni-modding/scripts/oni-src.sh reindex）"
fi

section "技能文件"
for skill in oni-modding oni-art; do
	if [ -f "$ONI_ROOT/skills/$skill/SKILL.md" ]; then
		ok "skills/$skill/SKILL.md"
	else
		fail "缺少 skills/$skill/SKILL.md"
	fi
done

echo
if [ "$ERRORS" -gt 0 ]; then
	echo "结果: $ERRORS 个致命项缺失，$WARNS 个警告 -> 先运行: bash scripts/bootstrap.sh"
	exit 1
fi
echo "结果: 就绪（$WARNS 个警告）"
exit 0
