using HarmonyLib;
using KMod;
using UnityEngine;

namespace JetSuitNoExhaust
{
    // 入口类：每个 DLL 只能有一个 KMod.UserMod2 子类（KMod/DLLLoader.cs 会检查）。
    // base.OnLoad(harmony) 内部会执行 harmony.PatchAll(this.assembly)。
    public class ModInfo : UserMod2
    {
        public const string ModId = "Charles.JetSuitNoExhaust";

        public override void OnLoad(Harmony harmony)
        {
            base.OnLoad(harmony);
            Debug.Log("[" + ModId + "] loaded");
        }
    }
}
