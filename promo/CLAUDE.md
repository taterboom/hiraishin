# promo：飛雷神 30 秒宣传片（Remotion）

- 红线见 [HARD_RULES.md](HARD_RULES.md)（拷自 remotion-starter，MIT）：动画只由帧号算出；不用 `Math.random` / `Date.now`；不用裸 CSS transition / animation（产品 CSS 里的过渡在 `src/overrides.css` 关掉）；`interpolate` 两端 clamp。
- Remotion 四个包钉 4.0.484（4.0.541 在本机加载不出根组件）。React 被 `remotion.config.ts` 钉到本工程，避免与 `../ui` 的 React 重复。
- 轮盘与确认卡是产品真组件（`../ui/overlay/Wheel.tsx`、`Confirmation.tsx`），动作名来自 `../src/actions.js` 的真词典。改产品 UI 后重渲即可同步。
- 结构：`src/timeline.ts`（节拍与音乐网格）→ `src/show.ts`（`showAt(t)` 纯函数，整片状态）→ 组件只画状态。文案在 `src/copy.ts`，换语言只换这里。
- 做法依据：`~/Documents/workspace_taterboom/vibe-motion-lab/notes/playbook.md`。
- 画幅：`Promo-{en,zh,ja}` 是 16:9 母版；`PromoTall-{en,zh,ja}` 是 9:16（小红书 / Reels / Shorts），同一部片，只换 `src/layout.ts` 里的摆位（按键在上、标题居中、窗口铺满宽、镜头推得更近，画面下四分之一留给平台的标题和按钮）。改摆位后两种都要看图；横版可与旧成片逐帧比 PSNR 确认没变。
- 动图：从母版截「甩一下 → 后退」那 6.75 秒（4.47–11.22 秒，首尾同一画面，可无缝循环），见 `docs/LAUNCH.md` 的素材表。
- 功能系列短片在 `src/series/`：`stage.tsx` 是共用舞台，五集都在 `episodes.tsx`，片中文字三语都在 `copy.ts`，合成总片在 `all.tsx`（id `all`、`all-en`、`all-ja`，配乐由 `music.sh` 循环加长；改任何一集的时长后要重新对齐片尾重音，对不上会直接报错）；只介绍功能，不加剧情。`src/series/render.sh [id ...]` 出片到 `docs/launch/series/`；换配乐或音效后先跑 `node src/series/levels.mjs`。
- 系列片的横版：窗口和窗口里的动作只有一套坐标（9:16 画幅），`stage.tsx` 的 `LAYOUT.wide` 把整组平移放大到右边，文字排左边；改动作两种画幅同时变。`all-wide*` 用 `render.sh` 出，官网循环小片（`loop-*`，无声、无片尾、首尾淡接）用 `src/series/loops.sh [集-语言 ...]` 出到 `site/media/`（mp4、jpg、gif）。
- 自查：`scripts/qa.sh` 半尺寸渲整片 + 拼图 + 抽帧；每次改完都要看图。
- 音乐、音效只用 CC0，出处记在 [CREDITS.md](CREDITS.md)。
