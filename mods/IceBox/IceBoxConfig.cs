using System.Collections.Generic;
using STRINGS;
using TUNING;
using UnityEngine;

namespace IceBox
{
    /// <summary>
    /// 冰柜（IceBox）：3x3 的强化版冰箱，容量/耗电/内部温度由 <see cref="Settings"/> 配置。
    /// 新建筑会在 Db.Initialize 后由 Patches/DbPatch.cs 加入科技与建造菜单。
    /// </summary>
    public class IceBoxConfig : IBuildingConfig
    {
        public const string ID = "IceBox";

        // 动画资源在 <mod>/anim/assets/icebox/ 下（icebox_anim.bytes / icebox_build.bytes / icebox.png）
        private const string Anim = "icebox_kanim";

        public override BuildingDef CreateBuildingDef()
        {
            Settings settings = Settings.GetSettings();

            BuildingDef def = BuildingTemplates.CreateBuildingDef(
                id: ID,
                width: 3,
                height: 3,
                anim: Anim,
                hitpoints: 30,
                construction_time: 10f,
                construction_mass: TUNING.BUILDINGS.CONSTRUCTION_MASS_KG.TIER4,
                construction_materials: MATERIALS.RAW_MINERALS,
                melting_point: 800f,
                build_location_rule: BuildLocationRule.OnFloor,
                decor: TUNING.BUILDINGS.DECOR.BONUS.TIER1,
                noise: NOISE_POLLUTION.NOISY.TIER0,
                temperature_modification_mass_scale: 0.2f);

            def.RequiresPowerInput = true;
            def.AddLogicPowerPort = false;
            def.EnergyConsumptionWhenActive = settings.IceBoxPowerW;
            def.SelfHeatKilowattsWhenActive = 0f;
            def.ExhaustKilowattsWhenActive = 0f;
            def.LogicOutputPorts = new List<LogicPorts.Port>
            {
                LogicPorts.Port.OutputPort(
                    FilteredStorage.FULL_PORT_ID,
                    new CellOffset(0, 1),
                    STRINGS.BUILDINGS.PREFABS.ICEBOX.LOGIC_PORT,
                    STRINGS.BUILDINGS.PREFABS.ICEBOX.LOGIC_PORT_ACTIVE,
                    STRINGS.BUILDINGS.PREFABS.ICEBOX.LOGIC_PORT_INACTIVE,
                    false,
                    false)
            };
            def.Floodable = false;
            def.PermittedRotations = PermittedRotations.FlipH;
            def.ViewMode = OverlayModes.Power.ID;
            def.AudioCategory = "Metal";
            def.AddSearchTerms(SEARCH_TERMS.FRIDGE);

            return def;
        }

        public override void ConfigureBuildingTemplate(GameObject go, Tag prefab_tag)
        {
            // 让冰柜算作厨房的“冰箱”设施（和原版 RefrigeratorConfig 一致）
            go.GetComponent<KPrefabID>().AddTag(RoomConstraints.ConstraintTags.KitchenRefrigerator, false);
        }

        public override void DoPostConfigureComplete(GameObject go)
        {
            Settings settings = Settings.GetSettings();

            Storage storage = go.AddOrGet<Storage>();
            storage.showInUI = true;
            storage.showDescriptor = true;
            storage.storageFilters = STORAGEFILTERS.FOOD;
            storage.allowItemRemoval = true;
            storage.capacityKg = settings.IceBoxStorageKg;
            storage.storageFullMargin = STORAGE.STORAGE_LOCKER_FILLED_MARGIN;
            storage.fetchCategory = Storage.FetchCategory.GeneralStorage;
            storage.showCapacityStatusItem = true;

            Prioritizable.AddRef(go);
            go.AddOrGet<TreeFilterable>().allResourceFilterLabelString = UI.UISIDESCREENS.TREEFILTERABLESIDESCREEN.ALLBUTTON_EDIBLES;
            go.AddOrGet<FoodStorage>();
            go.AddOrGet<Refrigerator>();

            RefrigeratorController.Def def = go.AddOrGetDef<RefrigeratorController.Def>();
            def.powerSaverEnergyUsage = 20f;
            def.coolingHeatKW = 0.2f;
            def.steadyHeatKW = 0f;
            def.simulatedInternalTemperature = settings.SimulatedInternalTemperatureK;

            go.AddOrGet<UserNameable>();
            go.AddOrGet<DropAllWorkable>();
            go.AddOrGetDef<RocketUsageRestriction.Def>().restrictOperational = false;
            go.AddOrGetDef<StorageController.Def>();
        }
    }
}
