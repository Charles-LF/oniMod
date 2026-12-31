using System.Reflection;
using HarmonyLib;
using UnityEngine;

namespace LoveFromWiki.Patches
{
    /// <summary>在详情面板（DetailTabHeader）里追加一个 WIKI 标签页。</summary>
    [HarmonyPatch(typeof(DetailTabHeader), nameof(DetailTabHeader.Init))]
    internal static class DetailTabHeaderPatch
    {
        private const string TabId = "WIKITAB";
        private const string TabTitle = "WIKI";
        private const string TabTooltip = "<b>查看WIKI</b>\n爱来自缺氧中文维基";

        private static void Postfix(DetailTabHeader __instance)
        {
            MethodInfo makeTab = AccessTools.Method(typeof(DetailTabHeader), "MakeTab");
            if (makeTab == null)
            {
                Debug.LogError("[loveFromWiki] 找不到 DetailTabHeader.MakeTab，无法添加 WIKI 标签页（游戏可能已更新）。");
                return;
            }

            Sprite sprite = Assets.GetSprite("icon_display_screen_properties");
            if (sprite == null)
            {
                Debug.LogError("[loveFromWiki] 找不到图标 icon_display_screen_properties");
                return;
            }

            // MakeTab 内部用 Util.KInstantiateUI 克隆传入的 GameObject 作为标签页内容。
            // 模板对象保持未激活：克隆体被激活时才执行 WikiScreen.OnPrefabInit，
            // 避免模板对象自己也初始化一遍、残留在场景里。
            var template = new GameObject("WikiScreen");
            template.SetActive(false);
            template.AddComponent<WikiScreen>();

            makeTab.Invoke(__instance, new object[] { TabId, TabTitle, sprite, TabTooltip, template });

            Object.Destroy(template);
        }
    }
}
