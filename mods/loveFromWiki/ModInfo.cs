using HarmonyLib;
using KMod;
using PeterHan.PLib.Core;
using UnityEngine;

namespace LoveFromWiki
{
    // 入口类：每个 DLL 只能有一个 KMod.UserMod2 子类。
    public class ModInfo : UserMod2
    {
        public const string ModId = "Charles.LoveFromWiki";

        public override void OnLoad(Harmony harmony)
        {
            base.OnLoad(harmony);
            PUtil.InitLibrary(false); // WikiScreen 用到 PLib 的 PButton，需要先初始化 PLib
            Debug.Log("[" + ModId + "] loaded");
        }
    }
}
