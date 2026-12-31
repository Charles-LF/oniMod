# 第三方声明

本仓库的发布包（`dist/<ModName>-v<version>.zip`）中随附以下第三方组件。

## PLib (`PLib.dll`)

- 项目：Peter Han's PLib — <https://github.com/peterhaneve/ONIMods>
- 来源：NuGet `PLib` 4.26.0
- 许可：MIT License，Copyright (c) 2025 Peter Han
- 使用方：`IceBox`（设置面板）、`loveFromWiki`（UI 按钮）
- 说明：`PLib.dll` 会随上述 mod 一起打包分发，本声明会一并放入发布包。

```text
MIT License

Copyright (c) 2025 Peter Han

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 仅构建期使用（不随 mod 分发）

- `Lib.Harmony.Ref` 2.4.2（Harmony，MIT License，<https://github.com/pardeike/Harmony>）：仅编译时引用，运行时使用游戏自带的 `0Harmony.dll`。
- 游戏程序集引用来自 `ci-refs/` 或本机游戏安装目录，仅用于编译，不进入任何发布包。
