using HarmonyLib;

namespace IceBox.Patches
{
    /// <summary>
    /// 食物所在格的大气环境一律按“无菌”处理（RotAtmosphereQuality.Sterilizing），
    /// 任何气体环境下都不会因大气质量加速腐烂。
    /// 注意：这是全局效果，对所有食物生效，并不只限冰柜内的食物。
    /// </summary>
    [HarmonyPatch(typeof(Rottable), nameof(Rottable.AtmosphereQuality))]
    internal static class RottableAtmosphereQualityPatch
    {
        private static void Postfix(ref Rottable.RotAtmosphereQuality __result)
        {
            __result = Rottable.RotAtmosphereQuality.Sterilizing;
        }
    }
}
