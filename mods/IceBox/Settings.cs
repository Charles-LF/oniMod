using Newtonsoft.Json;
using PeterHan.PLib.Options;

namespace IceBox
{
    /// <summary>
    /// 模组设置（PLib 选项面板 / config.json）。
    /// JsonProperty 名称沿用旧版本，保证已有玩家的 config.json 继续生效。
    /// </summary>
    public class Settings
    {
        private static Settings instance = new Settings();

        public static Settings GetSettings()
        {
            return instance;
        }

        public static void Init(Settings settings)
        {
            if (settings != null)
            {
                instance = settings;
            }
        }

        [Option("冰柜容量（千克）", "How much food can be stored in the IceBox? (kg)")]
        [JsonProperty("Defultstorage")]
        public float IceBoxStorageKg { get; set; } = 520f;

        [Option("冰柜耗电（瓦）", "How much power is used by the IceBox? (W)")]
        [JsonProperty("DefultPower")]
        public float IceBoxPowerW { get; set; } = 240f;

        [Option("原版冰箱耗电（瓦）", "How much power does the vanilla Refrigerator use? (W)")]
        [JsonProperty("RefrigeratorPower")]
        public float RefrigeratorPowerW { get; set; } = 120f;

        [Option("原版冰箱容量（千克）", "How much food can the vanilla Refrigerator store? (kg)")]
        [JsonProperty("RefrigeratorStorage")]
        public float RefrigeratorStorageKg { get; set; } = 100f;

        [Option("冰箱内部设定温度（开尔文）", "Simulated internal temperature of refrigerators in Kelvin (233.15 K = -40 °C)")]
        [JsonProperty("SimulatedInternalTemperature")]
        public float SimulatedInternalTemperatureK { get; set; } = 233.15f;

        [Option("原版冰箱工作时发热（千瓦）", "Heat output of the vanilla Refrigerator while active (kW)")]
        [JsonProperty("RefrigeratorSelfHeatKilowattsWhenActive")]
        public float RefrigeratorSelfHeatKw { get; set; } = 0f;
    }
}
