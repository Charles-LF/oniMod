---
name: oni-art
description: Use when the user asks to create, draw, modify, recolor, or package textures, sprites, icons, preview images, or KAnim animations (kanim / anim.bytes / build.bytes / SCML) for Oxygen Not Included (缺氧) mods - e.g. 给建筑画贴图/换皮/换色、给建筑或物品做/加动画、做建造菜单图标、画 mod 预览图 preview.png、改现有 kanim 贴图、拆 kanim 看帧/参考素材。用户只需描述想要什么效果，agent 负责出图、打包 kanim、生成预览并接入 mod。
---

<!-- oni-skill-pointer：本目录是Claude Code 技能发现入口 .claude/skills（与 .agents/skills 同步）；完整内容在仓库 skills/ 下 -->

# oni-art（入口）

本仓库的完整技能内容在 **`skills/oni-art/SKILL.md`**（相对仓库根目录）。请先完整阅读该文件，再按其流程工作；技能自带的脚本、风格文档、参考图与示例都在 `skills/oni-art/` 下（如 `scripts/ink.mjs`、`scripts/kanim-pack.mjs`、`references/`、`examples/`）。

通用仓库规则与工作流见仓库根 `AGENTS.md`；新环境先运行 `bash scripts/bootstrap.sh && bash scripts/doctor.sh`。
