# 三国霸业

把步步高电子词典上的经典策略游戏《三国霸业》移植到 NextTodo：内置原版精修数据，完整保留原版 C 引擎的玩法、菜单与战斗，点按屏幕即可游玩，存档跟随账号同步。

## 怎么用

装好后多出一页“三国霸业”。点按屏幕上的菜单、选项或地图即可操作，电脑上也支持方向键、回车、空格、H（帮助）、S（查找）。

游戏没有自动存档，请在游戏内菜单手动存档；切换页面或退出 App 前先存档，以免进度丢失。右上角“备份”会自动保存当前游戏内存档位，列表里可随时“恢复”或“删除”；展开“导入 / 导出文本（可选）”可把备份文本保存在插件外，适用于卸载插件再装回来时使用。战斗中无法备份即时画面，请先在游戏内菜单存档。

手机端可点“竖屏”把掌机外壳旋转放大铺满屏幕，再点“横屏”恢复。

## 权限

本插件不申请任何权限，只用插件自己的存储空间保存游戏进度。

## 来源与许可

本插件由三部分构成，各自的来源、许可证和再分发情况如下：

| 部分 | 来源 | 许可证 | 是否允许再分发 |
| --- | --- | --- | --- |
| 本插件新增的宿主适配、界面、触控与备份代码 | 本项目（cxynszs1920） | MIT，Copyright (c) 2026 cxynszs1920（见 [LICENSE](LICENSE)） | 允许（MIT，需保留版权声明与许可文本） |
| 原版 C 引擎与随源码分发的游戏资源 | [lyxverycool/sanguobaye_c](https://github.com/lyxverycool/sanguobaye_c)（iBaye，引擎源码来自 `gitee.com/bgwp/iBaye`） | MIT，Copyright (c) 2015 loongw（原文见 [LICENSE](LICENSE) 末尾） | 允许（MIT，需保留版权声明与许可文本） |
| H5 移植版运行时文件（`baye.js`、`bridge.js`、`lcd.js` 等，本插件在其上做 NextTodo 适配） | [lyxverycool/sanguobaye_h5](https://github.com/lyxverycool/sanguobaye_h5)（README 注明引擎源码为 `gitee.com/bgwp/iBaye`） | 仓库未附单独 LICENSE，基于上述 MIT 许可的 iBaye 引擎 | 引擎部分依上游 MIT 允许再分发；H5 仓库未单独声明许可 |
| 游戏数据 `SGBY.lib`（“原版精修版（基于4988原始版本调整）”，以十六进制文本内嵌为 `sgby-lib.hex.txt`） | [lyxverycool/sanguobaye_h5/src/libs/SGBY.lib](https://github.com/lyxverycool/sanguobaye_h5/tree/master/src/libs)（精修说明见同目录 `SGBY.lib.txt`）；上游 iBaye 的 MIT 许可源码亦包含游戏数据 `src/dat.lib.orig`、`src/font.bin`、`src/Gamhzk.bin` 等 | 上游 iBaye 以 MIT 许可随源码分发数据；`SGBY.lib` 所在的 H5 仓库未附单独 LICENSE，原版《三国霸业》数据与社区精修成果的权利归原权利人及社区作者所有 | 依据上游 iBaye 的 MIT 许可随本插件再分发，并完整保留上游版权声明；本项目不主张原版数据与精修数据的版权，若权利人提出异议将配合处理 |

本插件的 [LICENSE](LICENSE) 中，MIT 仅适用于 cxynszs1920 编写的部分，同时按上游要求完整保留了 loongw 的 MIT 版权声明与许可原文。

### 许可原文（随插件包附带）

MIT License — Copyright (c) 2026 cxynszs1920

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

The MIT License (MIT) — Copyright (c) 2015 loongw

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
