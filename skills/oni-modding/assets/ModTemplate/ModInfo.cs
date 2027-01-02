using System.Collections.Generic;
using HarmonyLib;
using KMod;
using UnityEngine;

namespace __MOD_NAME__
{
	// 入口类：每个 DLL 只能有一个 KMod.UserMod2 子类（KMod/DLLLoader.cs 会检查，多于一个会中止加载）。
	// 加载流程：loader 设置好 assembly / path / mod 后调用 OnLoad(harmony)；
	//           base.OnLoad(harmony) 内部就是 harmony.PatchAll(this.assembly)。
	public class ModInfo : UserMod2
	{
		public override void OnLoad(Harmony harmony)
		{
			base.OnLoad(harmony); // 应用本程序集内所有 [HarmonyPatch] 类
			Debug.Log("[__STATIC_ID__] loaded from " + path);
		}

		public override void OnAllModsLoaded(Harmony harmony, IReadOnlyList<Mod> mods)
		{
			// 所有 mod 都加载完后才回调：需要引用其他 mod 添加的建筑/元素/配方时放这里
		}
	}
}
