using STRINGS;

namespace IceBox
{
    /// <summary>
    /// 模组文本。根类必须叫 STRINGS，LocalizationHelper 会把它展开成
    /// STRINGS.BUILDINGS.PREFABS.ICEBOX.* 这样的游戏标准键。
    /// </summary>
    public static class STRINGS
    {
        public static class BUILDINGS
        {
            public static class PREFABS
            {
                public static class ICEBOX
                {
                    public static LocString NAME = UI.FormatAsLink("IceBox", "IceBox");

                    public static LocString DESC = "Food spoilage can be slowed by ambient conditions as well as by refrigerators.";

                    public static LocString EFFECT =
                        "Stores " + UI.FormatAsLink("Food", "FOOD") +
                        " at an ideal " + UI.FormatAsLink("Temperature", "HEAT") + " to prevent spoilage.";

                    public static LocString LOGIC_PORT = "Full/Not Full";

                    public static LocString LOGIC_PORT_ACTIVE =
                        "Sends a " + UI.FormatAsAutomationState("Green Signal", UI.AutomationState.Active) + " when full";

                    public static LocString LOGIC_PORT_INACTIVE =
                        "Otherwise, sends a " + UI.FormatAsAutomationState("Red Signal", UI.AutomationState.Standby);
                }
            }
        }
    }
}
