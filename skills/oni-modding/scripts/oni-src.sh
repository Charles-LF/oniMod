#!/usr/bin/env bash
# ONI 源码查询工具
# 缓存: $ONI_CACHE_DIR/oni-src/{Assembly-CSharp,Assembly-CSharp-firstpass}  (dnSpyEx 反编译；默认 <仓库>/.cache，仓库外 ~/.oni-modding/cache)
# 用法: oni-src.sh show <TypeName...> | find <regex> | grep <regex> [grep参数] | file <Name> | check | reindex
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_env.sh"
ROOT="$ONI_ROOT"
CACHE="$ONI_CACHE_DIR/oni-src"
DNSPY="$ONI_DNSPY"
GAME_POSIX="${ONI_GAME_DIR:-}"
GAME_WIN="${ONI_GAME_DIR_WIN:-$GAME_POSIX}"
ROOT_WIN="$(oni_win_path "$ROOT")"
CACHE_WIN="$(oni_win_path "$CACHE")"
STAMP="$CACHE/.assembly-stamp"

usage() {
	cat >&2 <<'EOF'
用法: oni-src.sh <命令> [参数]
  show <类型名...>     输出类型反编译源码（如 LiquidConditionerConfig 或 KMod.UserMod2）
  find <正则>          按类名/文件名/类声明查找
  grep <正则> [参数]   全文检索 .cs 源码（忽略大小写加 -i，上下文 -C 3）
  file <类型名>        只输出文件路径
  check                检查源码缓存是否与游戏程序集一致
  reindex              重新反编译游戏程序集并重建缓存
EOF
}

stale_check() {
	if [ ! -d "$CACHE/Assembly-CSharp" ]; then
		echo "提示: 源码缓存不存在，运行: $0 reindex" >&2
		return
	fi
	local now
	now="$(stat -c '%Y-%s' "$GAME_POSIX/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" 2>/dev/null || echo unknown)"
	if [ "$now" != "$(cat "$STAMP" 2>/dev/null || echo "")" ]; then
		echo "提示: 游戏程序集已更新，源码缓存可能过期，运行: $0 reindex" >&2
	fi
}

rel() { sed "s|^$CACHE/||"; }

cmd_file() {
	local name="$1" relpath files=()
	relpath="${name//./\/}"
	local asm
	for asm in Assembly-CSharp Assembly-CSharp-firstpass; do
		if [ -f "$CACHE/$asm/$relpath.cs" ]; then printf '%s\n' "$CACHE/$asm/$relpath.cs"; return 0; fi
	done
	# 简单名（不区分大小写）
	mapfile -t files < <(find "$CACHE" -type f -iname "$name.cs" 2>/dev/null | sort)
	if [ ${#files[@]} -gt 0 ]; then printf '%s\n' "${files[@]}"; return 0; fi
	# 兜底：按类型声明找（嵌套类型）
	mapfile -t files < <(grep -rlI --include='*.cs' -E "(class|struct|enum|interface)[[:space:]]+$name([^A-Za-z0-9_]|$)" "$CACHE" 2>/dev/null | sort)
	if [ ${#files[@]} -gt 0 ]; then printf '%s\n' "${files[@]}"; return 0; fi
	return 1
}

cmd_show() {
	[ $# -gt 0 ] || { usage; exit 1; }
	local name files f
	for name in "$@"; do
		files=()
		mapfile -t files < <(cmd_file "$name" || true)
		if [ ${#files[@]} -eq 0 ]; then
			echo "未找到类型: $name" >&2
			exit 1
		fi
		if [ ${#files[@]} -gt 1 ]; then
			echo "匹配到 ${#files[@]} 个文件:" >&2
		fi
		for f in "${files[@]}"; do
			printf '===== %s =====\n' "${f#"$CACHE/"}"
			cat "$f"
		done
	done
}

cmd_find() {
	local pat="${1:-}"
	[ -n "$pat" ] || { usage; exit 1; }
	{
		find "$CACHE" -type f -iname "*${pat}*.cs" 2>/dev/null
		grep -rlI --include='*.cs' -E "(class|struct|enum|interface)[[:space:]]+[A-Za-z0-9_<>,. ]*\b${pat}\b" "$CACHE" 2>/dev/null || true
	} | rel | sort -u
}

cmd_grep() {
	local pat="${1:-}"
	[ -n "$pat" ] || { usage; exit 1; }
	shift
	grep -rnIE --include='*.cs' "$@" -- "$pat" "$CACHE" | rel
}

cmd_reindex() {
	if [ -z "$GAME_POSIX" ] || [ ! -d "$GAME_POSIX/OxygenNotIncluded_Data/Managed" ]; then
		echo "找不到游戏目录（Assembly-CSharp.dll）。请设置 ONI_GAME_DIR 或运行 bash scripts/doctor.sh" >&2
		exit 1
	fi
	local managed="$GAME_WIN/OxygenNotIncluded_Data/Managed"
	if [ ! -x "$DNSPY" ] && [ ! -f "$DNSPY" ]; then
		echo "找不到 dnSpy.Console.exe: $DNSPY" >&2
		echo "请先运行: bash scripts/bootstrap.sh（或手动设置 ONI_DNSPY 指向 dnSpy.Console.exe）" >&2
		exit 1
	fi
	mkdir -p "$CACHE"
	local asm
	for asm in Assembly-CSharp Assembly-CSharp-firstpass; do
		echo "反编译 $asm ..." >&2
		rm -rf "$CACHE/$asm"
		"$DNSPY" --no-color --no-resources --no-baml --no-resx --no-sln \
			--threads "${THREADS:-12}" --asm-path "$managed" \
			-o "$CACHE_WIN" "$managed/$asm.dll" >/dev/null
	done
	echo "清理 Token 注释 ..." >&2
	find "$CACHE" -name '*.cs' -print0 | xargs -0 -P 8 sed -i -E '/^[[:space:]]*\/\/ (\(get\)|\(set\))? ?Token: 0x[0-9A-Fa-f]+/d'
	stat -c '%Y-%s' "$GAME_POSIX/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" > "$STAMP"
	echo "完成: $CACHE ($(find "$CACHE" -name '*.cs' | wc -l) 个 .cs)" >&2
}

cmd_check() {
	[ -d "$CACHE/Assembly-CSharp" ] || { echo "缓存不存在，请运行 reindex"; exit 1; }
	stale_check
	echo "cache : $CACHE"
	echo "stamp : $(cat "$STAMP" 2>/dev/null || echo '(无)')"
	echo "dll   : $(stat -c '%Y-%s' "$GAME_POSIX/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" 2>/dev/null || echo unknown)"
	echo "files : $(find "$CACHE" -name '*.cs' | wc -l)"
}

cmd="${1:-}"
[ $# -gt 0 ] && shift
case "$cmd" in
	show)    stale_check; cmd_show "$@" ;;
	find)    stale_check; cmd_find "$@" ;;
	grep)    stale_check; cmd_grep "$@" ;;
	file)    stale_check; cmd_file "$1" | rel ;;
	check)   cmd_check ;;
	reindex) cmd_reindex ;;
	*)       usage; exit 1 ;;
esac
