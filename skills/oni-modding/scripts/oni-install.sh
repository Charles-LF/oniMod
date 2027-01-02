#!/usr/bin/env bash
# 把构建好的 mod 安装到本地 mods\Local\<工程名>\
# 用法: oni-install.sh <工程目录> [--debug]
#   默认取 bin\Release，没有则退回 bin\Debug；--debug 强制用 bin\Debug
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_env.sh"
ROOT="$ONI_ROOT"
LOCAL_MODS_WIN="${ONI_LOCAL_MODS_DIR_WIN}"
LOCAL_MODS_POSIX="${ONI_LOCAL_MODS_DIR}"

usage() {
	echo "用法: $0 <工程目录> [--debug]" >&2
	exit 1
}
[ $# -ge 1 ] || usage

PROJ_ARG="$1"; shift || true
FORCE_DEBUG=0
for a in "$@"; do
	case "$a" in
		--debug) FORCE_DEBUG=1 ;;
		*) usage ;;
	esac
done

# 工程目录：允许传相对(./ 或工作区下)或绝对路径
if [ -d "$PROJ_ARG" ]; then
	PROJ="$(cd "$PROJ_ARG" && pwd)"
elif [ -d "$ROOT/$PROJ_ARG" ]; then
	PROJ="$(cd "$ROOT/$PROJ_ARG" && pwd)"
else
	echo "找不到工程目录: $PROJ_ARG" >&2
	exit 1
fi
NAME="$(basename "$PROJ")"

BIN=""
if [ "$FORCE_DEBUG" = "0" ] && [ -d "$PROJ/bin/Release" ] && ls "$PROJ/bin/Release/"*.dll >/dev/null 2>&1; then
	BIN="$PROJ/bin/Release"
elif [ -d "$PROJ/bin/Debug" ] && ls "$PROJ/bin/Debug/"*.dll >/dev/null 2>&1; then
	BIN="$PROJ/bin/Debug"
else
	echo "在 $PROJ/bin 下找不到编译产物（Release/Debug 都没有 .dll）。先 dotnet build。" >&2
	exit 1
fi

for f in mod.yaml mod_info.yaml; do
	[ -f "$PROJ/$f" ] || { echo "缺少 $PROJ/$f" >&2; exit 1; }
done

DEST_WIN="$LOCAL_MODS_WIN/$NAME"
DEST_POSIX="$LOCAL_MODS_POSIX/$NAME"
mkdir -p "$LOCAL_MODS_POSIX"
rm -rf "$DEST_POSIX"
mkdir -p "$DEST_POSIX"

shopt -s nullglob
shipped=0
for dll in "$BIN/"*.dll; do
	base="$(basename "$dll")"
	# 游戏自带的程序集绝不打包进 mod（csproj 已设 Private=false，这里再兜底）
	case "$base" in
		Assembly-CSharp*|0Harmony.dll|UnityEngine*.dll|System.*.dll|mscorlib.dll|netstandard.dll) continue ;;
	esac
	cp "$dll" "$DEST_POSIX/"
	shipped=1
done
[ "$shipped" = "1" ] || { echo "没有可安装的 DLL（$BIN 里只有被排除的程序集）" >&2; exit 1; }
cp "$PROJ/mod.yaml" "$PROJ/mod_info.yaml" "$DEST_POSIX/"

echo "已安装到: $DEST_WIN"
ls -la "$DEST_POSIX"
echo "提示: 首次安装需进游戏 主菜单 → 模组 勾选启用并重启；日志见 Player.log"
