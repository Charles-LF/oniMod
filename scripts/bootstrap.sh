#!/usr/bin/env bash
# 一键安装技能依赖的外部工具（可重复运行；已存在则跳过）
#
# 用法: bash scripts/bootstrap.sh [--force] [--with-src] [--help]
#   --force     重新下载/安装工具（dnSpy / kanimal / AssetStudio / canvas）
#   --with-src  安装后顺便反编译游戏程序集到源码缓存（需 .NET SDK + 游戏目录，约 3 分钟）
#
# 工具默认装到 <仓库>/.tools（可用 ONI_TOOLS_DIR 覆盖）；不进 git。
# 离线安装：把压缩包准备好后通过环境变量指定本地文件：
#   ONI_DNSPY_ZIP=...  ONI_KANIMAL_ZIP=...  ONI_ASSETSTUDIO_ZIP=...
# 只装部分：ONI_SKIP_DNSPY=1 / ONI_SKIP_KANIMAL=1 / ONI_SKIP_ASSETSTUDIO=1 / ONI_SKIP_CANVAS=1
set -euo pipefail

_bs_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export ONI_ROOT="${ONI_ROOT:-$_bs_root}"
export ONI_TOOLS_DIR="${ONI_TOOLS_DIR:-$ONI_ROOT/.tools}"
# shellcheck source=/dev/null
source "$_bs_root/scripts/_common.sh"

FORCE=0
WITH_SRC=0
for a in "$@"; do
	case "$a" in
		--force) FORCE=1 ;;
		--with-src) WITH_SRC=1 ;;
		-h|--help)
			sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'
			exit 0
			;;
		*) die "未知参数: $a" ;;
	esac
done

TOOLS="$ONI_TOOLS_DIR"
CACHE="$ONI_CACHE_DIR"
mkdir -p "$TOOLS" "$CACHE"

# ---- 版本与下载地址（pin 版本 + SHA-256）----
DNSPY_VER="v6.6.0"
DNSPY_URL="https://github.com/dnSpyEx/dnSpy/releases/download/$DNSPY_VER/dnSpy-net-win64.zip"
DNSPY_SHA="8ed48f165dc355e869f3a0037ad4f9216147f995a5ae0258b296eeef1f73aab0"

KANIMAL_VER="1.3.31"
KANIMAL_URL="https://github.com/skairunner/kanimal-SE/releases/download/$KANIMAL_VER/Windows.NET.dependent.zip"
KANIMAL_SHA="363c62cd38b7fdd5e14fad7af7d187cb94bcd61d5fa0ec7faebb4a9fb5413aae"

AS_VER="v0.20.0"
AS_URL="https://github.com/aelurum/AssetStudioMod/releases/download/$AS_VER/AssetStudioModCLI_net10_win64.zip"
AS_SHA="0caff1e9d381083324f65241f55171768cd08effe626b0125b63497cd2510cc7"

CANVAS_VER="1.2.1"

sha256_of() {
	if command -v sha256sum >/dev/null 2>&1; then
		sha256sum "$1" | awk '{print $1}'
	elif command -v shasum >/dev/null 2>&1; then
		shasum -a 256 "$1" | awk '{print $1}'
	else
		echo "unknown"
	fi
}

extract_zip() { # <zip> <dest_dir>
	local zip="$1" dest="$2"
	mkdir -p "$dest"
	if command -v unzip >/dev/null 2>&1; then
		unzip -q -o "$zip" -d "$dest"
	elif command -v pwsh >/dev/null 2>&1; then
		pwsh -NoProfile -Command "Expand-Archive -LiteralPath '$(oni_win_path "$zip")' -DestinationPath '$(oni_win_path "$dest")' -Force" >/dev/null
	else
		die "需要 unzip 或 pwsh 来解压 $zip"
	fi
}

flatten_if_nested() { # <dest> <marker_file>
	local dest="$1" marker="$2" sub
	[ -f "$dest/$marker" ] && return 0
	sub="$(find "$dest" -maxdepth 2 -type f -name "$(basename "$marker")" 2>/dev/null | head -1)"
	if [ -n "$sub" ] && [ "$sub" != "$dest/$marker" ]; then
		local d
		d="$(dirname "$sub")"
		# 把嵌套目录的内容上移一层
		( shopt -s dotglob nullglob; mv "$d"/* "$dest"/ 2>/dev/null || true )
		rmdir "$d" 2>/dev/null || true
	fi
	[ -f "$dest/$marker" ]
}

fetch_zip_tool() { # <label> <url> <sha256> <dest> <marker> <local_zip_env>
	local label="$1" url="$2" sha="$3" dest="$4" marker="$5" local_env="$6"
	if [ "$FORCE" = "0" ] && [ -f "$dest/$marker" ]; then
		info "$label 已存在: $dest"
		return 0
	fi
	local src="${!local_env:-}"
	local tmp="$TOOLS/.download-$(echo "$label" | tr 'A-Z ' 'a-z_').zip"
	mkdir -p "$TOOLS"
	if [ -n "$src" ]; then
		[ -f "$src" ] || die "$local_env 指向的文件不存在: $src"
		info "使用本地压缩包安装 $label: $src"
		tmp="$src"
	else
		info "下载 $label: $url"
		curl -fL --retry 3 --retry-delay 2 -o "$tmp" "$url" || die "下载失败: $url"
	fi
	local got
	got="$(sha256_of "$tmp")"
	if [ "$got" != "unknown" ] && [ "$got" != "$sha" ]; then
		rm -f "$tmp" 2>/dev/null || true
		die "$label 校验失败（期望 $sha，实际 $got）：$tmp"
	fi
	rm -rf "$dest"
	mkdir -p "$dest"
	extract_zip "$tmp" "$dest"
	[ "$tmp" = "$src" ] || rm -f "$tmp"
	if ! flatten_if_nested "$dest" "$marker"; then
		die "$label 解压后找不到 $marker（目录: $dest）"
	fi
	info "$label 安装完成: $dest"
}

# ---- 1) dnSpyEx console（查游戏源码 / oni-src.sh reindex）----
if [ "${ONI_SKIP_DNSPY:-0}" = "1" ]; then
	info "跳过 dnSpyEx（ONI_SKIP_DNSPY=1）"
else
	fetch_zip_tool "dnSpyEx $DNSPY_VER" "$DNSPY_URL" "$DNSPY_SHA" "$TOOLS/dnspy" "dnSpy.Console.exe" "ONI_DNSPY_ZIP"
fi

# ---- 2) kanimal-cli（贴图/动画打包）----
if [ "${ONI_SKIP_KANIMAL:-0}" = "1" ]; then
	info "跳过 kanimal-cli（ONI_SKIP_KANIMAL=1）"
else
	fetch_zip_tool "kanimal-SE $KANIMAL_VER" "$KANIMAL_URL" "$KANIMAL_SHA" "$TOOLS/kanimal/dep" "kanimal-cli.exe" "ONI_KANIMAL_ZIP"
fi

# ---- 3) AssetStudioModCLI（导出原版 kanim 参考）----
if [ "${ONI_SKIP_ASSETSTUDIO:-0}" = "1" ]; then
	info "跳过 AssetStudioModCLI（ONI_SKIP_ASSETSTUDIO=1）"
else
	fetch_zip_tool "AssetStudioModCLI $AS_VER" "$AS_URL" "$AS_SHA" "$TOOLS/assetstudio" "AssetStudioModCLI.exe" "ONI_ASSETSTUDIO_ZIP"
fi

# ---- 4) Node 依赖 @napi-rs/canvas（画图 / oni-art）----
if [ "${ONI_SKIP_CANVAS:-0}" = "1" ]; then
	info "跳过 @napi-rs/canvas（ONI_SKIP_CANVAS=1）"
else
	ART_DIR="$TOOLS/art"
	mkdir -p "$ART_DIR"
	if [ "$FORCE" = "1" ] || [ ! -d "$ART_DIR/node_modules/@napi-rs/canvas" ] || [ ! -f "$ART_DIR/package.json" ]; then
		cat > "$ART_DIR/package.json" <<EOF
{
  "name": "oni-art-tools",
  "version": "1.0.0",
  "private": true,
  "description": "oni-art skill dependencies (managed by scripts/bootstrap.sh)",
  "dependencies": {
    "@napi-rs/canvas": "$CANVAS_VER"
  }
}
EOF
		if command -v npm >/dev/null 2>&1; then
			info "安装 @napi-rs/canvas@$CANVAS_VER -> $ART_DIR"
			( cd "$ART_DIR" && npm install --omit=dev --no-audit --no-fund --loglevel=error )
		else
			echo "警告: 找不到 npm，无法安装 @napi-rs/canvas（画图技能需要 Node.js + npm）" >&2
		fi
	else
		info "@napi-rs/canvas 已存在: $ART_DIR"
	fi
fi

# ---- 5) 基础环境检查 ----
if ! command -v node >/dev/null 2>&1; then
	echo "警告: 找不到 node（oni-art 技能需要 Node.js 18+）" >&2
fi
if oni_ensure_dotnet; then
	info "dotnet: $(command -v dotnet) ($(dotnet --version 2>/dev/null || echo '?'))"
else
	echo "警告: 找不到 dotnet SDK（构建 mod 需要 .NET SDK 10.x：https://dotnet.microsoft.com/download）" >&2
fi
if [ -z "${ONI_GAME_DIR:-}" ] || [ ! -f "$ONI_GAME_DIR/OxygenNotIncluded_Data/Managed/Assembly-CSharp.dll" ]; then
	echo "警告: 未探测到缺氧游戏目录，请设置 ONI_GAME_DIR（见 bash scripts/doctor.sh）" >&2
fi

# ---- 6) 可选：初始化源码缓存 ----
if [ "$WITH_SRC" = "1" ]; then
	bash "$ONI_ROOT/skills/oni-modding/scripts/oni-src.sh" reindex
fi

echo
echo "工具目录: $TOOLS"
echo "缓存目录: $CACHE"
echo "下一步: bash scripts/doctor.sh  # 环境自检"
echo "画图/动画/查源码用法见 skills/oni-modding/SKILL.md 与 skills/oni-art/SKILL.md"
