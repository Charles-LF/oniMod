using System;
using System.IO;
using System.Reflection;
using KMod;
using PeterHan.PLib.Core;

namespace IceBox
{
    /// <summary>注册模组文本并加载 <mod>/translations/&lt;语言代码&gt;.po 翻译。</summary>
    internal static class LocalizationHelper
    {
        public static void Translate(Type root)
        {
            Localization.RegisterForTranslation(root);
            LoadStrings();
            LocString.CreateLocStringKeys(root, null);
            Localization.GenerateStringsTemplate(root, Path.Combine(Manager.GetDirectory(), "strings_templates"));
        }

        private static void LoadStrings()
        {
            Localization.Locale locale = Localization.GetLocale();
            if (locale == null)
            {
                return;
            }

            string modPath = PUtil.GetModPath(Assembly.GetExecutingAssembly());
            string poPath = Path.Combine(modPath, "translations", locale.Code + ".po");
            if (File.Exists(poPath))
            {
                Localization.OverloadStrings(Localization.LoadStringsFile(poPath, false));
            }
        }
    }
}
