#!/usr/bin/env bash
# 输出指定 mod 在 mod_info.yaml 中声明的版本号
# 用法: get-version.sh <ModName>
set -euo pipefail
source "$(dirname "$0")/_common.sh"

[ $# -eq 1 ] || die "用法: $0 <ModName>"
mod_version "$1"
