# promo：飛雷神 30 秒宣传片（Remotion）

- 红线见 [HARD_RULES.md](HARD_RULES.md)（拷自 remotion-starter，MIT）：动画只由帧号算出；不用 `Math.random` / `Date.now`；不用裸 CSS transition / animation（产品 CSS 里的过渡在 `src/overrides.css` 关掉）；`interpolate` 两端 clamp。
- Remotion 四个包钉 4.0.484（4.0.541 在本机加载不出根组件）。React 被 `remotion.config.ts` 钉到本工程，避免与 `../ui` 的 React 重复。
- 轮盘与确认卡是产品真组件（`../ui/overlay/Wheel.tsx`、`Confirmation.tsx`），动作名来自 `../src/actions.js` 的真词典。改产品 UI 后重渲即可同步。
- 结构：`src/timeline.ts`（节拍与音乐网格）→ `src/show.ts`（`showAt(t)` 纯函数，整片状态）→ 组件只画状态。文案在 `src/copy.ts`，换语言只换这里。
- 做法依据：`~/Documents/workspace_taterboom/vibe-motion-lab/notes/playbook.md`。
- 自查：`scripts/qa.sh` 半尺寸渲整片 + 拼图 + 抽帧；每次改完都要看图。
- 音乐、音效只用 CC0，出处记在 [CREDITS.md](CREDITS.md)。
