using HarmonyLib;
using UnityEngine;

namespace IceBox.Patches
{
    /// <summary>按设置调整原版冰箱（RefrigeratorConfig）的耗电、发热、容量与内部设定温度。</summary>
    [HarmonyPatch(typeof(RefrigeratorConfig))]
    internal static class RefrigeratorConfigPatches
    {
        [HarmonyPatch(nameof(RefrigeratorConfig.CreateBuildingDef))]
        [HarmonyPostfix]
        private static void CreateBuildingDefPostfix(BuildingDef __result)
        {
            Settings settings = Settings.GetSettings();
            __result.EnergyConsumptionWhenActive = settings.RefrigeratorPowerW;
            __result.SelfHeatKilowattsWhenActive = settings.RefrigeratorSelfHeatKw;
        }

        [HarmonyPatch(nameof(RefrigeratorConfig.DoPostConfigureComplete))]
        [HarmonyPostfix]
        private static void DoPostConfigureCompletePostfix(GameObject go)
        {
            Settings settings = Settings.GetSettings();

            go.AddOrGet<Storage>().capacityKg = settings.RefrigeratorStorageKg;
            go.AddOrGetDef<RefrigeratorController.Def>().simulatedInternalTemperature = settings.SimulatedInternalTemperatureK;
        }
    }
}
