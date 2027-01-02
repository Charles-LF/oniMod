#!/usr/bin/env bash
# 把本仓库 skills/ 下的技能安装（链接或复制）到工作区/用户级/编辑器能自动发现的位置
#
# 仓库本身已内置通用入口，通常无需运行本脚本：
#   - 任意 AI 读仓库根 AGENTS.md 即可按指引使用 skills/
#   - Agent Skills 标准目录 .agents/skills/ 与 .claude/skills/ 已提交指针（Codex/Cursor/Copilot/Gemini/OpenCode/Claude 等自动发现）
# 本脚本用于：给其它工作区/其它机器/用户级全局目录安装完整技能副本或链接。
#
# 用法: bash scripts/install-skills.sh [选项]
#   --target <dir>     目标工作区根目录（默认：本仓库）
#   --global           安装到用户级目录（~/.agents/skills、~/.claude/skills 等），所有项目可用
#   --editor <name>    agents | claude | cursor | codex | copilot | zcode | all（默认 all）
#   --copy             复制一份快照（默认是链接：Windows junction / Unix 软链）
#   --link             使用链接（默认）
#   --remove           从目标位置移除本脚本安装的技能入口（不会删仓库内置的指针目录）
#   --list             列出目标位置各编辑器目录已安装的技能
#   -h, --help         显示帮助
set -euo pipefail

_inst_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export ONI_ROOT="${ONI_ROOT:-$_inst_root}"
# shellcheck source=/dev/null
source "$_inst_root/scripts/_common.sh"

TARGET="$ONI_ROOT"
GLOBAL=0
EDITOR="all"
MODE="link"
ACTION="install"
while [ $# -gt 0 ]; do
	case "$1" in
		--target) TARGET="${2:-}"; shift 2 ;;
		--global) GLOBAL=1; shift ;;
		--editor) EDITOR="${2:-}"; shift 2 ;;
		--copy) MODE="copy"; shift ;;
		--link) MODE="link"; shift ;;
		--remove) ACTION="remove"; shift ;;
		--list) ACTION="list"; shift ;;
		-h|--help) sed -n '2,17p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
		*) die "未知参数: $1" ;;
	esac
done

SKILL_SRC_DIR="$ONI_ROOT/skills"
[ -d "$SKILL_SRC_DIR" ] || die "找不到技能目录: $SKILL_SRC_DIR"

skills=()
for d in "$SKILL_SRC_DIR"/*/; do
	[ -f "$d/SKILL.md" ] && skills+=("$(basename "$d")")
done
[ ${#skills[@]} -gt 0 ] || die "skills/ 下没有找到含 SKILL.md 的技能"

if [ "$GLOBAL" = "1" ]; then
	TARGET="${ONI_TARGET_HOME:-$HOME}"
else
	[ -d "$TARGET" ] || die "目标目录不存在: $TARGET"
	TARGET="$(cd "$TARGET" && pwd)"
fi

# 输出技能目录（相对目标根；--global 时相对 $HOME）
dirs_for_editor() { # <editor>
	local e="$1" g="$2"
	case "$e" in
		agents)  echo ".agents/skills" ;;
		claude)  echo ".claude/skills" ;;
		cursor)  echo ".cursor/skills" ;;
		codex)   echo ".codex/skills" ;;
		copilot) if [ "$g" = "1" ]; then echo ".copilot/skills"; else echo ".github/skills"; fi ;;
		zcode)   echo ".zcode/skills" ;;
		all)
			# 顺序：跨编辑器标准 -> 各品牌
			echo ".agents/skills"
			echo ".claude/skills"
			echo ".cursor/skills"
			echo ".codex/skills"
			if [ "$g" = "1" ]; then echo ".copilot/skills"; else echo ".github/skills"; fi
			echo ".zcode/skills"
			;;
		*) die "未知 --editor: $1（可选 agents|claude|cursor|codex|copilot|zcode|all）" ;;
	esac
}

is_win() { case "$(uname -s 2>/dev/null || echo unknown)" in MINGW*|MSYS*|CYGWIN*) return 0 ;; *) return 1 ;; esac; }

# 仓库内置的指针技能（跨编辑器发现入口，非本脚本安装）
is_pointer_skill() {
	local p="$1"
	[ -f "$p/SKILL.md" ] && grep -q "oni-skill-pointer" "$p/SKILL.md" 2>/dev/null
}

# 仅删除本脚本创建/管理的条目（链接、junction、或此前复制过去的完整技能目录）
remove_entry() {
	local p="$1"
	[ -e "$p" ] || [ -L "$p" ] || return 0
	if is_pointer_skill "$p"; then
		return 2
	fi
	if [ -L "$p" ]; then
		rm -f "$p"
		return 0
	fi
	if [ -d "$p" ]; then
		if is_win && command -v cmd >/dev/null 2>&1; then
			if cmd //c "rmdir \"$(oni_win_path "$p")\"" >/dev/null 2>&1; then
				return 0
			fi
		fi
		# 完整技能副本（含 scripts/ 或 assets/，区别于仓库内置指针）
		if [ -f "$p/SKILL.md" ] && { [ -d "$p/scripts" ] || [ -d "$p/assets" ]; }; then
			rm -rf "$p"
			return 0
		fi
		if [ -z "$(ls -A "$p" 2>/dev/null)" ]; then
			rmdir "$p"
			return 0
		fi
		return 1
	fi
	rm -f "$p"
}

link_skill() { # <src_dir> <dest_dir>
	local src="$1" dest="$2"
	mkdir -p "$(dirname "$dest")"
	if is_win && command -v cmd >/dev/null 2>&1; then
		if cmd //c "mklink /J \"$(oni_win_path "$dest")\" \"$(oni_win_path "$src")\"" >/dev/null 2>&1; then
			return 0
		fi
	fi
	if ln -s "$src" "$dest" 2>/dev/null; then
		return 0
	fi
	return 1
}

copy_skill() { # <src_dir> <dest_dir>
	local src="$1" dest="$2"
	mkdir -p "$dest"
	cp -r "$src/." "$dest/"
}

mapfile -t EDITOR_DIRS < <(dirs_for_editor "$EDITOR" "$GLOBAL")

case "$ACTION" in
	list)
		if [ "$GLOBAL" = "1" ]; then echo "目标（用户级 HOME）: $TARGET"; else echo "目标工作区: $TARGET"; fi
		for rel in "${EDITOR_DIRS[@]}"; do
			echo "[$rel]"
			for s in "${skills[@]}"; do
				p="$TARGET/$rel/$s"
				if is_pointer_skill "$p"; then
					echo "  $s (仓库内置指针)"
				elif [ -L "$p" ]; then
					echo "  $s -> $(readlink "$p")"
				elif [ -d "$p" ]; then
					echo "  $s (目录/副本)"
				else
					echo "  $s (未安装)"
				fi
			done
		done
		;;
	remove)
		for rel in "${EDITOR_DIRS[@]}"; do
			for s in "${skills[@]}"; do
				p="$TARGET/$rel/$s"
				rc=0
				remove_entry "$p" || rc=$?
				if [ "$rc" = "0" ]; then
					echo "已移除: $p"
				elif [ "$rc" = "2" ]; then
					echo "保留仓库内置指针: $p"
				else
					echo "跳过（不是本脚本安装的条目）: $p" >&2
				fi
			done
		done
		;;
	install)
		for rel in "${EDITOR_DIRS[@]}"; do
			for s in "${skills[@]}"; do
				src="$SKILL_SRC_DIR/$s"
				dest="$TARGET/$rel/$s"
				if is_pointer_skill "$dest"; then
					echo "已有仓库内置指针，跳过: $dest"
					continue
				fi
				rc=0
				remove_entry "$dest" || rc=$?
				if [ "$rc" = "1" ]; then
					echo "目标已存在且不是技能链接/副本，拒绝覆盖: $dest" >&2
					continue
				fi
				if [ "$MODE" = "copy" ]; then
					copy_skill "$src" "$dest"
					echo "已复制: $dest"
				else
					if link_skill "$src" "$dest"; then
						echo "已链接: $dest -> $src"
					else
						echo "链接失败，改用复制: $dest" >&2
						copy_skill "$src" "$dest"
						echo "已复制: $dest"
					fi
				fi
			done
		done
		echo
		echo "完成。使用 --remove 可清理；仓库内置入口（AGENTS.md + .agents/skills）不需要本脚本。"
		;;
esac
