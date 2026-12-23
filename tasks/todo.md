# 系列片用到官网、商店、README（2026-12-23，用户「都搞，你来搞」）

一套横版（文字在左，窗口在右）供官网和商店共用；窗口里的动画与竖版是同一份代码，只重排周围的文字。竖版成片不能变。

- [x] 1. `stage.tsx` 加横版排法；竖版逐帧对比确认没变
- [x] 2. 官网循环小片：五集 × 中英日，无声、无片尾、首尾衔接，`site/media/<集>-<语言>.mp4` 和封面
- [x] 3. 三语首页：每段功能旁放对应小片（滚到才播、可暂停、尊重「减少动态效果」），补「一次跳多个标签」一段，每段有锚点
- [x] 4. 总片横版三语 `all-wide{,-en,-ja}.mp4`，给 YouTube / 商店；写好 YouTube 标题和描述
- [x] 5. 动图：README 放中文五条；V2EX / 技术文用官网图片链接
- [x] 6. 扩展设置页：轮盘说明旁链接到官网演示（随下个版本发，不单独发版）
- [x] 7. 发布页加「回复用」对照：什么问题发哪一条
- [x] 8. 检查后部署官网，线上核对视频分段请求
- 用户要做：上传 YouTube、填商店后台

# 功能系列短片（2026-12-22）

目标：每集介绍一个功能。功能名常驻，下面一行写当前步骤，窗口里直接演示。**不编故事、不演情节**（用户 2026-12-22 否决了第 1 集的「订酒店」剧情版）。9:16、10–12 秒（重点集 21 秒）、中文。
沿用：真轮盘 / 真确认卡组件、`promo/HARD_RULES.md`。原第 5 集「复制 Markdown 链接」按用户要求去掉。

| 集 | 功能 | 操作 | 成片（`docs/launch/series/`） |
| --- | --- | --- | --- |
| 1 | 关闭右侧标签页 | 左下 ↙，先显示数量再确认 | `close-right.mp4` 10.9 秒 |
| 2 | 一次跳过多个标签 | 左 ← + 滚轮，标签栏先高亮 | `jump.mp4` 12.2 秒 |
| 3 | 选中文字，发给 AI | 左上 ↖，片中注明已开启「发送后返回来源页」 | `send-ai.mp4` 11.1 秒 |
| 4 | 单手画圈，召出轮盘 | 画一圈半，点击执行 | `circle.mp4` 10.2 秒 |
| 5（重点） | 后退、前进、来回切 | 上 ↑ 后退两次，下 ↓ 前进，右下 ↘ 在最近两页间来回切；落点由产品的 `src/history.js` 算出 | `history.mp4` 20.9 秒 |

红线：不仿造 ChatGPT / Claude 页面；按键写「Option / Alt」；片里不写试用与价格；音效音量按实测响度自动算（`levels.mjs`）。

- [x] 1. 共用组件 `promo/src/series/stage.tsx`，五集写在 `episodes.tsx`
- [x] 2. 五集成片 + 封面；tsc 通过，逐集抽帧看图，响度 −16.4 到 −16.8 LUFS。重出：`bash promo/src/series/render.sh [id ...]`
- [x] 3. 片中画的圈用 `src/circle.js` 验证能召出轮盘（正好 1.5 圈判定不通过，改为 1.62 圈）
- [x] 4. 用户看片：方向认可；按反馈把「轮盘出现」和「指针滑到按钮」拆成两步，轮盘先单独停约 1 秒，指针停在图标下方
- [x] 5. 第 5 集「来回切」按「切回上一 Tab」理解，用户 2026-12-23 确认
- [x] 6. 标题、作品描述、置顶评论已并入[发布页](../docs/launch/index.html#series-history)「功能系列短片」，并打进 `dist/Hiraishin-CN.zip` 和 `dist/Hiraishin-launch.zip`。建议发布顺序：后退前进来回切 → 关闭右侧 → 一次跳多个 → 发给 AI → 画圈
- [x] 7. 五集合成总片 `all.mp4`（62 秒，2026-12-23）：开头列五个功能，去掉中间片尾，配乐连续，最后一个重音落在片尾；文案在[发布页](../docs/launch/index.html#series-all)
- [x] 8. 总片英文、日文版 `all-en.mp4`、`all-ja.mp4`（各 62 秒）：片中文字都在 `promo/src/series/copy.ts`，轮盘和确认卡用产品自己的英日界面；X、竖屏短视频文案已进发布页
- [ ] 9. 用户 2026-12-23 晚发布总片中、英、日三版；回收数据和评论，再定单集发布时间

# 英文与日文宣发（2026-12-21）

- [x] [调研简报](../docs/launch/intl/research.md)核对美英规格、日本出欠表习惯和 2027 年 1 月的星期。英文选中显示器型号，日文亲手填 ×。两片均用产品真实轮盘和自制示例页，无配音。
- [x] `bash promo/src/intl/render.sh` 生成两语言的 4:5、9:16 视频与同尺寸封面。单独重出用 `bash promo/src/intl/render.sh ja Feed` 或 `bash promo/src/intl/render.sh en Short`。成片约 −16.3 / −16.5 LUFS，字幕、按键与操作提示音起音 120 ms 比音乐高 4.7–9.5 dB。
- [x] [发布页](../docs/launch/index.html)默认打开英文片，切换语言同步预览、下载、商店与官网。运行 `node promo/src/cn/pack.mjs` 生成 `dist/Hiraishin-EN-JA.zip`、中文包和全部渠道包。桌面与窄屏检查视频、下载链接、复制与手动选择。未代发或排程。

# 中文首发素材（2026-12-20）

- [x] 整理[公开讨论、平台案例与选题依据](../docs/launch/cn/research.md)。
- [x] [发布页](../docs/launch/index.html) 中小红书和抖音共用同一条 17.4 秒网申竖片、封面、标题、作品描述和置顶评论。其他平台放在折叠区。
- [x] 用 `bash promo/src/cn/render.sh video` 重出网申竖片和封面。用 `node promo/src/cn/pack.mjs` 打包到 `dist/Hiraishin-CN.zip` 和 `dist/Hiraishin-launch.zip`。
- [x] 桌面与窄屏浏览器检查复制、预览和视频播放。成片字幕提示音按起音 120 ms、转场 250 ms 测得比同期配乐高 6.4–9.3 dB。未向平台发布。

# 1.2.0 发版：画圈召出（R53）（2026-11-15）

照 1.1.0 的做法。1.1.0 已过审上架（商店页显示 1.1.0，更新于 2026-11-11）。

- [x] 1. 给 1.1.0 补 `v1.1.0` tag（打在 `1af329f`，只打本地）
- [x] 2. 版本号 1.2.0：manifest、package.json / lock、`site/actions.json`、三语隐私页「适用版本」
- [x] 3. 商店长描述三语各加一句画圈召出（STORE_LISTING）；官网三语首页「按住、甩动、松开」段和 JSON-LD featureList 加同一句；llms.txt 加一句
- [x] 4. 验证：单元、check、`npm run package` 出 `dist/hiraishin-1.2.0.zip`，并和 1.1.0 比文件清单（应只多 `src/circle.js`）；浏览器完整回归跑在发布版上（跑之前确认没有别的无头 Chrome）→ 单元 144/144、check 通过、包只多 `src/circle.js`、manifest 只改版本号、回归 83/83
- [x] 5. 提交：发版一个提交；宣传片（`promo/`、网站放片）单独一个提交
- [x] 6a. 部署网站（隐私页 1.2.0 + 画圈文案 + 宣传片）。上线后发现视频不支持分段请求（Range 一律回 200 整个文件），Safari 不播；加 `site/worker.js`（只接管 `/media/*`，206 / 416），本地与线上均已验证
- [x] 6b. 商店 1.2.0 已上架，三语长描述均含画圈召出（2026-12-20 核对公开页）
- [ ] 6c. 核对商店后台的宣传视频链接，补 `v1.2.0` tag

# 宣传片 30 秒（2026-11-15，三语已出，英文版已上 YouTube）

依据：`~/Documents/workspace_taterboom/vibe-motion-lab/notes/playbook.md` 的宣传片路线（节拍表 8–12 拍、每拍一个主动作、转场重叠 6–12 帧；pixel2motion 数值档位；真实素材）+ 通用做法 1–8。
已定（用户 2026-11-15）：30 秒、16:9 1920×1080 30fps、先英文后中日、不配音，用配乐和音效。

## 路线

- 工程：`promo/` 独立 Remotion 工程（自己的 package.json，不动扩展依赖），Remotion 四个包钉 **4.0.484**。成片输出到 `promo/out/`（不入库）。
- **轮盘用真组件**：直接 import `ui/overlay/Wheel.tsx` 和它的 CSS，按帧号传 `activeIndex` / `offset` / `hint`，画面和产品像素一致、矢量清晰；CSS 过渡和 `hub-roll` 在视频里关掉，改由帧号驱动。
- 浏览器窗口、标签栏、光标、Alt 键帽用代码画（中性外观，不仿 Chrome 商标）；网页内容：落地页是 `site/` 的真截图（三语），两篇文档在 `promo/src/Pages.tsx` 里画（为了逐词选中）。
- 整片表演写成纯函数 `showAt(t)`；文案与时间写成数据，换语言只换一个文件。
- 红线：照 `HARD_RULES.md`（拷入 `promo/`，MIT）写进 `promo/CLAUDE.md`。
- 「发送给 AI」一拍：按 `docs/store-assets/README.md`「不要用模拟站点发送结果」的要求，**不仿造 ChatGPT / Claude 页面**；只演示选中文字 → 轮盘「Send to ChatGPT」瓣 → 中性的「Sent」字卡。以后要真实画面，需要你在已登录的 Chrome 里录一段。
- 旧的 canvas 方案 `scripts/promo/` 等新片验收后删掉（连同 package.json 两条脚本）。

## 节拍表（定稿，对齐配乐；源头是 `promo/src/timeline.ts`）

| # | 秒 | 主动作 | 字幕（en） |
|---|---|---|---|
| 1 | 0–1.74 | 镜头贴着 14 个标签的标签栏，光标找来找去，点开落地页 | Too many tabs? |
| 2 | 1.74–4.35 | 乐句点：标志描边 + Hiraishin，标语三段踩拍 | Hold Option / Alt. Flick. Done. |
| 3 | 4.35–8.70 | 按 Alt，向右下甩「切回上一 Tab」，停 1 秒出提示，标签栏预览，松开 | Hold Option / Alt, flick, release |
| 4 | 8.70–11.31 | 向上甩「访问历史后退」→ 回到落地页 | Flick up to go back |
| 5 | 11.31–15.66 | 向左甩，出滚动提示，滚三格 −2 −3 −4，标签栏跟着预览，松开一次跳到 | Scroll to jump further |
| 6 | 15.66–19.14 | 左下甩「关闭右侧」（琥珀色、Close 8），真确认卡，点 Close 8，8 个标签收起 | Tidy up in one flick |
| 7 | 19.14–20.88 | 每拍换一种：4 / 6 / 8 / 12 等分 | Your directions, your actions |
| 8 | 20.88–24.36 | 选中一段 → 左上甩「Send to ChatGPT」，乐句点松开 → 标签栏出现 ChatGPT + 提示 | Send a selection to AI |
| 9 | 24.36–27.42 | 三条要点踩拍落位 | Runs locally · No ads · Customize every sector |
| 10 | 27.42–30 | 最后一击：标志 + Hiraishin + 商店 / 网址 | A wheel for your browser |

## 步骤

- [x] 1. 声音先行：配乐 Full of Energy（Freesound 520192，CC0，约 138 BPM，乐句 6.96 秒），从 3.94 秒起用，乐句点落在 1.74 / 8.70 / 15.66 / 22.62，最后一击 27.42；音效 9 个，均 CC0，出处 `promo/CREDITS.md`
- [x] 2. 搭 `promo/`：Remotion 4.0.484 + React 19（钉到本工程），直接引入真 `Wheel.tsx` / `Confirmation.tsx` 和产品 CSS，`HARD_RULES.md`、`CLAUDE.md`
- [x] 3–4. `src/show.ts` 的 `showAt(t)` 写完全片；节拍按配乐重排（见 `src/timeline.ts`）；「复制为 Markdown」一拍换成「4 / 6 / 8 / 12 等分」——默认轮盘里没有复制链接，换成演示可自定义
- [x] 5. 音效对齐事件帧（实测落点与设定相差不到 50ms），按分轨实测调平衡；成片响度 −16 LUFS、峰值 −1.4 dBFS（`scripts/master.sh`）
- [x] 6. 自查三轮：半尺寸渲整片 + 拼图 + 抽帧；tsc、红线扫描、`scripts/check-show.mjs` 数值校验（反向测试确认能抓住回归）
- [x] 7. 你看英文版 → 改（Option / Alt、要点去掉试用和价格、出字配音效）→ 英文定稿；中文、日文版已出（`src/copy.ts` 的 zh / ja；字体按语言切换，日文用 Hiragino；选区段落按语言调长度，选到光标处为止）
- [x] 7b. 中文落地页多余的英文斜体行（本地化时漏删，含 14-day free trial）已删，重截 `shots/site-zh.png`、重渲中文版
- [x] 7c. 官网放片：`site/media/promo-{en,zh,ja}.{mp4,jpg}`（自托管，不嵌 YouTube，免得第三方脚本与隐私说法冲突）；三语首页按钮下方 `<video controls preload=none>`，不自动播放；JSON-LD 加 VideoObject。桌面与手机宽度截图已查
- [ ] 7d. 你看网站改动 → `npm run site:deploy`
- [x] 8a. 删旧 `scripts/promo/` 和 package.json 的 promo:record / promo:render
- [x] 8b. 英文版已上传 YouTube：https://youtu.be/L3TZ_iPZe7s（只传英文；中日版只放官网）；STORE_LISTING 已记录
- [ ] 8c. 你在商店后台「商品详情」填这条 YouTube 链接（各语言都填它）

## Review
- 成片：`promo/out/hiraishin-promo-en.mp4`（1920×1080，30 秒，6.8 MB，不入库）。重出：`cd promo && scripts/master.sh en`（约 40 秒）。
- 自查修掉的问题：① 1600 宽视口下轮盘文字太小 → 视口改 1200（接近笔记本）+ 推镜；② 光标在按住期间慢慢漂回圆心，轮盘退回「松开取消」——关键帧之间缺「保持」帧，加了并写成数值校验；③ 真 `Confirmation` 用 `getBoundingClientRect` 定位，镜头缩放后偏了 75px → 片中用样式表钉位置；④ 发送那一拍轮盘出了视口 → 按产品同样的 208px 边距规则夹住圆心；⑤ 点击、滚轮音比配乐低 5–11 dB 听不见 → 分轨实测后调到与配乐齐平或略高。
- 没仿造 ChatGPT 页面：发送后只在标签栏出现「ChatGPT」标签 + 中性的「Sent to ChatGPT」提示（相当于开了「发送后返回来源页」）。
- 我听不到声音：配乐和音效是按下载量、评分和实测数据挑的，听感要你判断。

# 画圈召出轮盘（2026-11-15，已完成，用户真机确认）

交互：不按键、不按鼠标键，指针 800ms 内同方向画满 1.5 圈 → 轮盘在画完处出现并停住 → 滑向一瓣 → 左键点击执行。点圆心 / 轮盘外（吞掉点击）、右键、Esc、任意键、失焦、5 秒无活动收起。默认开启（用户真机试过后决定，起初为默认关闭）。决策见规格 R53。

- [x] `src/circle.js`：画圈判定纯函数（算法取自探测页，圈数 / 时限 / 形状阈值都在这里）
- [x] `ui/overlay/main.tsx`：`mousemove` 喂判定 → `summon()` 以 `latched` 走同一个 `show()`；点击外圈 40px 外取消；任意键收起；`keyup` 不执行；单定时器 5 秒空闲收起；`hide` / `prepareClose` 清理
- [x] 设置：`overlay.circle`（默认 true、只认布尔）、类型、设置页开关与流程说明；中日英文案、`overlay.hint.click`
- [x] 测试：单元 144/144（新增画圈 8 条、设置 1 条）；`npm run check` 通过；浏览器回归新增 7 项（召出、提示为点击、点击执行、点外取消且网页收不到点击、按键收起、5 秒收起、关掉无反应）
- [x] 文档：规格 R53 / F17 / v0.21、ARCHITECTURE、README、STATUS
- [x] 用户真机：手感、误触率没问题，决定默认开启（2026-11-15）
- [x] 确认后提交

## Review
- 单元测试第一次 S 形用例失败：是测试路径写错（镜像后两段都顺时针，等于真画了一圈），改成首尾相接的交替半圈后通过；判定逻辑没改。
- 浏览器回归：新增 7 项在 4 次运行中每次都过。但整套跑不完：无头 Chrome 在「滚轮多步」那一步 `Input.dispatchMouseEvent` 超时，**把改动 stash 掉跑 main 同样卡在这里**（29 项后中止），所以是环境问题，与本改动无关。跳过 / 容忍那一步后，后面的 iframe 用例跟着失败（卡住的渲染进程连带影响），第一次运行（没卡住时）6 个 iframe 用例全过；之后还会在「frame removal setup」中止，R52 时就记录过它偶发。有头模式更糟（窗口不在前台，轮盘收不到输入）。Chrome for Testing 148 起不来。
- 用户试过后改为默认开启：设置默认值、单元测试、README / 规格 / STATUS 同步；单元 144/144、check 通过，**浏览器完整回归 83/83 通过**（之前卡住的那步这次没卡，画圈开启下其余用例无误触发）。
- 回归没跑到的设置页部分，用单独脚本在真实 Chrome 里验证：开关默认关、点开后 `settings` 与 `pageConfig` 都为 true、再点回 false，页面无异常。顺带发现：从 `~/Documents` 直接加载扩展时 Chrome for Testing 读不到文件（smoke 先复制到临时目录正是为此）。
- 没做：设置页这一行的截图复核（无头截图要求窗口在前台，调用挂起）；iframe 内画圈（README 已写明限制）。

# 轮盘多步与目标预览（2026-11-10，已完成，用户真机确认）

交互（最终）：甩到切换类的瓣即在标签栏选中目标（不切换）；不松手滚动滚轮移动目标，左 / 上为 −、右 / 下为 +；圆心滚动后只显示大数字；可越过 0；松开一次跳到位。决策见规格 R52。

为什么攒步而不是每步立即执行：切走 tab 后轮盘所在页面就不可见了；且单步切换每步都记入访问历史、会唤醒中间休眠的 tab。

- [x] `src/scroll-steps.js`：方向换算与计步纯函数（调手感只改这里）
- [x] `src/history.js`：`walkHistory` / `historyReach`，与逐次按后退等价，到头停住
- [x] `src/tab-ops.js`：`relativeTarget`（任意偏移，修正 |偏移| > 标签数时的取模）、`previousTarget`
- [x] `src/controller.js`：`overlay-preview` / `overlay-preview-clear`、`overlay-action` 的 `offset`、`overlay-state` 的历史可达步数；预览串行 + 15 秒兜底清除
- [x] `ui/overlay`：选中即预览、wheel 监听只在轮盘显示时生效、消息按序发送、圆心大数字
- [x] 测试：单元 130/130（新增计步、多步历史、预览 / 提交 / 清除、切回上一 Tab 预览）；浏览器回归 71/71（新增选中即预览、滚一格、松开、取消 4 项）
- [x] 文档：规格 R52 与 F01、ARCHITECTURE 消息协议与模块、README、STATUS

## Review
- 计划中的「先录 trace 数据定阈值」没做：两轮真机试用后用户确认手感，阈值保留 BURST_GAP 180ms / STEP_DISTANCE 60px。
- 计划中的「圆心显示目的地标题」按用户反馈改为只显示数字，因此不再向页面传任何标签标题。
- 关键假设已在真实 Chrome 验证：`tabs.highlight` 以当前标签为首只选中不激活。
- 一次浏览器回归出现 iframe 移除用例偶发失败，与本改动无关，重跑通过。
- 评审修复（2026-11-10）：① 取消预览会丢掉用户原有多选 → 第一次预览前保存、结束时恢复（浏览器回归新增「预选两个、预览第三个、取消后原两个仍选中」）；③ 超过 201 个标签时显示步数与实际落点不一致 → 去掉后台 ±200 上限，左右范围统一为 ±（标签数 − 1）由 `relativeTarget` 限制。单元 133/133、浏览器回归 72/72。② 的内容评审消息里缺失，待用户补充。
- 评审修复（2026-11-11）：① 触发键为 Control 时滚动全被当成捏合过滤 → 只有触发键不是 Control 时才凭 `ctrlKey` 判捏合（浏览器回归新增 Control 触发滚动一格）；② 切标签后新手势沿用旧来源的选区快照、过期清理会抹掉新选区 → 标签激活即作废快照、来源不同重新保存、来源不符时清理不动选区（单元新增两条，撤掉修复后均失败）。单元 135/135、浏览器回归 76/76。「松键后跳错目标」一条用户确认是误写，不存在。
- 可发现性（2026-11-10）：用户从 4 个动画候选里选 B。滚动提示放在那四瓣的圆心提示下方，样式是滚轮会转的鼠标图标加 ±1，跟着 1 秒停留一起出现。每次都显示，不存储（用户 2026-11-11 否决了「学会后隐藏 / 最多 10 次」）。开了「减少动态效果」时显示静止图标。提示延迟从 2 秒改为 1 秒，网页轮盘与工具栏共用 `HINT_DELAY`。单元 133/133，浏览器回归 75/75（新增：停留后出现、滚动后换成数字、下次手势照常出现）。

# Hiraishin 首发实现（依据 docs/PRODUCT_TECH_SPEC.md v0.3）

## 步骤 0：适配可行性验证
- [x] 无法在本环境登录 ChatGPT / Claude；适配器按已知 DOM 编写并标注“待真实页面核对”（README 注明）；通用适配器已用本地 fixture 页面在真实 Chrome 中验证填入 / 提交 / 草稿 / 返回

## 步骤 A：统一动作与入口
- [x] src/keys.js 组合键解析、规范化、原生可用性判断
- [x] src/actions.js 动作注册表（含自定义目标的动态动作）
- [x] src/settings.js 设置默认值、v1→v2 迁移
- [x] src/shortcuts.js 网页快捷键：有效 keymap、内容脚本注册、即时注入、原生回读
- [x] src/page-shortcuts.js 通用 keymap 监听
- [x] manifest.json：23 个命令、权限、options_ui、Chrome 121
- [x] options.html/js/css 设置中心：常用动作、快捷键录入、目标管理、行为开关
- [x] popup：常用动作、动作搜索、历史、MRU、待处理选区、状态
- [x] 右键菜单

## 步骤 B：Tab 能力整合
- [x] src/tab-ops.js：上一 Tab、MRU、左右首尾移动、指定位置、移到新窗口（含分组 / 固定）、复制、复制链接
- [x] offscreen 剪贴板

## 步骤 C：目标直达
- [x] src/targets.js：内置目标、匹配、当前窗口最左侧、查找或新建、去重

## 步骤 D：选区传送
- [x] src/selection.js 读取真实选区（activeTab + scripting，selectionText 回退）
- [x] src/page-adapter.js ChatGPT / Claude / 通用适配
- [x] src/transfer.js 任务编排、草稿、超时、回执、返回、失败保留 + alarms
- [x] src/notify.js 通知
- [x] src/page-selection-button.js 浮动按钮

## 步骤 E：验收
- [x] 测试：keys、actions/manifest 一致性、settings 迁移、tab-ops、targets、shortcuts、transfer
- [x] scripts/check.mjs 扩展 + JSDoc checkJs
- [x] README 更新
- [x] npm test / npm run check / npm run package 通过

## Review
- 单元测试 77 项通过（`npm test`），`npm run check` 含 JSDoc checkJs 通过，`npm run package` 产出 dist/hiraishin-0.2.0.zip。
- 真实 Chrome for Testing 冒烟（scratchpad/smoke/run.mjs，headless=new + CDP）：历史、上一 Tab、复制、移动、新窗口分组、关闭右侧、自定义目标填入 / 发送 / 草稿 / 返回 / 重试、网页快捷键注册与按键、面板与设置页渲染均通过；后台 / 面板 / 设置页无异常。
- 子代理代码审查提出 10 项，已修复：任务异常收尾、适配器重注入、面板发起的传送失败通知、设置变更串行化、发送按钮启用等待、macOS v1 迁移、done 任务清理、默认目标校验、复制互斥、iframe 站点判定、选区被拦截的独立状态。
- 未完成：步骤 0 对真实 ChatGPT / Claude 页面的核对需要登录环境，README 已注明；`clipboardWrite` 权限因离屏复制被拒而补充。


# 第二轮：用户第一批反馈（2026-09-16）

- [x] 记录反馈到 tasks/lessons.md 与记忆
- [x] 方案 v0.4：R24 React + TS 构建、R25 架构文档、第 14 节传播与被发现、第 15 节商业化、R26/R27
- [x] 构建链：esbuild（scripts/build.mjs）、tsconfig.ui.json、npm run build / dev；dist/hiraishin 为加载目录
- [x] 面板与设置页迁移为 React 19 + TypeScript（ui/popup、ui/options、ui/shared 类型化消息客户端）
- [x] 权益分层 src/entitlements.js + settings.plan + save-settings 闸门 + 设置页提示
- [x] docs/ARCHITECTURE.md
- [x] site/：index.html（JSON-LD SoftwareApplication / FAQPage / HowTo）、llms.txt、robots.txt、sitemap.xml、actions.json（构建生成）
- [x] docs/STORE_LISTING.md
- [x] README：首屏定位句与关键词、FAQ、构建流程
- [x] check / package / smoke 适配构建；smoke 选择器适配 React

## Review（第二轮）
- npm test 79 通过；npm run check（构建 + 两套 tsc）通过；npm run smoke 29 项通过；npm run package 产出 0.2.0 zip。
- 未做：GitHub Pages 发布与 Web Store 上架是账号侧操作；Pro 支付未接入（按方案首发不启用）。


# 第三轮：用户第二批反馈（界面，2026-09-18）

- [x] 面板：搜索收进“动作”标题右侧放大镜，点击展开；搜索时切列表布局
- [x] 面板：动作改为三列九宫格方块，带图标与按压塌陷效果（ui/popup/icons.tsx）
- [x] 面板：删除“收好工作区”独立区块，关闭右侧作为普通动作留在方块区
- [x] 面板：历史与最近使用副标题写明区别（轨迹带游标 vs 去重按最近激活）
- [x] 设置页：导航改为左侧粘性侧栏，IntersectionObserver 跟踪当前区块
- [x] 设置页：每行只留一个可点键位按钮，悬停出现清除叉号（去掉修改/录入/清除三个文字按钮）
- [x] R28：发送为主入口，右键菜单只列“发送到 X”（不能发送的目标才列填入）
- [x] 冲突识别：原生默认键未生效提示、保留组合预警（src/keys.js reservedReason）、试按区
- [x] 文档：方案 v0.5（6.6 节三层冲突识别 + 验收项）、架构说明界面层与扩展点、README FAQ（历史 vs MRU、冲突识别、offscreen 用途）

## Review（第三轮）
- npm test 80 通过；npm run check 通过；npm run smoke 32 项通过（新增方块布局、收起式搜索、侧边导航、单键位目标、试按区保留组合四项断言）。
- 询问已答：offscreen 用于后台复制剪贴板；冲突识别三层能力与边界见方案 6.6。


# 第四轮：用户第三批反馈（面板视觉，2026-09-18）

- [x] 动作面板改为整块容器：一圈圆角描边，内部格子贴合，分隔线由容器背景透过 1px grid gap 形成
- [x] 按下效果改为格子内陷（背景加深 + 内阴影），不再位移，贴合布局下不适合位移
- [x] 删除标签历史区重复的前进 / 后退按钮，只保留轨迹列表
- [x] 删除最近使用区块，并清理后端死代码：PanelState.mru、activate-tab 消息、tabOps.mruList、api.activateTab、相关 CSS
- [x] 方案 v0.6（R29、F02 收窄、F15 收纳 MRU、新增三条验收）、架构说明、README 同步

## Review（第四轮）
- npm test 80 通过；npm run check 通过；npm run smoke 33 项通过（新增断言：面板为单块描边容器、格子无自身圆角与描边、1px gap 分隔、无最近使用与重复导航区块）。


# 第五轮：用户第四批反馈（面板细节，2026-09-18）

- [x] 设置图标由圆形加放射线（易读成日光 / 深色模式）改为滑块图标
- [x] 搜索改为 iOS 式原地展开：圆形放大镜在同一行横向展开为胶囊输入框并覆盖标题，标题淡出，失焦或 Esc 收回
- [x] 每个格子保留一行按键位置：已绑定显示按键芯片，未绑定显示虚线空位
- [x] 方案 v0.7（R30 与三条验收）、架构说明同步
- [x] 冒烟新增两项断言：胶囊在同一行内展开且标题淡出、虚线空位为 dashed 且无文本

## Review（第五轮）
- npm test 80 通过；npm run check 通过；npm run smoke 34 项通过。
- [x] 视觉规则：删除设置页侧栏「圆角 + 单边 border」的选中态，改为纯背景填充；在 scripts/check.mjs 加入自动校验并做过反向验证（故意写回该样式会 check 失败）
- [x] 清理 popup.css 中随区块删除而失效的 .cleanup-section、.settings 规则
- [x] 虚线空位实测后收窄：原 26x16 比按键芯片 22.9x16 更宽，改为 20x16 并调浅描边；冒烟改为实测两者尺寸并断言空位不大于芯片
- [x] 虚线空位再次收小：等高的空心描边仍显重，改为占位 16px 但只画 20x10 的矩形；共享规则的 min-height 会覆盖 height，已把空位拆出单独定义
- [x] 虚线空位定为 20x14（与芯片 22.9x16 同长宽比，小一号），并新增 npm run shot 按 3 倍截图复核视觉细节
- [x] 按下反馈重做：去掉 inset 模糊阴影，改为底色加深 + 1px 上边缘实线 + 内容下移 1px
- [x] 测试手段升级：用 CDP CSS.forcePseudoState 强制真实 :active 来测量与截图，生产 CSS 不再需要测试专用类；screenshot 支持 SHOT_ACTIVE / SHOT_PRE
- [x] 冒烟加入 popup 就绪校验（扩展页面可能因竞态落到 neterror 页，现在会重载重试）
- [x] 修复冒烟抖动：无头页面不推进 CSS 过渡（读到的是过渡起点中间值），改为注入 transition:none 后断言目标值；点击改用 Input.dispatchMouseEvent 派发真实输入；按下态的目标格子按「第一个可用」定位而非固定下标。连跑四次全部 35 项通过。

# 第六轮：用户第五批反馈（2026-09-18）

- [x] 浏览器快捷键与网页快捷键键位盒子高度不一致（19 / 21）：两条近似 CSS 规则合并为一条并写死 20px 高
- [x] 浏览器快捷键「未绑定」点击无反应：该列改为可点击按钮，直达 Chrome 快捷键页并提示要设置哪个动作
- [x] 删除快捷键表的「状态」列：多数状态从前两列即可看出；仅保留键位看不出的问题并就地提示
- [x] R32 填入不再独立提供：内置目标只保留前往 / 发送，原生命令 23 → 20；填入仅保留在「目标无法发送」与「草稿后重试」两处
- [x] R34 常用动作按分类分组（穿梭 / 整理 / 复制 / 带走 / AI 目标），并显示已选数量
- [x] 方案 v0.8、架构说明、README、附录 A 同步；冒烟新增 fill-only 目标覆盖追加草稿路径

## Review（第六轮）
- npm test 80 通过；npm run check 通过；npm run smoke 37 项通过。

# 第七轮：用户第六批反馈（2026-09-22）

- [x] R35 常用动作在分组内改为单列（原来 auto-fill 会排成三列）
- [x] R36 选区浮动组件：两个文字按钮（还带主次配色）改为单个 24px 小胶囊，图标加文字，只有一个动作、一种底色；实测 134x24
- [x] R37 ChatGPT 排首位并作为默认目标：BUILTIN_TARGETS 顺序即默认顺序，默认值、命令清单顺序、右键菜单、浮动组件默认目标随之变化
- [x] manifest 命令顺序重新生成；方案 v0.9、架构说明、README 同步
- [x] 冒烟新增两项：默认目标可指向自定义目标、浮动组件为单个小胶囊且在封闭 Shadow DOM 中

## Review（第七轮）
- npm test 80 通过；npm run check 通过；npm run smoke 39 项通过。

# 第八轮：用户第七批反馈（2026-09-22）

- [x] R38 动作面板由三列 78px 正方形改为两列 38px 紧凑行：16 个动作从 6 行约 470px 降到 8 行约 300px，不换行、无空格子
- [x] 面板专用短标签（actions.js 的 short 字段）：面板里「当前 Tab」是废话；完整名称仍用于设置页、搜索与快捷键表
- [x] 面板动作按注册表顺序排列，自然按分类聚集，不再受勾选顺序影响
- [x] 发现并修复样式表重复规则：popup.css 里整块 tile 规则有两份，后一份静默覆盖了我的改动；连带清理 .text-button 等历次追加的重复
- [x] scripts/check.mjs 新增重复选择器校验，按 @media 作用域区分，并做过反向验证
- [x] screenshot 脚本新增 SHOT_RELOAD，便于先写设置再截图
- [x] 方案 v0.10、架构说明同步；冒烟断言改为「所有行等高、两列、空位两维都小于芯片」

## Review（第八轮）
- npm test 80 通过；npm run check 通过；npm run smoke 39 项通过。

# 第九轮：用户第八批反馈（2026-09-22）

- [x] 回退 R38：动作面板恢复三列方块、完整标签、原有顺序；短标签字段删除（保留样式表去重与 check 校验，那是无关的修复）
- [x] R39 每个 AI 目标独立标记：targetMark() 算字母（ChatGPT→CG、Claude→CL）与域名哈希色相，叠加模式徽标区分前往 / 发送；试过 Chrome _favicon 但未访问过的站点会退化成同一个地球图标，故放弃并撤回 favicon 权限
- [x] 徽标由右下移到右上外侧，避免遮住第二个字母
- [x] R40 设置页合并：「常用动作」并入「快捷键」表，改名「动作」，新增固定列与行内图标，侧栏四项减为三项；「移到指定位置」的快捷键列文案改为「仅面板」
- [x] 图标与标记样式抽到 ui/shared/action-mark.css，面板与设置页共用
- [x] 方案 v0.11、架构说明同步；单元测试 81 项、冒烟 40 项（新增目标标记唯一性与合并表断言）

## Review（第九轮）
- npm test 81 通过；npm run check 通过；npm run smoke 40 项通过。

# 第十轮：用户第九至十一批反馈（2026-09-22）

- [x] 目标标记去掉背景色与按域名配色，只留字母 + 模式徽标（R42）
- [x] 搜索按钮与设置按钮尺寸统一为 30x30、圆角 8px、字形 16px，并加冒烟断言锁定
- [x] R41 设置页只剩动作表：删除侧边导航与两个区块，AI 目标与发送行为合并进弹窗，入口在 AI 分组行右侧
- [x] 修两处同类布局 bug：`display: flex` 加在 th / td 上导致 colSpan 失效与同行底边错位，改为内部套容器
- [x] 冒烟新增断言：分组行横跨全表（>95% 宽）、同一行所有单元格底边齐平，并做反向验证（重新加上 flex 会失败）
- [x] check 拦下我新写的 `.group-row th` 重复规则，已合并

## Review（第十轮）
- npm test 81 通过；npm run check 通过；npm run smoke 42 项通过；反向测试确认新断言有效。

## 第十一轮 · 网页内动作面板（R43 / F17）

- [x] 设置项 `overlay: { enabled, holdCode, holdMs }`，校验与 v1 迁移
- [x] `ui/overlay/` 独立 bundle：长按召出、鼠标滑选、松开或左键执行、右键 / Esc 取消
- [x] 封闭 Shadow DOM、零尺寸宿主、`unavailableReason` 与面板共用
- [x] `overlay-state` / `overlay-action` 消息边界：只回面板要画的东西，需要输入的动作被拒绝
- [x] 动态注册 + 注入已打开页面（每页 3 秒上限）
- [x] 设置页开关；默认关闭
- [x] 冒烟断言 5 项：召出 / 滑选高亮 / 松开执行 / 右键取消 / 输入框聚焦时不武装
- [x] 文档同步：spec R43 + F17 + 版本记录、ARCHITECTURE、README、lessons

## Review（第十一轮）
- npm test 81 通过；npm run check 通过；npm run smoke 45 项全部通过（0 失败）。
- 冒烟测试的长时间卡死定位为无头渲染进程在收到输入事件后停止响应 DevTools 协议，与产品代码无关（把 `show()` 清空后仍然复现）。已改为默认有头运行，`HEADLESS=1` 强制无头。
- 顺带修复：测试消息不再经由 popup 页转发（后台化的扩展页会停止执行并连累同进程的其他扩展页）；每个协议调用加超时、整轮加看门狗。
- 顺带改进：浮层的 mousemove 监听改为 passive，宿主元素由铺满视口改为零尺寸锚点。

## 第十二轮 · 浮层改用修饰键 + 复用 popup 方格面板（用户反馈）

- [x] 长按键改为修饰键：`holdCode` 支持 `auto` / `Meta` / `Alt` / `Control` / `Shift` 与单键；默认 `auto`（mac → ⌘，其他 → Alt）
- [x] 武装条件修正：允许长按键自身的修饰位，忽略 `repeat`，面板打开后按下其他键即关闭，松开时 `preventDefault`（压住 Windows 上 Alt 唤出 Chrome 菜单）
- [x] 默认长按时长 400 → 500 毫秒（修饰键是组合键的前半段，误触风险更高）
- [x] 设置页增加长按键下拉；文案随平台显示解析后的键名
- [x] 抽出 `ui/shared/ActionTiles.tsx` 与 `ui/shared/action-tiles.css`，popup 与浮层共用同一个方格组件与样式
- [x] 浮层只画固定的动作（与 popup 完全一致），面板中心对准鼠标并在贴边时收进视口
- [x] `overlay-state` 只回固定的动作，按固定顺序
- [x] 冒烟：手势改用修饰键；新增「面板中心对准鼠标」「角落召出不出画」「格子数等于固定动作数」断言
- [x] `npm run check` 的样式校验覆盖 shared 与 overlay 样式表
- [x] 单元测试覆盖新的 `holdCode` 取值与 KeyZ 迁移
- [x] 文档同步：R43 修订、版本记录、ARCHITECTURE、README

## Review（第十二轮）
- npm test 83 通过；npm run check 通过；npm run smoke 47 项全部通过（0 失败），其中浮层 7 项。
- 视觉复核：`SHOT_OVERLAY=<path> npm run smoke` 抓下网页里的面板（3×2 固定动作、中心对准鼠标、指针下的格子已高亮、禁用态置灰、提示行显示 ⌘ Command）；`npm run shot` 确认 popup 抽取共用组件后像素未变。
- 平台事实：Windows 的 Meta 是 Win 键、由系统接管，Alt 单击会唤出 Chrome 菜单，因此 `holdCode` 默认 `auto`，由 `resolveHoldCode` 按平台解析；松开时 `preventDefault` 压住 Alt 菜单。
- 顺带清理：popup.css 里 `.action-grid` / `.action-button` 等上一版布局的死样式已删除；`npm run check` 的样式校验从 2 个样式表扩展到 5 个。

## 第十三轮 · 网页内动作面板改为径向轮盘（用户反馈）

方格面板换成守望先锋式的表情轮：按住 ⌘ / Alt 300ms，以鼠标为圆心弹出轮盘，往某个方位甩即选中该扇区，松开执行；指针停在圆心死区内不算选中，松手什么也不做。

- [x] 设置：`overlay.slots`（独立槽位数组，长度即等分数，可取 4 / 6 / 8 / 12，条目可为空），`holdMs` 默认 300
- [x] 圆心夹进视口，保证每个方向都有至少一个半径的可移动余量；打开后需先移动一次才可能选中（贴边召出时指针本就偏离圆心）
- [x] 轮盘渲染：SVG 环形扇区 + 每瓣图标与短名，圆心显示当前选中项的完整名称或「松开取消」
- [x] 方向判定：`atan2` 以十二点钟为 0、顺时针；死区半径内为未选中；不可用的动作置灰且松手不执行
- [x] `overlay-state` 按槽位顺序返回（含空位），`overlay-action` 只接受槽位中的动作
- [x] 设置页：轮盘配置弹窗（等分数下拉 + 每一瓣一个动作下拉），入口在「网页内动作面板」开关旁
- [x] 冒烟断言重写：弹出、甩向某个方位高亮、松开执行该动作、死区松手不执行、右键取消、输入框内不武装
- [x] 把只剩 popup 使用的 ActionTiles 与其样式移回 `ui/popup/`
- [x] 文档：R45 取代 R44 的面板形态部分，README、ARCHITECTURE、版本记录

## 第十三轮补充 · 轮盘视觉（用户给了设计稿与三条反馈）

- [x] 磨砂玻璃盘（`backdrop-filter`）+ 纯图标扇区，名称只留在圆心
- [x] 缝隙改为固定像素宽度：`seamAngle(r) = asin(缝宽/2/r)`，修掉「靠圆心窄、靠外缘宽」
- [x] 选中态由深色块改为淡色填充（用户反馈「高亮太重」）
- [x] 去掉全部描边与金色指示弧（用户反馈「描边和黄色弧都不好看」）
- [x] 冒烟的二次召唤补上重试，消除偶发失败

## 第十三轮补充二 · 圆心收小 + 触发条件改造（用户反馈）

- [x] 圆心直径 104 → 80px（内半径 56 → 44），死区随之为 44px
- [x] 长按只上膛，鼠标位移 ≥ 6px 才显形，圆心落在起甩位置
- [x] `hide()` 补一次渲染：原本只清内部状态，DOM 里留着上次的选中标记
- [x] 冒烟新增「只按住不动鼠标什么都不出现」断言；召唤改为「按住 + 甩」两段式

## 第十三轮补充三 · Apex 式大圆盘（用户给了设计稿）

- [x] 圆盘放大到 444px，内圈 104px、死区 72px（甩出方向即选中，不必甩到图标上）
- [x] `backdrop-filter` 模糊整块圆盘（含中间的洞），深色环压在模糊之上
- [x] 每瓣一个图标，衬在按分类着色的菱形徽章上；禁用只灰徽章，不改扇区明暗
- [x] 跟随真实指针角度的方向指针（深底浅芯两道描边，任何背景都可见）
- [x] 选中瓣变亮 + 徽章放大加白圈 + 外缘白弧；动作名下挂为小药丸
- [x] 缝隙露出深色环底而不是页面，避免浅色页面上出现白条
- [x] 冒烟改为直接瞄准徽章，不再依赖对圆心位置的假设
- [x] 冒烟启动时拒绝连上遗留的浏览器实例（端口被占时直接报错退出）

## 第十三轮补充四 · 转白天模式（用户四条反馈）

- [x] 去掉方向指针
- [x] 去掉图标的彩色菱形底
- [x] 扇区首尾相接，取消缝隙（`SEAM` 与 `seamAngle` 一并删除）
- [x] 深色环改为浅色：淡色环面 + 更透的中间窗口 + 发丝分隔，选中瓣整片上色

## 第十三轮补充五 · 细节收尾（用户三条反馈）

- [x] 内圈半径 104 → 88（圆心再小一点）
- [x] 动作名从圆盘下方移回圆心（指针已去掉，中间空出来了）
- [x] 内外发丝线 1.5px → 1px
- [x] 冒烟截图改用录屏取帧：`Page.captureScreenshot` 会等窗口的合成器表面，窗口不在最前时永远不返回

## 第十三轮补充六 · 模糊、细线、裸文字（用户三条反馈）

- [x] 环带与圆心的不透明度降下来，模糊真正看得见；测试页加上彩色色块，否则纯白页上无从验证
- [x] 分隔线改为 0.6px 亚像素描边（1px 在高清屏上是两个物理像素）
- [x] 去掉圆心文字的底板；改为让圆心本身成为磨砂面的一部分，深色网页上也读得清
- [x] 冒烟的 `summon` 辅助改为自带重试、每次从「已关闭且已松键」的确定状态出发

## 第十三轮补充七 · 手感与配置面（用户四条反馈）

- [x] 撤回图标的浅色光晕，恢复纯图标
- [x] 死区 72 → 46px，起甩距离更短
- [x] 去掉长按等待：按下即上膛（`holdMs` 默认 0），甩动才显形
- [x] 设置页用同一个轮盘指派各方向的动作；几何从 `Wheel.tsx` 导出，两边共用
- [x] 冒烟新增设置页轮盘断言（点第 3 瓣 → 选中态与下拉同步）

## 第十三轮补充八 · 挖空圆心 + 设置页真复用（用户反馈）

- [x] `.glass` 加径向遮罩，把模糊限制在环带上；圆心成为不做处理的洞（用户在三个方案里选了「完全不处理」）
- [x] 设置页改为渲染 `Wheel` 组件本体并复用其样式表，靠 `transform` 缩放兼作固定定位的包含块
- [x] 选中分区走手势用的同一个 `sectorAt`
- [x] 冒烟断言改为驱动真实组件（按角度点击 → 选中态、下拉、圆心名称三处同步）

## Review（第十三轮）
- npm test 84 通过；npm run check 通过；npm run smoke 48 项全部通过（0 失败），轮盘 6 项：弹出、甩向某瓣高亮、死区松手不执行、松开执行选中项、贴角仍留一个半径余量、右键取消、输入框内不武装。
- 视觉复核：`SHOT_OVERLAY=<path> npm run smoke` 抓图确认扇区、图标与短名、圆心死区实体、禁用瓣置灰、淡淡的遮罩。
- 关键实现点：选择只由 `atan2` 的方位决定，距离只判断是否越过死区；圆心夹进视口后会偏离指针，因此打开后必须先移动一次鼠标才可能选中，否则贴边召出会凭空预选一瓣。
- `ActionTiles` 与其样式只剩 popup 使用，已从 `ui/shared/` 移回 `ui/popup/`。

# 第十四轮 · 上线前产品 review（2026-09-25）

流水线：npm test 98 通过、npm run check 通过、npm run smoke 67 通过、npm run package 产出 0.2.0 zip（30 文件，285 KB，无多余文件、无测试钩子）。
注意：同一工作树里有另一个会话在同时编辑（manifest 描述、site/privacy.html、popup 启用提示、smoke 追踪），本轮只输出 review，未改代码。

## P0（提交前必须）
- [ ] 隐私政策公开链接（另一会话已起草 site/privacy.html，仍需部署到可访问的 URL 并写进商店后台）
- [ ] 在真实登录的 ChatGPT / Claude 页面验收发送：探测 / 未登录 / 生成中 / 草稿 / 填入 / 提交（README 自己承认未做）
- [ ] manifest name / description 就是商店标题与摘要：去掉「工具箱」，确定最终标题（另一会话已改描述）
- [ ] 对外文案全部改到当前产品：23→20 命令、删除 MRU / 填入 / 浮动按钮 / 指定位置，补轮盘（STORE_LISTING、site/index.html、llms.txt、README 首句、ARCHITECTURE 55/170/224 行、spec 5.3 / 6.7 / 11 节）
- [ ] 「开源」但没有 LICENSE、没有 git remote、零 commit：加 LICENSE 并首次提交，或删掉「开源」措辞
- [ ] 商店截图按真实 UI 重拍（现在的脚本还在拍历史列表和状态列）

## P1（应修）
- [ ] 发送在未授权时于用户手势内直接 permissions.request（菜单 / 命令 / 轮盘），不要绕四跳到设置页
- [ ] onInstalled 首次安装打开设置页或欢迎卡；通知点击深链到目标弹窗
- [ ] overlay 243 KB 注入 allFrames:true + document_start → allFrames:false、document_idle
- [ ] 传送等待最长 35 秒无进度反馈：加 badge / 提示，并缩短超时
- [ ] 最小 i18n：_locales zh_CN + en 的 name / description / 命令描述
- [ ] 用词统一：Tab / 标签 / 标签页；面板 / 轮盘；「前往 默认目标」多余空格；transfer.js:17 的「改用填入」
- [ ] Free / Pro 徽标与「随 Pro 方案开放」在支付未接入前隐藏（保留 entitlements 闸门）
- [ ] 文档数字：README 死区 46→40、测试 84→98、冒烟 49→67；spec 头部版本 v0.12→v0.19；R44 / R47 / R48 已过时未标注

## P2
- [ ] tabGroups / notifications 改为 optional_permissions 缩短安装警告
- [ ] 多给两个默认键（切回上一 Tab、关闭右侧）
- [ ] 删除 api.ts 里无人调用的 navigate / jump / closeRight 与 controller 对应分支
- [ ] 深色模式

# 国际化：中 / 日 / 英（2026-09-30）

决定（用户确认）：默认跟随浏览器，设置页可切换；其他语言回退英文（default_locale = en）；范围 = 扩展 + 网站（首页 / 隐私 / 感谢）+ 商店文案。

## 设计
- `src/i18n.js`：唯一入口。`resolveLocale(pref, uiLanguage)`（zh* → zh，ja* → ja，其余 → en）、模块级 `setLocale()` / `t(key, params)`，`{name}` 插值，缺失时回退 en 再回退 key。后台、src 模块、React 页面、网页轮盘共用同一个模块。
- 词典按区域分文件：`src/locales/{zh,ja,en}/{common,background,options,popup}.js`，便于并行抽取且不互相冲突；`src/locales/index.js` 合并。
- 设置新增 `locale: 'auto' | 'zh' | 'ja' | 'en'`，默认 auto。后台每次读设置即 `setLocale`；网页轮盘从 pageConfig 读取已解析的 locale；UI 在拿到设置后 `setLocale` 再渲染。
- manifest 的 name / description / action 标题 / 20 条命令说明改为 `__MSG_*__`，构建时由词典生成 `dist/hiraishin/_locales/{en,zh_CN,ja}/messages.json`。
- 动作名改为按 id 取词典（`action.<id>`），自定义目标用模板插值；关键词保留中英并补日文。
- check：三种语言键集合一致、插值参数一致、manifest 引用的每个 `__MSG_*__` 都存在；测试替身的 UI 语言设为 zh-CN，现有中文断言不变。

## 步骤
- [x] 基础设施：i18n.js、locales 结构、settings.locale、测试替身、构建生成 _locales、manifest 改 __MSG__、check 校验
- [x] 抽取后台文案（controller / transfer / tab-ops / license / usage / keys / notify / actions / targets）
- [x] 抽取设置页文案（App / LicenseSection / UsageStats / Wheel*）+ 语言切换下拉
- [x] 抽取 popup / 网页轮盘 / shared 文案
- [x] 日文、英文翻译
- [x] 网站三语：根目录英文，/zh/、/ja/，hreflang 与语言切换；隐私与感谢页同样三语；扩展内隐私链接按语言
- [x] 商店文案补日文、英文
- [x] 验证：npm test、check、smoke；三种语言各截图 popup、设置页、网页轮盘
- [x] 文档：ARCHITECTURE i18n 一节、README

## Review（国际化）
- npm test 115 通过；npm run check 通过（含三语键与占位符一致性、_locales 生成校验）；npm run smoke 57 项全部通过，新增语言切换断言。
- 截图复核：设置页日文 / 英文、popup 英文、日文落地页，无溢出与错位。
- 冒烟有两次失败来自窗口焦点被抢（轨迹里有连串 blur / focus），与改动无关；另一次是新断言复用了后台 popup 页面，已改为新开前台标签页。
- 待用户决定：网站 / llms.txt / 商店文案仍写「免费、没有服务器」，而隐私页已描述试用、付费授权与授权服务器，三语需统一口径；商店截图与宣传图目前只有中文。

# 多级按钮 · 副轮盘（2026-10-19，/deepen 后用户确认）

参考：figma轮盘.png。一句话：在一次按住加甩动的手势里抵达更多动作，不破坏「只看方向」的肌肉记忆和防误触。

> **状态：暂缓（2026-10-29 用户决定）。** 8 个格子已经够用，暂不需要更多按钮；等有用户提出需要时再回头做。下面的计划与调研结果保留，回头时从「轨迹调研结果」开始读。

## 轨迹调研结果（2026-10-29）

数据：作者本人 2026-10-20 至 10-29 的录制版构建，76 次手势，59 次执行动作、9 次取消，全部是 8 等分轮盘。导出方法：设置页 Console 读 `hiraishin-trace:*` 与 `usageStats`，下载为 JSON；`node scripts/trace-stats.mjs` 读其中的 `traces` 数组。

- **过冲**：执行动作的甩动，离圆心最远距离 p50 114px、p90 239px、p99 337px；24% 超过外圈 184px，10% 超过 232px。松键前 80ms 内选中项变化 0 次，说明没有「路过邻瓣」的问题。
- **阈值**：把 59 次一级甩动按副轮盘规则重放（越线进入并锁定母瓣、退回到离开半径以内回第一层、松键时按角度选子项，正中 ±15° 为母动作），统计本该执行母动作却落到侧边子项的次数：
  - 进入 208 / 离开 168：1/59
  - 进入 232 / 离开 192：0/59（甩过头落在正中、等于母动作的 6 次）
  - 进入 260 / 离开 220：0/59
  - 正中放宽到 ±22.5° 结果相同。**结论：用 232 / 192。**
- **贴边召出**：18 次打开时圆心被推离起甩点，其中 15 次一打开就预选了与甩动方向不同的一瓣；但执行了动作的 16 次里，若改为按起甩点算方向，有 8 次会变成另一瓣（3 次落进死区），而贴边召出的取消次数为 0。用户是看着画出来的轮盘瞄准的（手势中位时长约 0.5 秒），开头的错误预选会被自然纠正。**结论：取消下面步骤里的「修贴边召出的判定」。** 改为一条更小的防护：打开时指针已在离开半径（192px）以外，须先退回才允许进入第二层（本次数据打开时最远 204px，贴角时可能直接越线）。
- **使用分布**：网页轮盘 65 次，切到右侧 Tab 33、切到左侧 Tab 24，其余 6 瓣合计 8 次，发送到 AI 与关闭右侧为 0。副轮盘更适合放「同方向的加强版」而不是塞更多动作，建议默认分组：→ 右 正中切到右侧 Tab，两侧为右移、移到最右；← 左 正中切到左侧 Tab，两侧为左移、移到最左；↑ / ↓ 默认不挂。
- **局限**：只有一位用户、59 次；其中 50 次是左右方向，斜向几乎没有数据，因此首版只开放上下左右四个母瓣的结论不变。回头做时先用更多人、更多天的数据复核阈值。

## 决定（用户确认）
- 停在母瓣上松键：执行母动作。副弧正中那格就是母动作，和母瓣同方向，甩过头也安全；旧配置的一级行为逐字不变。
- 子级判定：同一圆心看角度（Figma 式）。规则「距离决定第几层，方向决定选哪个」，写进新的决策记录（R50 已用于嵌入框架），并说明与 R45 的关系。
- 容量：只有 8 等分时允许挂子级，只挂一层；首版只开放上下左右四个正向母瓣，每个最多 3 个子项（含正中的母动作）；close-right 不允许放进第二层。
- 进出第二层靠越线触发，带滞回（初值：越过 OUTER+24 进入，退回 OUTER−16 以内回到第一层），最终阈值由真实轨迹分布决定。

## 步骤
- [ ] 轨迹采集：临时在 overlay 记录 `(t, x, y, keyup)`，导出到本地；统计一级甩动越过 184px 的比例与最大过冲距离，据此定进出阈值；挑若干条做成回放夹具
  - [x] 录制器 `ui/overlay/trace.ts`：只在 `HIRAISHIN_TRACE=1` 构建时编入；check 断言正式包不含它（已反向验证能拦住）；关掉变量名压缩后，正式包与改动前逐字节一致
  - [x] 分析脚本 `scripts/trace-stats.mjs`：输出最远距离分位数、越过 184/208/232px 的比例、松键前 80ms 内选中项变化的次数、贴边召出时预选错瓣的次数、各方向统计
  - [x] 冒烟：录制版构建下断言手势确实被记录（14 次）
  - [ ] 用户本人正常使用一段时间，导出数据并定阈值
- [ ] 读 usage 计数（overlay 来源），决定哪些动作下沉、默认挂在哪些母瓣下
- [~] ~~修贴边召出的判定：方向和距离按起甩点 `origin` 计算~~ 已取消，见「轨迹调研结果」；改为「打开时已在离开半径外须先退回」的防护
- [ ] 抽出纯函数手势 reducer（含 level、母瓣锁定、滞回、`subAt`），`sectorAt` 不改；用轨迹夹具和边界用例做单测
- [ ] 数据模型：`overlay.children` 作为旁路字段（与 slots 等长，每项最多 3 个），`slots` 保持字符串数组；归一化、迁移、测试
- [ ] 后台：controller 的白名单要包含子动作（目前 controller.js:454 只认 slots）
- [ ] 网页轮盘：副弧渲染，复用同一套磨砂样式，玻璃层单独做；元素带 `data-path`
- [ ] popup 点击式轮盘与设置页：定义点击母瓣时的行为（执行母动作，另有入口展开子项），设置页可以给母瓣指派子项
- [ ] 冒烟改用 `data-path` 定位；新增二级手势断言；反向测试：把判定改回只看方位，确认测试变红
- [ ] 文档：spec R50、README、ARCHITECTURE；顺带把死区数字统一为 40

## 完成判定
- 旧配置下所有一级手势结果不变（冒烟）
- 轨迹回放：一级过冲误入第二层 0 次；四个角落召出时不会凭空进入第二层
- 三处界面共用同一个 reducer 和同一套 `data-path`
- npm test / check / smoke 全部通过，并截图确认视觉

# 网页轮盘支持大面积 iframe 页面（2026-10-20，/deepen 后用户确认）

问题：轮盘脚本只在顶层 frame（`src/shortcuts.js` 的 `ALL_FRAMES`）。指针在 iframe 上或焦点在 iframe 里时，按键和鼠标事件只发到 iframe，顶层看不到，轮盘召不出来（例：claude.ai artifact）。
一句话：把子 frame 里的「按住加甩动」手势，安全、低延迟地交给顶层去画轮盘和执行。
排在副轮盘之前做，两者改的是同一块手势代码。

## 决定（用户确认）
- 中继并入 `src/page-shortcuts.js`（它已在所有 frame 运行，带 ping 应答和重载后自清理）；注册条件改为「有网页快捷键或轮盘开启」；顶层 frame 里中继什么都不做；不按修饰键时 `mousemove` 立即返回，不发消息。
- 中继消息只带「开始甩动 / 松键 / 取消 / 失焦」，不带动作 id；经 `runtime.connect` 端口发给后台，后台按「手势会话 + sender.frameId + documentId + 标签页在前台」校验后，用 `tabs.sendMessage(tabId, msg, { frameId: 0 })` 转给顶层。
- 原点：屏幕坐标差值换算。中继记下起甩点的 screenX/Y；顶层收到「开始甩动」后铺全屏遮罩，以遮罩上第一个真实事件的 clientX − (screenX − 起甩点 screenX) 反推原点，之后的移动由顶层处理。只按住键时不铺遮罩。
- Windows：松开 Alt 时，中继在 iframe 里同步 `preventDefault`，不等消息往返。
- 三道防卡死：转发 iframe 的 blur；顶层鼠标事件上 `altKey`/`metaKey` 变为 false 即收尾（非修饰键触发另加超时）；端口断开立即取消。
- 发送选区读手势所在的 frame（frameId 由后台从 sender 取，不信消息自报）。
- `matchOriginAsFallback`：等用户在 artifact 页面查完 iframe 类型再定（srcdoc / sandbox / about:blank 需要它，普通 https 跨域 iframe 不需要）。

## 步骤
- [x] `matchOriginAsFallback`：用户选择先不开，做完后在 artifact 页面实测再定
- [x] 中继：并入 page-shortcuts.js，识别按住 + 越过 FLICK_START、松键、其他键 / Esc、blur；按 buttons≠0（拖动中）放弃；焦点在顶层时从鼠标事件的修饰键标志上膛
- [x] 后台：手势会话与 sender 校验、端口断开处理、转发到 frameId 0；overlay-* 消息只接受顶层 frame（扩展自己的页面除外）（未用 documentId，顶层中途跳转时消息落空，靠端口断开和修饰键检查收尾）
- [x] 顶层：接收中继事件、铺遮罩、屏幕坐标换算原点、altKey 收尾；复用现有 pick / run；关闭确认出现时撤掉遮罩
- [x] 发送选区：runAction 的 frameId 用手势所在 frame
- [x] shortcuts.js：注册条件与 ALL_FRAMES 注释同步
- [x] 冒烟：同源与跨站（frames.test 对 127.0.0.1）iframe 测试页；召出、松键执行、不按键 0 次连接、iframe 中途移除自动收尾、原点误差 ≤ 10px（实测 0px）；遮罩底色做过反向验证（Esc 取消未单独断言）
- [x] 在登录的 claude.ai artifact 页面实测：用户 2026-10-21 确认可用，当时没开 `matchOriginAsFallback`
- [x] 2026-10-29 用户发现嵌套 iframe 里召不出：内层是 srcdoc 等无网址 frame 时中继进不去。快捷键 / 中继脚本改为 `matchOriginAsFallback: true`（轮盘本身仍只在顶层），旧注册原地补上；冒烟新增两层跨站嵌套（两种焦点）与内层 srcdoc 三项
- [x] Windows 实机确认松 Alt 不弹菜单（用户 2026-11-04 实测通过）
- [x] 文档：site/privacy.html（三语）「键盘与鼠标事件」一行、STORE_LISTING（三语）、ARCHITECTURE、spec R50

## 未采纳（不实现）
- 单独先修 `main.tsx` mousemove / mousedown 缺少的 isTrusted 检查（安全子代理发现，已核实）
- 中继延迟与 service worker 冷启动测量

# 1.0.0 上线准备（2026-11-04）

用户已实测：真实 ChatGPT / Claude 发送流程、Windows 松 Alt。清理项与暂缓项不做。

## 步骤
- [x] 版本号 0.3.0 → 1.0.0：manifest、package.json / lock、site/actions.json、三语隐私页（适用版本与更新日期）
- [x] 商店截图：`npm run store:shots`（scripts/store-shots.mjs）用要发布的 manifest 召出网页轮盘，中日英各拍设置页与轮盘 1280×800。设置页 zh / ja 已拍；轮盘未拍成：与另一进程的冒烟同时跑时，无头 Chrome 连空白页都截不了图。等那边回归结束后单独运行，并逐张目检（选中瓣要是可用状态）
- [x] 装好即可用：冒烟与 shot 去掉 host_permissions 覆盖，直接跑要发布的 manifest；check 断言 manifest 声明了 http / https 站点访问（冒烟本身待与回归一起跑）
- [x] STORE_LISTING：标题版本、截图清单、支持网址建议；store-assets/README 同步
- [x] npm test 121 / check / smoke 67 全绿（`npm run package` 需在文案定稿后重打）
- [x] STATUS.md 更新

## 三语文案终审（2026-11-04，三个子代理分语言对照代码审查）
- [x] 站点访问权限提示改为「被收窄后恢复」口吻，统一叫网站访问权限 / サイトへのアクセス / site access
- [x] 「面板」→ 工具栏轮盘；不存在的「仅填入」标签；日文 振る / ウィンドウ / セレクター / 切り替え履歴；英文 pending selections / Retry fill
- [x] Ctrl+- 不是默认绑定；快捷键关闭右侧立即执行、轮盘先确认；隐私页「唯一开发者服务器」与反馈服务矛盾；Limited Use 链接文字；删测试安装包句
- [x] 商店：ja / en 短描述、商标声明、审核用英文权限理由与远程代码声明、截图清单
- [ ] 三语首页安装区仍是「发布候选 / 加载已解压」：需商店链接后改（另见 STATUS）
- [x] 隐私页三语“授权”一行补上授权服务的存储范围、Cloudflare 日志（抽样 IP、最多 7 天）、付款记录保留与删除方式（用户提供文案）；STORE_LISTING 隐私表单说明同步
- 未改（用户决定不管）：中文 标签 / 标签页 / Tab 混用；飛雷神 名称的 IP 风险

## 需要用户做（我没有权限）
- 商店后台：上传包、填文案 / 截图 / 隐私网址 / 数据使用声明、提交审核
- 部署网站（`npm run site:deploy`），让隐私页显示 1.0.0

# 最终上架检查（2026-11-04）

- [x] 正式配置 / 环境变量核对；正式服务健康检查、公钥一致；调试录制环境变量反向验证会阻止打包
- [x] 三语命令数、试用起点、授权同步 / 验证披露与权限理由，Limited Use 声明，README / llms / 商店文案对齐
- [x] 补齐发布包第三方许可；固化版本、隐私适用版本、商店字段长度、许可完整性检查
- [x] npm test 121 / 121、package 内 check 通过；1.0.0 ZIP 完整性与禁止内容检查通过
- [ ] 浏览器完整回归：已确认并修正 CDP 输入固定 5 秒延迟，增强 iframe relay 前置和 dialog 卸载断言；Chrome 149 无头渲染帧停滞，有头 fixture 加载中断，Chrome 145 未启动 DevTools，需可靠环境补跑
- [x] 更新 STATUS 与 docs/RELEASE_REVIEW；旧 0.2.0 审查明确为历史
- [ ] 真实支付 / 领取 / 激活 / 退款撤销，部署新版网站，商店后台填写 / 上传 / 提审
- [ ] 已知适配边界：ChatGPT 中日文界面正在生成时再次发送选区的保护，英文对照；未猜测新选择器，已收窄官网承诺

- [ ] 公开销售条款 / 退款政策 / 实际卖方说明：已询问实际信息或现有公开网址；不得猜退款承诺，需同时核对 Stripe 后台配置

# 销售与退款条款草案（2026-11-04）

- [x] 从 Menkyo 最新进度核对 44san 品牌和现有价格记录，区分源码记录与正式后台核验
- [x] 核对 Chrome 商店、Stripe Managed Payments、Link 与消费者厅一手来源；MoR 不替代实际销售方，不把 60 天当无理由退款
- [x] 完成 docs/SALES_TERMS_DRAFT.md 三语草案，提出独立于免费试用的付款后 14 天全额退款方案，明确未生效且不进入发布包
- [ ] 收款主体个人 / 公司及登记国家 / 地区，实际法定销售方与经营者披露方式
- [ ] 接受或调整 14 天自愿退款方案，填写生效日期，再核对正式付款页 / Stripe 配置并发布链接
