using HarmonyLib;
using UnityEngine;

namespace IceBox.Patches
{
    /// <summary>
    /// 新建筑必须挂到科技树解锁列表和建造菜单里，否则无法正常建造。
    /// 原来手写的 Utils.AddPlan 已由游戏自带的 ModUtil.AddBuildingToPlanScreen 取代。
    /// </summary>
    [HarmonyPatch(typeof(Db), nameof(Db.Initialize))]
    internal static class DbInitializePatch
    {
        private const string TechId = "FinerDining";
        private const string PlanCategory = "Food";
        private const string PlanSubcategory = "storage";
        private const string PlaceAfter = "Refrigerator";

        private static void Postfix()
        {
            Tech tech = Db.Get().Techs.Get(TechId);
            if (tech != null)
            {
                tech.AddUnlockedItemIDs(IceBoxConfig.ID);
            }
            else
            {
                Debug.LogWarning("[IceBox] 找不到科技 " + TechId + "，冰柜不会被研究解锁");
            }

            ModUtil.AddBuildingToPlanScreen(PlanCategory, IceBoxConfig.ID, PlanSubcategory, PlaceAfter);
        }
    }
}
