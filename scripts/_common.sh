#!/usr/bin/env bash
# 公共变量与函数（由其他脚本 source，不直接执行）

if [ -z "${ONI_ROOT:-}" ]; then
	ONI_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fi
export ONI_ROOT

# 统一的路径/工具解析（ONI_GAME_DIR / ONI_DATA_DIR / ONI_LOCAL_MODS_DIR / ONI_TOOLS_DIR ...）
if [ -f "$ONI_ROOT/skills/oni-modding/scripts/_env.sh" ]; then
	# shellcheck source=/dev/null
	source "$ONI_ROOT/skills/oni-modding/scripts/_env.sh"
fi

MODS_DIR="$ONI_ROOT/mods"
DIST_DIR="$ONI_ROOT/dist"
CI_REFS_DIR="$ONI_ROOT/ci-refs"
export ONI_ROOT MODS_DIR DIST_DIR CI_REFS_DIR

info() { echo "==> $*" >&2; }
die() { echo "错误: $*" >&2; exit 1; }

# 找到 dotnet：PATH -> DOTNET_ROOT -> 用户目录便携安装
ensure_dotnet() {
	if command -v dotnet >/dev/null 2>&1; then
		return 0
	fi
	if declare -F oni_ensure_dotnet >/dev/null 2>&1 && oni_ensure_dotnet; then
		return 0
	fi
	die "找不到 dotnet，请先安装 .NET SDK（https://dotnet.microsoft.com/download），或把 dotnet 所在目录加入 PATH / 设置 DOTNET_ROOT"
}

mod_dir() { echo "$MODS_DIR/$1"; }

mod_exists() { [ -d "$(mod_dir "$1")" ]; }

list_mods() {
	local d
	for d in "$MODS_DIR"/*/; do
		[ -f "$d/mod.yaml" ] && basename "$d"
	done
}

yaml_scalar() { # <file> <key>：读取简单 key: value 标量（去引号/行内注释/空白）
	sed -n "s/^$2:[[:space:]]*//p" "$1" | head -1 | sed -E 's/[[:space:]]*(#.*)?$//; s/^"(.*)"$/\1/; s/^'\''(.*)'\''$/\1/; s/[[:space:]]*$//'
}

mod_version() { yaml_scalar "$(mod_dir "$1")/mod_info.yaml" version; }

mod_static_id() { yaml_scalar "$(mod_dir "$1")/mod.yaml" staticID; }

semver_valid() { [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; }

bump_semver() { # <x.y.z> <major|minor|patch>
	local v="$1" part="$2" major minor patch
	IFS=. read -r major minor patch <<< "$v"
	case "$part" in
		major) major=$((major + 1)); minor=0; patch=0 ;;
		minor) minor=$((minor + 1)); patch=0 ;;
		patch) patch=$((patch + 1)) ;;
		*) die "--bump 只能是 major / minor / patch" ;;
	esac
	echo "$major.$minor.$patch"
}

set_mod_version() { # <ModName> <new-version>
	local f tmp
	f="$(mod_dir "$1")/mod_info.yaml"
	tmp="$f.tmp"
	sed -E "s/^version:.*/version: $2/" "$f" > "$tmp" && mv "$tmp" "$f"
}

# 把 <parent>/<entry> 打成 <zip_path>（压缩包内保留顶层目录 <entry>/）
make_zip() { # <parent_dir> <entry_name> <zip_path>
	local parent="$1" entry="$2" out="$3"
	out="$(cd "$(dirname "$out")" && pwd)/$(basename "$out")"
	if command -v zip >/dev/null 2>&1; then
		( cd "$parent" && zip -rq "$out" "$entry" )
	elif command -v pwsh >/dev/null 2>&1; then
		local win_parent win_out
		if command -v cygpath >/dev/null 2>&1; then
			win_parent="$(cygpath -w "$parent")"
			win_out="$(cygpath -w "$out")"
		else
			win_parent="$parent"
			win_out="$out"
		fi
		pwsh -NoProfile -Command "Add-Type -AssemblyName System.IO.Compression.FileSystem; if (Test-Path -LiteralPath '$win_out') { Remove-Item -LiteralPath '$win_out' -Force }; [System.IO.Compression.ZipFile]::CreateFromDirectory('$win_parent', '$win_out')" >/dev/null
	else
		die "需要 zip 或 pwsh 来创建压缩包"
	fi
}
