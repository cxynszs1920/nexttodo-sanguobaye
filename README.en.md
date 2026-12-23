# Sanguo Baye

The classic strategy game Sanguo Baye from BBK electronic dictionaries, ported to NextTodo. It embeds the original refined game data and the complete original C engine, with all menus and battles intact. Tap the screen to play, and saves sync with your account.

## How to use

Once installed, a "Sanguo Baye" page appears. Tap menus, options or the map on screen to play; on a computer the arrow keys, Enter, Space, H (Help) and S (Search) also work.

The game has no auto-save: save manually from the in-game menu before leaving the page or app. "Backups" at the top right snapshots your in-game save slots and lists them with Restore / Delete buttons. Expand "Import / Export text (optional)" to keep backup text outside the plugin for reinstalling after uninstalling. Live battle screens cannot be snapshotted — save from the in-game menu first.

On a phone, tap "Portrait" to rotate and enlarge the device shell to fill the screen, then "Landscape" to restore.

## Permissions

This plugin asks for no permissions. It only uses the plugin's own storage for game saves.

## Sources and licensing

This plugin consists of the following parts, with their sources, licenses and redistribution status:

| Part | Source | License | Redistribution |
| --- | --- | --- | --- |
| Host adaptation, UI, touch/display handling and backup code written for this plugin | This project (cxynszs1920) | MIT, Copyright (c) 2026 cxynszs1920 (see [LICENSE](LICENSE)) | Allowed (MIT, keep the copyright and license notice) |
| Original C engine and game resources shipped with its source | [lyxverycool/sanguobaye_c](https://github.com/lyxverycool/sanguobaye_c) (iBaye; engine source at `gitee.com/bgwp/iBaye`) | MIT, Copyright (c) 2015 loongw (full text at the end of [LICENSE](LICENSE)) | Allowed (MIT, keep the copyright and license notice) |
| H5 port runtime files (`baye.js`, `bridge.js`, `lcd.js`, etc., adapted here for NextTodo) | [lyxverycool/sanguobaye_h5](https://github.com/lyxverycool/sanguobaye_h5) (its README points to `gitee.com/bgwp/iBaye`) | No separate LICENSE in the repository; based on the MIT-licensed iBaye engine above | Engine portion allowed under its upstream MIT license; the H5 repository has no separate license statement |
| Game data `SGBY.lib` ("原版精修版", refined from the original 4988 data; embedded as hex text `sgby-lib.hex.txt`) | [lyxverycool/sanguobaye_h5/src/libs/SGBY.lib](https://github.com/lyxverycool/sanguobaye_h5/tree/master/src/libs) (refinement notes in `SGBY.lib.txt`); the upstream MIT-licensed iBaye source also ships game data such as `src/dat.lib.orig`, `src/font.bin`, `src/Gamhzk.bin` | Upstream iBaye distributes its game data under MIT; the H5 repository containing `SGBY.lib` has no separate LICENSE, and rights in the original BBK game data and community refinements remain with their respective owners | Redistributed under the upstream iBaye MIT license with its copyright notice retained; this project claims no ownership of the original data or community refinements and will cooperate if a rights holder objects |

In [LICENSE](LICENSE), the MIT grant covers only the parts written by cxynszs1920; the upstream MIT copyright notice and license text of loongw are retained in full as required.

### License texts (shipped with the plugin package)

MIT License — Copyright (c) 2026 cxynszs1920

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

The MIT License (MIT) — Copyright (c) 2015 loongw

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
