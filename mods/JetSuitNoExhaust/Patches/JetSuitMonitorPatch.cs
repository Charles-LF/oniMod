using System.Collections.Generic;
using System.Reflection.Emit;
using HarmonyLib;
using UnityEngine;

namespace JetSuitNoExhaust.Patches
{
    /// <summary>
    /// 喷气服飞行时不再排放二氧化碳。
    /// JetSuitMonitor.Emit 里废气质量 = 燃料消耗 * 0.25f（build 766861），
    /// 把该常量改成 0f；燃料消耗、推力、落地判定等其余逻辑保持原样。
    /// </summary>
    [HarmonyPatch(typeof(JetSuitMonitor), nameof(JetSuitMonitor.Emit))]
    internal static class JetSuitMonitorPatch
    {
        private const float ExhaustMassRatio = 0.25f;

        private static IEnumerable<CodeInstruction> Transpiler(IEnumerable<CodeInstruction> instructions)
        {
            var matcher = new CodeMatcher(instructions)
                .MatchStartForward(new CodeMatch(OpCodes.Ldc_R4, ExhaustMassRatio));
            if (matcher.IsInvalid)
            {
                Debug.LogError("[JetSuitNoExhaust] JetSuitMonitor.Emit 中找不到废气系数常量 " +
                               ExhaustMassRatio + "，补丁未生效（游戏可能已更新）。");
                return matcher.Instructions();
            }

            matcher.Instruction.operand = 0f;
            return matcher.Instructions();
        }
    }
}
