using HarmonyLib;
using KMod;
using PeterHan.PLib.Core;
using PeterHan.PLib.Options;
using UnityEngine;

namespace IceBox
{
    // 入口类：每个 DLL 只能有一个 KMod.UserMod2 子类。
    public class ModInfo : UserMod2
    {
        public override void OnLoad(Harmony harmony)
        {
            base.OnLoad(harmony); // 应用本程序集内所有 [HarmonyPatch]（也就是 harmony.PatchAll）
            PUtil.InitLibrary(false);
            new POptions().RegisterOptions(this, typeof(Settings));
            Settings.Init(POptions.ReadSettings<Settings>());
            Debug.Log("[IceBox] loaded");
        }
    }
}
