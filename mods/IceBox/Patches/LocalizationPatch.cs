using HarmonyLib;

namespace IceBox.Patches
{
    [HarmonyPatch(typeof(Localization), nameof(Localization.Initialize))]
    internal static class LocalizationInitializePatch
    {
        private static void Postfix()
        {
            LocalizationHelper.Translate(typeof(STRINGS));
        }
    }
}
