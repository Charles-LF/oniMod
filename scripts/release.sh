#!/usr/bin/env bash
# 给单个 mod 发版：版本号 -> 构建打包 -> 提交 + 标签 <ModName>-vX.Y.Z ->（可选）推送
# 推送标签后，GitHub Actions（.github/workflows/release.yml）会重新构建并创建 GitHub Release。
#
# 用法: release.sh <ModName> [--bump major|minor|patch | --version x.y.z] [--push] [--dry-run]
#   --bump <part>     按 SemVer 自增版本并写回 mods/<Mod>/mod_info.yaml
#   --version <x.y.z> 直接指定版本（写入 mod_info.yaml）
#   --push            推送当前分支和新标签到 origin
#   --dry-run         只检查并打印将要执行的操作
set -euo pipefail
source "$(dirname "$0")/_common.sh"

MOD=""
NEW_VER=""
BUMP=""
PUSH=0
DRY=0
while [ $# -gt 0 ]; do
	case "$1" in
		--version)
			[ $# -ge 2 ] || die "--version 需要参数"
			NEW_VER="$2"
			shift 2
			;;
		--bump)
			[ $# -ge 2 ] || die "--bump 需要参数"
			BUMP="$2"
			shift 2
			;;
		--push) PUSH=1; shift ;;
		--dry-run) DRY=1; shift ;;
		-*) die "未知参数: $1" ;;
		*)
			[ -z "$MOD" ] || die "只能指定一个 mod"
			MOD="$1"
			shift
			;;
	esac
done
[ -n "$MOD" ] || die "用法: $0 <ModName> [--bump major|minor|patch | --version x.y.z] [--push] [--dry-run]"
mod_exists "$MOD" || die "mod 不存在: mods/$MOD"
[ -z "$NEW_VER" ] || [ -z "$BUMP" ] || die "--version 和 --bump 不能同时使用"

cd "$ONI_ROOT"
bash scripts/validate-mod.sh "$MOD" >/dev/null

cur="$(mod_version "$MOD")"
if [ -n "$BUMP" ]; then
	NEW_VER="$(bump_semver "$cur" "$BUMP")"
fi
[ -n "$NEW_VER" ] || NEW_VER="$cur"
semver_valid "$NEW_VER" || die "版本号不合法: $NEW_VER"

tag="${MOD}-v${NEW_VER}"
if git rev-parse -q --verify "refs/tags/$tag" >/dev/null; then
	die "标签已存在: $tag"
fi

# 工作区检查：除了本次可能要改的 mods/<MOD>/mod_info.yaml 之外必须干净
dirty="$(git status --porcelain -- . ':(exclude)dist' | grep -v " mods/$MOD/mod_info.yaml\$" || true)"
if [ -n "$dirty" ]; then
	echo "$dirty" >&2
	die "工作区有未提交的改动，请先提交（或 stash）后再发布"
fi

ver_changed=0
if [ "$NEW_VER" != "$cur" ]; then
	ver_changed=1
	info "$MOD 版本: $cur -> $NEW_VER"
else
	info "$MOD 版本保持为 $cur"
fi

if [ "$DRY" = "1" ]; then
	info "[dry-run] 将构建并打包 dist/${tag}.zip"
	[ "$ver_changed" = "1" ] && info "[dry-run] 将修改 mods/$MOD/mod_info.yaml 并提交 release(${MOD}): v${NEW_VER}"
	info "[dry-run] 将创建标签 $tag"
	[ "$PUSH" = "1" ] && info "[dry-run] 将推送当前分支与标签 $tag 到 origin"
	exit 0
fi

[ "$ver_changed" = "1" ] && set_mod_version "$MOD" "$NEW_VER"

# 构建 + 打包
bash scripts/package-mod.sh "$MOD" >/dev/null
zip_file="dist/${tag}.zip"
[ -f "$zip_file" ] || die "打包失败: 缺少 $zip_file"

if [ "$ver_changed" = "1" ]; then
	git add "mods/$MOD/mod_info.yaml"
	git commit -m "release(${MOD}): v${NEW_VER}"
fi
git tag -a "$tag" -m "${MOD} v${NEW_VER}"
info "已创建标签 $tag（指向 $(git rev-parse --short HEAD)）"

branch="$(git rev-parse --abbrev-ref HEAD)"
if [ "$PUSH" = "1" ]; then
	info "推送 $branch 与标签 $tag 到 origin"
	git push origin "$branch"
	git push origin "$tag"
	info "已推送。GitHub Actions 会构建并创建 Release: ${tag}"
else
	info "未推送。执行以下命令后 GitHub Actions 会自动构建并创建 Release:"
	echo "    git push origin $branch && git push origin $tag" >&2
fi
