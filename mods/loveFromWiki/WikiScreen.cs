using System.Diagnostics;
using System.Text.RegularExpressions;
using PeterHan.PLib.UI;
using UnityEngine;
using UnityEngine.UI;

namespace LoveFromWiki
{
    /// <summary>
    /// 详情面板里的 WIKI 标签页：根据当前选中的目标生成跳转到中文维基的按钮。
    /// 由 Patches/DetailTabHeaderPatch.cs 通过 DetailTabHeader.MakeTab 挂到面板上。
    /// </summary>
    public class WikiScreen : DetailScreenTab
    {
        private const string BwikiBaseUrl = "https://wiki.biligame.com/oni/";
        private const string WikiGgBaseUrl = "https://oxygennotincluded.wiki.gg/zh/";
        private const string PanelLabelId = "WIKILabel1";
        private const string PanelText =
            "代码基本是抄游佬的\n\nc#基本是不会的\n\n皮肤名称是不会处理的\n\n最后\n\n点击上面按钮空就能跳转啦！";
        private const string PanelTooltip = "Alright, go ahead and enjoy your game now!";

        // KSelectable.GetName() 可能返回 <link="DININGTABLE">餐桌</link> 这种富文本
        private static readonly Regex LinkTagRegex = new Regex(@"<link=""[^""]+"">(.*?)</link>", RegexOptions.Compiled);

        private CollapsibleDetailContentPanel wikiPanel;
        private GameObject lastTarget;
        private bool contentInitialized;
        private bool buttonsCreated;
        private string itemName = "";

        public override bool IsValidForTarget(GameObject target)
        {
            return true;
        }

        protected override void OnPrefabInit()
        {
            base.OnPrefabInit();

            // 面板会作为标签页内容放进详情面板容器，需要 UI 布局组件
            gameObject.AddComponent<RectTransform>();
            gameObject.AddOrGet<ContentSizeFitter>();
            var layout = gameObject.AddOrGet<VerticalLayoutGroup>();
            layout.spacing = 10f;
            layout.padding = new RectOffset(5, 5, 5, 5);
            layout.childAlignment = TextAnchor.UpperCenter;
            gameObject.AddOrGet<LayoutElement>();
            gameObject.AddOrGet<CanvasRenderer>();
            gameObject.AddOrGet<Image>();

            wikiPanel = CreateCollapsableSection("Charles的碎碎念");
        }

        // DetailScreenTab.Update 每帧都会调用 Refresh(false)，这里只在目标变化（或强制刷新）时重建内容
        protected override void Refresh(bool force = false)
        {
            if (wikiPanel == null)
            {
                return;
            }

            EnsureButtons();

            if (!force && contentInitialized && selectedTarget == lastTarget)
            {
                return;
            }

            contentInitialized = true;
            lastTarget = selectedTarget;
            RefreshContent(selectedTarget);
        }

        private void EnsureButtons()
        {
            if (buttonsCreated)
            {
                return;
            }

            buttonsCreated = true;

            GameObject wikiGgButton = CreateCustomButton("ggButton", "GG原站点", "点击跳转到原站点", OnClickWikiGg);
            wikiGgButton.transform.SetParent(transform, false);
            wikiGgButton.transform.SetSiblingIndex(1);

            GameObject bwikiButton = CreateCustomButton("bwikiButton", "bwiki镜像站", "点击跳转到镜像站", OnClickBwiki);
            bwikiButton.transform.SetParent(transform, false);
            bwikiButton.transform.SetSiblingIndex(2);
        }

        private void OnClickWikiGg()
        {
            OpenUrl(WikiGgBaseUrl);
        }

        private void OnClickBwiki()
        {
            OpenUrl(BwikiBaseUrl);
        }

        private void OpenUrl(string baseUrl)
        {
            KMonoBehaviour.PlaySound(GlobalAssets.GetSound("HUD_Click", false));
            Process.Start(new ProcessStartInfo(baseUrl + itemName) { UseShellExecute = true });
        }

        private void RefreshContent(GameObject targetEntity)
        {
            itemName = "";
            if (targetEntity != null)
            {
                KSelectable selectable = targetEntity.GetComponent<KSelectable>();
                string displayName = selectable != null ? selectable.GetName() : targetEntity.name;
                Match match = LinkTagRegex.Match(displayName);
                itemName = match.Success ? match.Groups[1].Value : displayName;
            }

            wikiPanel.SetActive(true);
            wikiPanel.SetLabel(PanelLabelId, PanelText, PanelTooltip);
            wikiPanel.Commit();
        }

        private static GameObject CreateCustomButton(string name, string text, string tooltip, System.Action onClick)
        {
            var button = new PButton(name)
            {
                Text = text,
                ToolTip = tooltip,
                OnClick = go => onClick?.Invoke()
            }.SetKleiBlueStyle();
            return button.Build();
        }
    }
}
