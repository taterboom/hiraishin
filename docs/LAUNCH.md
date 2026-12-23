# 飛雷神 Hiraishin · 宣发包

> 12 月 21 日请用[日文新年会出欠表](launch/index.html#x-ja)和[英文显示器参数对照](launch/index.html#x-en)。[英日简报](launch/intl/research.md)里有两种画幅、配套封面、选题依据和发帖时间建议。下文的一月多渠道方案留作备选。
>
> 小红书和抖音共用[「3726」网申竖片](launch/cn/job.mp4)、[封面](launch/cn/job-cover.png)和[中文发布文案](launch/index.html#xiaohongshu-douyin)，另附[调研和选题依据](launch/cn/research.md)。

最后更新于 2026-12-21。商店 1.2.0 已上架（三语长描述含画圈召出），官网三语首页带宣传片。

---

## 0. 发之前：闸门（不过不推流量）

| # | 事项 | 为什么卡住宣发 | 状态 |
| --- | --- | --- | --- |
| 1 | **真卡购买实测**：扩展里点购买 → 付款完成页出授权码 → 扩展自动激活 → 退款后授权被撤销 | 试用 14 天。1 月 5 日装的人，19 日左右撞上付费墙。这一步坏了，宣发换来的就是差评和退款 | 未做 |
| 2 | Stripe 后台：Checkout 加条款链接；确认 Adaptive Pricing；**确认首发价（US$6 / ¥900）1 月 31 日 23:59 JST 自动结束**，2 月起是 US$9.90 / ¥1,400 | 条款页已经公开承诺了这两个价格和截止时间 | 未做 |
| 3 | 商店「宣传视频」栏：抓商店页没找到 YouTube 嵌入，请在后台确认填了 `https://youtu.be/L3TZ_iPZe7s` | 商店页是最终落点，视频比截图更能说清「甩」 | 待确认 |
| 4 | 中文用户怎么付款：目前只有 Stripe，国内渠道（兑换码）没做 | V2EX / 即刻的读者多数有外币卡，可以照发；小红书读者大多没有。发小红书之前先定 | 待你定 |
| 5 | 打开 Cloudflare Web Analytics（`hiraishin.44san.com`，后台开关，不用改代码） | 官网现在没有任何访问统计，看不出哪个渠道带来了人 | 未做 |

**节奏建议**：12 月下旬到 1 月 3 日做完 1–5（这几天正好是欧美、日本放假，HN 和 X 流量都低）。**1 月 5 日那一周集中发**。这样首批用户的试用 1 月 19 日左右结束，离首发价截止（1 月 31 日）还有一周多，「首发价快结束」就是自然的转化理由，不用另外编。

---

## 1. 讲什么

**主钩子（所有渠道都用）**：像游戏里的表情轮一样操作标签页。按住 Option / Alt，往一个方向甩，松开就执行。靠方向和肌肉记忆，不用瞄准。

这个点要看画面才懂，**每条帖子都要带视频或动图**（`promo/out/hiraishin-promo-{en,zh,ja}.mp4`，30 秒）。V2EX、HN 这类只能贴链接的地方，就链到官网（首页有视频）。

素材（`promo/out/`，不进 git；重出方法见 `promo/CLAUDE.md`）：

| 文件 | 规格 | 用在 |
| --- | --- | --- |
| `hiraishin-promo-{en,zh,ja}.mp4` | 16:9，30 秒，有声 | X、Reddit、即刻、Product Hunt |
| `hiraishin-promo-tall-{en,zh,ja}.mp4` | 9:16（1080×1920），30 秒，有声；画面下四分之一留空，不会被平台的标题和按钮挡住 | 小红书视频、YouTube Shorts、Instagram Reels |
| `gif/hiraishin-flick-{en,zh,ja}.gif` | 960×540，6.75 秒，无缝循环，约 2.3 MB：按住 → 甩 → 切回上一个标签，再向上甩后退 | V2EX、GitHub README、技术文、不能直接传视频的地方 |
| `site/media/{history,close-right,jump,send-ai,circle}-{en,zh,ja}.gif` | 800×450，每条演示一个功能，0.4–1.1 MB；另有同名 mp4 | V2EX、GitHub、技术文、回答具体问题 |

V2EX 只能贴图片链接，直接用官网的地址，例如 `https://hiraishin.44san.com/media/history-zh.gif`。`hiraishin-flick-*.gif` 不在官网上，要用得先传图床。

按人群换第二句：

| 人群 | 第二句 |
| --- | --- |
| 开发者 | 标签页的「后退 / 前进」，像 VS Code 的位置历史；滚轮一次跳多步，松手前标签栏先高亮目标 |
| 天天用 AI 的人 | 选中文字一甩发给 ChatGPT / Claude；输入框里已有草稿就停下，不会覆盖 |
| 标签开太多的人 | 关闭右侧标签页（先显示数量再确认）、整批移到新窗口、链接复制成 Markdown |
| 单手 / 触控板用户 | 不按键，画一圈半召出轮盘，点一下执行 |

**收费要在帖子里直说**：全功能试用 14 天，之后一次性买断（1 月 31 日前 US$6 / ¥900），无订阅；本地运行，无统计上报。HN、V2EX 的读者装完才发现要付钱会骂人，先说清楚反而加分。

**统一说法**（见 `tasks/lessons.md`）：按键写「Option / Alt」，不要只写 Alt；不说「免费」，说「试用 14 天」；不说「任何网站都能发送」，只说 ChatGPT / Claude，外加可自定义的网站。

---

## 2. 渠道与日程

商店链接加 `utm_source` 区分来源（商店开发者后台的统计按这个参数分来源；没显示的话，就看官网统计）：
`https://chromewebstore.google.com/detail/hiraishin/egdidoghedcooilhfnoppbkdjdjnhmcg?utm_source=<渠道>`
官网链接同样加：`https://hiraishin.44san.com/?utm_source=<渠道>`

| 日期（建议） | 渠道 | 语言 | 素材 | 备注 |
| --- | --- | --- | --- | --- |
| 1/5（一）晚 | X（中文）、即刻 | 中 | 中文视频 | 先在熟人圈热身，收第一波反馈 |
| 1/6（二） | X（日本語） | 日 | 日文视频 | 日本上班第二天 |
| 1/6（二）美西早 8–10 点 = 日本 1/7 凌晨 1–3 点 | **Show HN** | 英 | 官网链接 | 发完头 2 小时要在线回复；不要找人投票（HN 会降权甚至封号） |
| 1/7（三） | X（英文） | 英 | 英文视频 | 可以引用 HN 帖 |
| 1/7（三） | V2EX「分享创造」 | 中 | 官网中文链接 + `hiraishin-flick-zh.gif` | 当天回复所有评论 |
| 1/8（四） | Reddit r/chrome_extensions | 英 | 英文视频直传 | 先读版规；自我推广帖要标明自己是开发者 |
| 1/8（四） | 回复 r/chrome「关闭右侧标签页快捷键」求助帖 | 英 | 文字 | 帖子已归档就跳过，别去新帖里硬插 |
| 1/12 那一周 | Zenn（日）/ 掘金或少数派（中）技术文 | 日、中 | 截图 + 动图 | 讲怎么做，不讲卖点，见 §3.8 |
| 本轮中文首发 | 小红书、抖音 | 中 | [网申竖片](launch/cn/job.mp4) | [共用封面与文案](launch/index.html) |
| 1/20 前后 | Product Hunt | 英 | 截图 ×4 + 视频 | 等 HN、Reddit 的反馈改过一轮再上；美西周二 00:01 发 |
| 1/26 那一周 | 各渠道「首发价最后一周」 | 三语 | — | 每个渠道只发一次，回复原帖或单发一条短的 |

---

## 3. 文案（可直接粘贴）

链接里的 `utm_source` 已经填好。

### 3.1 Show HN（英）

**标题**（≤ 80 字符）：

```
Show HN: Hiraishin – a game-style radial wheel for Chrome tab actions
```

**URL**：`https://hiraishin.44san.com/?utm_source=hn`

**发完立刻贴第一条评论**：

```
Hi HN, I'm the developer.

I spend the day bouncing between docs, PRs and a couple of ChatGPT/Claude tabs, and kept losing the tab I was just on. Hiraishin is what I built for that: hold Option (Alt on Windows/Linux), flick the mouse in a direction, let go. It works like an emote wheel in a game: you pick by direction from muscle memory, so there's nothing to aim at.

What can go on the wheel (4/6/8/12 sectors, each one configurable):

- Back/forward through the tabs you actually visited, per window. Think VS Code's navigation history, but for tabs. While a sector is selected you can scroll to jump several steps, and the target tab is highlighted in the tab strip before you let go.
- Close tabs to the right (it shows the count and asks first), move tabs, move a run of tabs to a new window, duplicate, copy links as plain text or Markdown.
- Send the selected text to ChatGPT or Claude. It reuses the leftmost matching tab in the window, and if there's already a draft in the box it stops instead of overwriting it.
- Hand off the keyboard? Draw a quick circle and a half and the wheel opens and waits for a click.

Things you'll probably ask:

- Price: every feature works free for 14 days, then it's a one-time purchase (US$6 until Jan 31, US$9.90 after). No subscription.
- Privacy: it runs locally. No analytics, no cloud sync. The only server it talks to is the license server, and those requests carry no browsing data. It asks for access to all sites because the wheel is drawn inside the page.
- Chrome 121+.

The ChatGPT/Claude adapters depend on their page markup, so if sending breaks for you I'd like to know. Feedback and feature requests are very welcome.
```

### 3.2 Reddit r/chrome_extensions（英）

**标题**：

```
I made a radial wheel for tab actions: hold Option/Alt, flick, release
```

**正文**（视频直接上传到帖子里）：

```
Developer here. Hiraishin puts tab actions on a wheel you flick, like an emote wheel in a game:

- Back/forward through the tabs you visited (per window), or jump several steps with the scroll wheel
- Close tabs to the right (with a confirmation), move tabs, move them to a new window, duplicate
- Copy tab links as text or Markdown
- Send selected text to ChatGPT or Claude without overwriting a draft
- One-handed: draw a circle and a half to open the wheel, then click

14-day full trial, then a one-time purchase (US$6 until Jan 31). Runs locally, no analytics.

https://chromewebstore.google.com/detail/hiraishin/egdidoghedcooilhfnoppbkdjdjnhmcg?utm_source=reddit

Happy to hear what you'd want on the wheel.
```

### 3.3 回复「关闭右侧标签页快捷键」求助帖（英）

帖子：https://www.reddit.com/r/chrome/comments/1qfbdiq/need_chrome_extension_to_close_tabs_to_the_right/ 。只在还能回复、且还没人给出可用答案时回。

```
Late, but in case it helps someone landing here: I built an extension that does this. "Close tabs to the right" can be bound to a keyboard shortcut, or put on a radial wheel you open by holding Option/Alt. It skips pinned tabs and leaves other windows alone. It's paid after a 14-day trial (disclosure: I'm the developer).
https://chromewebstore.google.com/detail/hiraishin/egdidoghedcooilhfnoppbkdjdjnhmcg?utm_source=reddit-reply
```

### 3.4 X（英，3 条串）

```
1/ I made a Chrome extension that turns tab actions into a game-style emote wheel.

Hold Option/Alt, flick, release. No aiming.

[video]

2/ On the wheel:
• back/forward through the tabs you visited
• close tabs to the right, move, duplicate
• copy links as Markdown
• send selected text to ChatGPT / Claude

Or draw a circle with the mouse to open it one-handed.

3/ 14-day full trial, then a one-time purchase (US$6 until Jan 31). Runs locally, no analytics.
https://hiraishin.44san.com/?utm_source=x
```

### 3.5 V2EX「分享创造」（中）

**标题**：

```
[Chrome 扩展] 飛雷神 Hiraishin：像游戏表情轮一样甩鼠标，切换、整理标签页，把选中文字发给 ChatGPT / Claude
```

**正文**：

```
平时在文档、PR 和几个 ChatGPT / Claude 标签之间来回切，经常找不到刚才那个标签，就给自己做了这个扩展。

用法：按住 Option（Windows / Linux 是 Alt），往一个方向甩鼠标，松开就执行。跟游戏里的表情轮一样，记住方向就行，不用瞄准。

轮盘上能放（4 / 6 / 8 / 12 等分，每格自己配）：
- 标签页的后退 / 前进：按窗口记录你实际看过的标签，类似 VS Code 的位置历史。不松手滚滚轮可以一次跳几步，松手前标签栏会先高亮目标
- 关闭右侧标签页（先显示数量，再确认）、左右移动、整批移到新窗口、复制标签页
- 复制链接，支持纯文本和 Markdown，多选时复制全部
- 选中文字一甩发给 ChatGPT / Claude；输入框里已经有草稿就停下，不覆盖
- 手不在键盘上时，画一圈半召出轮盘，点一下执行

收费说清楚：全功能试用 14 天，之后一次性买断（1 月 31 日前 US$6，之后 US$9.90），没有订阅。目前只能用 Stripe 付款（外币卡）。
隐私：全部在本地跑，没有统计上报，也不同步浏览数据。唯一联网的是授权服务，请求里没有浏览数据。

官网（有 30 秒演示）：https://hiraishin.44san.com/zh/?utm_source=v2ex
商店：https://chromewebstore.google.com/detail/hiraishin/egdidoghedcooilhfnoppbkdjdjnhmcg?utm_source=v2ex

想要什么动作，欢迎在评论里说。
```

### 3.6 即刻 / X 中文（中）

```
做了个 Chrome 扩展：按住 Option / Alt 甩一下鼠标，像游戏表情轮一样操作标签页。

后退到刚才那个标签、关掉右边一排、链接复制成 Markdown、选中文字直接发给 Claude，都是一甩的事。手不在键盘上就画个圈召出来。

试用 14 天，之后一次性买断，1 月底前首发价。
https://hiraishin.44san.com/zh/?utm_source=jike
[视频]
```

（发 X 时把 `utm_source=jike` 换成 `x-zh`。）

### 3.7 X（日本語，3 条串）

日文在 X 上一个字按 2 计，每条控制在 130 字以内。

```
1/ Chromeのタブ操作を、ゲームのエモートホイールみたいにする拡張を作りました。
Option（Windows は Alt）を押したまま弾いて、離すだけ。狙わなくていい。
[動画]

2/ ホイールに置けるもの：
・見てきたタブを戻る／進む
・右側のタブを閉じる、移動、複製
・リンクを Markdown でコピー
・選択テキストを ChatGPT / Claude に送る
円を描けば片手でも開けます。

3/ 14日間すべての機能を試せて、その後は買い切り（1/31までローンチ価格 900円）。サブスクなし、データはローカルのみ。
https://hiraishin.44san.com/ja/?utm_source=x-ja
```

### 3.8 技术文提纲（Zenn 日文 / 掘金或少数派中文）

技术社区不欢迎广告，文章讲做法，产品链接只放文末一次。

题目候选：
- 「『弾く』ジェスチャーをどう判定するか：ブラウザ拡張にゲーム風ホイールを作った話」
- 「用 Manifest V3 给标签页做一个 VS Code 式的后退 / 前进」

提纲：
1. 为什么是「甩」而不是「指」：表情轮的手感从哪来（弹出位置 = 起甩点、按方向选、圆心死区）
2. 甩动判定：阈值怎么定，用调试录制器采真实手势调参
3. 画圈召出：0.8 秒一圈半的判定，怎么排除 S 形和普通移动的误触
4. 标签历史：按窗口记录、游标只移动不新增、`Tab.lastAccessed` 兜底
5. 发送给 AI：页面适配器、草稿保护、失败的选区怎么留着重试
6. 文末：扩展链接 + 首发价一句

### 3.9 Product Hunt（英）

- **Name**：Hiraishin
- **Tagline**（≤ 60）：`Flick a radial wheel to switch, tidy and send Chrome tabs`
- **Description**（≤ 260）：

```
Hold Option/Alt, flick, release: tab actions on a game-style wheel. Back/forward through visited tabs, close tabs to the right, move and duplicate tabs, copy links as Markdown, send selected text to ChatGPT/Claude. Local only, one-time price.
```

- **Gallery**：`docs/store-assets/02-wheel-en.png`、`01-settings-en.png`，再加 2 张（AI 发送、滚轮多步），外加 YouTube 视频
- **First comment**：用 §3.1 的第一条评论，删掉「Things you'll probably ask」以外的重复部分

---

## 4. 预备问答（评论区高频问题）

| 问题 | 回答要点 |
| --- | --- |
| 为什么要「读取和更改所有网站上的数据」权限？ | 轮盘画在网页里，所以要能在页面上运行脚本；把选中文字填进 ChatGPT / Claude 也需要。浏览数据不会离开本机，唯一的服务器是授权服务，请求里没有浏览数据。可以在 Chrome 扩展详情里把站点权限收窄，工具栏轮盘照样能用 |
| 为什么收费，为什么不开源？ | 一个人做的、长期维护，一次性买断不订阅。源码在 GitHub 上可以看，但没有开源许可 |
| Edge / Brave / Arc 能用吗？ | 只在 Chrome 121+ 上测过。其他 Chromium 浏览器能装 Chrome 商店扩展的话可能可以，但不保证 |
| Firefox / Safari？ | 暂时没有 |
| Windows 上按 Alt 会弹出菜单吗？ | 不会，松开 Alt 已做处理（2026-11-04 实测）。触发键也可以在设置页改 |
| 跟 Vimium / 快捷键扩展比？ | 不用记一堆键，按方向甩；快捷键也支持，22 个原生 Chrome 命令可以绑 |
| 无痕模式？ | 不支持 |
| ChatGPT 改版后发送坏了？ | 适配器依赖页面结构，坏了请反馈（https://koe.44san.com/hiraishin），会尽快修；无法确认已提交时扩展会明确报错，不会悄悄失败 |
| 买了能用几台？以后更新要钱吗？ | 只答条款页写了的内容（https://hiraishin.44san.com/terms）。设备上限、终身更新没定，不要当场承诺 |

---

## 5. 红线

- 每个渠道都表明自己是开发者；Reddit 先读版规。
- 不找人刷票、刷好评，不自己写商店评价。HN 和商店都会处罚，被发现就是公开翻车。
- 只说做得到的：不说「免费」、不说「支持所有 AI 网站」、不承诺没定的授权条款。
- 首发价截止时间以条款页为准（2027-01-31 23:59 JST），文案里写的日期要一致。

---

## 6. 发完看什么

| 看什么 | 在哪看 | 什么时候 |
| --- | --- | --- |
| 各渠道带来的安装数 | 商店开发者后台（按 `utm_source`）、官网 Cloudflare 统计 | 发帖后 24 小时、7 天 |
| 卸载率 | 商店开发者后台 | 每周 |
| 试用转付费 | Stripe / Menkyo | 1 月 19 日之后（首批试用到期） |
| 反馈和需求 | Koe（https://koe.44san.com/hiraishin）、各帖评论 | 每天 |
| 商店评分 | 商店页 | 每天回复差评，说明修复或解决办法 |

评论里重复出现的需求，记到 `tasks/todo.md`，按 [产品方案 §3.3](PRODUCT_TECH_SPEC.md) 的功能增长规则排。
