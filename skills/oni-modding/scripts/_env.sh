#!/usr/bin/env bash
# 通用环境解析（由 oni-modding / oni-art 技能脚本与仓库 scripts/ 共用，不直接执行）
#
# 可用环境变量覆盖：
#   ONI_ROOT            仓库/工作区根（默认：脚本所在仓库根，否则当前目录）
#   ONI_GAME_DIR        缺氧游戏安装目录（默认自动探测常见 Steam 路径）
#   ONI_DATA_DIR        缺氧数据目录（Klei/OxygenNotIncluded，默认自动探测“文档”目录）
#   ONI_LOCAL_MODS_DIR  本地 mod 安装目录（ONI_LOCAL_MODS 为兼容别名）
#   ONI_TOOLS_DIR       外部工具目录（默认：<ONI_ROOT>/.tools，否则 ~/.oni-modding/tools）
#   ONI_CACHE_DIR       缓存目录（默认：<ONI_ROOT>/.cache，否则 ~/.oni-modding/cache）
#   DOTNET_ROOT / PATH  自动探测 .NET SDK

if [ -z "${_ONI_ENV_LOADED:-}" ]; then
	_ONI_ENV_LOADED=1

	# 本文件位于 <repo>/skills/oni-modding/scripts/_env.sh（也可能被安装到 <ws>/.zcode/skills/...）
	_oni_env_script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

	# 解析仓库/工作区根：先向上找仓库标记，否则按 skills 目录位置推断，最后回退当前目录
	_oni_find_root() {
		local cur="$1" i=0 base parent
		while [ "$i" -lt 6 ]; do
			if [ -d "$cur/mods" ] || [ -f "$cur/AGENTS.md" ] || [ -f "$cur/Directory.Build.props" ] || [ -f "$cur/docs/DEVELOPMENT.md" ]; then
				echo "$cur"
				return 0
			fi
			[ "$cur" = "/" ] && break
			cur="$(dirname "$cur")"
			i=$((i + 1))
		done
		cur="$1"
		while [ "$cur" != "/" ] && [ "$cur" != "." ]; do
			base="$(basename "$cur")"
			if [ "$base" = "skills" ]; then
				parent="$(dirname "$cur")"
				case "$(basename "$parent")" in
					.zcode|.claude|.cursor|.codex) dirname "$parent" ;;
					*) echo "$parent" ;;
				esac
				return 0
			fi
			cur="$(dirname "$cur")"
		done
		pwd
	}

	# ---- 仓库/工作区根 ----
	if [ -z "${ONI_ROOT:-}" ]; then
		ONI_ROOT="$(_oni_find_root "$_oni_env_script_dir")"
	fi
	export ONI_ROOT
	unset _oni_env_script_dir

	# ---- 工具目录 ----
	if [ -z "${ONI_TOOLS_DIR:-}" ]; then
		if [ -d "$ONI_ROOT/.tools" ]; then
			ONI_TOOLS_DIR="$ONI_ROOT/.tools"
		else
			ONI_TOOLS_DIR="$HOME/.oni-modding/tools"
		fi
	fi
	export ONI_TOOLS_DIR

	# ---- 缓存目录 ----
	if [ -z "${ONI_CACHE_DIR:-}" ]; then
		if [ -d "$ONI_ROOT/.cache" ]; then
			ONI_CACHE_DIR="$ONI_ROOT/.cache"
		else
			ONI_CACHE_DIR="$HOME/.oni-modding/cache"
		fi
	fi
	export ONI_CACHE_DIR

	# ---- 缺氧游戏目录（自动探测）----
	if [ -z "${ONI_GAME_DIR:-}" ]; then
		for _cand in \
			"$HOME/.steam/steam/steamapps/common/OxygenNotIncluded" \
			"$HOME/.local/share/Steam/steamapps/common/OxygenNotIncluded" \
			"/c/Program Files (x86)/Steam/steamapps/common/OxygenNotIncluded" \
			"/d/Program Files (x86)/Steam/steamapps/common/OxygenNotIncluded" \
			"/e/Program Files (x86)/Steam/steamapps/common/OxygenNotIncluded" \
			"/c/Steam/steamapps/common/OxygenNotIncluded" \
			"/d/Steam/steamapps/common/OxygenNotIncluded"; do
			if [ -f "$_cand/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" ]; then
				ONI_GAME_DIR="$_cand"
				break
			fi
		done
		unset _cand
	fi
	if [ -n "${ONI_GAME_DIR:-}" ]; then
		_oni_win="$(cygpath -m "$ONI_GAME_DIR" 2>/dev/null || echo "$ONI_GAME_DIR")"
		ONI_GAME_DIR_WIN="$_oni_win"
		export ONI_GAME_DIR ONI_GAME_DIR_WIN
		unset _oni_win
	fi

	# ---- 缺氧数据目录（文档\Klei\OxygenNotIncluded）----
	if [ -z "${ONI_DATA_DIR:-}" ]; then
		for _cand in \
			"/d/Documents/Klei/OxygenNotIncluded" \
			"$HOME/Documents/Klei/OxygenNotIncluded" \
			"/c/Users/${USER:-$(basename "$HOME")}/Documents/Klei/OxygenNotIncluded" \
			"$HOME/Klei/OxygenNotIncluded"; do
			if [ -d "$_cand" ]; then
				ONI_DATA_DIR="$_cand"
				break
			fi
		done
		unset _cand
	fi
	if [ -z "${ONI_DATA_DIR:-}" ]; then
		ONI_DATA_DIR="$HOME/Documents/Klei/OxygenNotIncluded"
	fi
	ONI_DATA_DIR_WIN="$(cygpath -m "$ONI_DATA_DIR" 2>/dev/null || echo "$ONI_DATA_DIR")"
	ONI_LOCAL_MODS_DIR="${ONI_LOCAL_MODS_DIR:-${ONI_LOCAL_MODS:-$ONI_DATA_DIR/mods/Local}}"
	ONI_LOCAL_MODS_DIR_WIN="$(cygpath -m "$ONI_LOCAL_MODS_DIR" 2>/dev/null || echo "$ONI_LOCAL_MODS_DIR")"
	export ONI_DATA_DIR ONI_DATA_DIR_WIN ONI_LOCAL_MODS_DIR ONI_LOCAL_MODS_DIR_WIN
	export ONI_LOCAL_MODS="$ONI_LOCAL_MODS_DIR"

	# ---- Player.log ----
	if [ -z "${ONI_PLAYER_LOG:-}" ]; then
		_oni_localappdata="$(cygpath -u "${LOCALAPPDATA:-}" 2>/dev/null || echo "")"
		if [ -n "$_oni_localappdata" ] && [ -d "$_oni_localappdata/Low/Klei/Oxygen Not Included" ]; then
			ONI_PLAYER_LOG="$_oni_localappdata/Low/Klei/Oxygen Not Included/Player.log"
		elif [ -d "$HOME/AppData/LocalLow/Klei/Oxygen Not Included" ]; then
			ONI_PLAYER_LOG="$HOME/AppData/LocalLow/Klei/Oxygen Not Included/Player.log"
		fi
		unset _oni_localappdata
	fi
	export ONI_PLAYER_LOG="${ONI_PLAYER_LOG:-}"

	# ---- 外部工具路径 ----
	ONI_DNSPY="$ONI_TOOLS_DIR/dnspy/dnSpy.Console.exe"
	ONI_DNSPY_GUI="$ONI_TOOLS_DIR/dnspy/dnSpy.exe"
	ONI_KANIMAL="$ONI_TOOLS_DIR/kanimal/dep/kanimal-cli.exe"
	ONI_ASSETSTUDIO="$ONI_TOOLS_DIR/assetstudio/AssetStudioModCLI.exe"
	export ONI_DNSPY ONI_DNSPY_GUI ONI_KANIMAL ONI_ASSETSTUDIO
fi

# 找到 dotnet 并加入 PATH（找不到返回非 0，不退出）
oni_ensure_dotnet() {
	if command -v dotnet >/dev/null 2>&1; then
		return 0
	fi
	local d candidates=()
	[ -n "${DOTNET_ROOT:-}" ] && candidates+=("$DOTNET_ROOT")
	candidates+=("$HOME/.dotnet" "/c/Program Files/dotnet" "/c/Users/${USER:-$(basename "$HOME")}/.dotnet")
	for d in "${candidates[@]}"; do
		if [ -x "$d/dotnet" ] || [ -f "$d/dotnet.exe" ]; then
			export PATH="$PATH:$d"
			export DOTNET_ROOT="${DOTNET_ROOT:-$d}"
			return 0
		fi
	done
	return 1
}

# 路径转 Windows 形式（供 dotnet/MSBuild/cygpath 不可用时回退）
oni_win_path() { cygpath -m "$1" 2>/dev/null || echo "$1"; }
