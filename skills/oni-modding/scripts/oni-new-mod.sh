#!/usr/bin/env bash
# 从模板新建一个 ONI mod 工程
# 用法: oni-new-mod.sh <ModName> [staticID] [title] [description]
#   ModName 需是合法 C# 标识符（也用作文件夹名、DLL 名、命名空间）
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/_env.sh"
ROOT="$ONI_ROOT"
TPL="$SCRIPT_DIR/../assets/ModTemplate"

usage() {
	echo "用法: $0 <ModName> [staticID] [title] [description]" >&2
	exit 1
}
[ $# -ge 1 ] || usage

MOD="$1"
STATIC_ID="${2:-YourName.$MOD}"
TITLE="${3:-$MOD}"
DESC="${4:-$TITLE}"

[[ "$MOD" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || { echo "ModName 必须是合法 C# 标识符: $MOD" >&2; exit 1; }
if [ -d "$ROOT/mods" ]; then
	DEST="$ROOT/mods/$MOD"
else
	DEST="$ROOT/$MOD"
fi
[ -e "$DEST" ] && { echo "已存在: $DEST" >&2; exit 1; }

mkdir -p "$DEST"
cp "$TPL/ModInfo.cs" "$DEST/ModInfo.cs"
cp "$TPL/ExamplePatch.cs.example" "$DEST/ExamplePatch.cs.example"
cp "$TPL/mod.yaml" "$DEST/mod.yaml"
cp "$TPL/mod_info.yaml" "$DEST/mod_info.yaml"
cp "$TPL/ModName.csproj" "$DEST/$MOD.csproj"

subst() {
	local file="$1"
	sed -i \
		-e "s|__MOD_NAME__|$MOD|g" \
		-e "s|__STATIC_ID__|$STATIC_ID|g" \
		-e "s|__TITLE__|$TITLE|g" \
		-e "s|__DESC__|$DESC|g" \
		"$file"
}
for f in "$DEST/ModInfo.cs" "$DEST/mod.yaml" "$DEST/ExamplePatch.cs.example"; do
	subst "$f"
done

echo "已创建: $DEST"
ls -la "$DEST"
echo
echo "下一步:"
echo "  1) 编辑 $DEST/ModInfo.cs 与补丁代码（查源码: $SCRIPT_DIR/oni-src.sh show <Type>）"
if [ -d "$ROOT/mods" ] && [ -f "$ROOT/oniMod.sln" ]; then
	echo "  2) 加入解决方案: dotnet sln oniMod.sln add mods/$MOD/$MOD.csproj"
	echo "  3) bash scripts/build-mod.sh $MOD --install    （或 dotnet build -c Release -p:InstallMod=true）"
else
	echo "  2) dotnet build -c Release -p:InstallMod=true   （或先 dotnet build 再 oni-install.sh $MOD）"
fi
