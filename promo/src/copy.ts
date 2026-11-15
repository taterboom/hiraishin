// Every word the film says, per language. Wheel labels are not here: they come from the
// extension's own dictionaries through t(), so the film always says what the product says.

export type Locale = 'en' | 'zh' | 'ja';

export interface Copy {
  hook: string;
  /** Three parts, landing on three beats. */
  tagline: [string, string, string];
  previous: [string, string];
  back: [string, string];
  scroll: [string, string];
  close: [string, string];
  sectors: [string, string];
  send: [string, string];
  sent: string;
  points: [string, string, string];
  endLine: string;
  endStore: string;
  keyTop: string;
  keyBottom: string;
  tabs: string[];
  docA: DocCopy;
  docB: DocCopy;
  aiTab: string;
}

export interface DocCopy {
  crumb: string;
  title: string;
  meta: string;
  /** Paragraphs; in docB the paragraph at `selectIn` is the one that gets selected. */
  blocks: Array<{ h?: string; p?: string; li?: string[] }>;
  selectIn?: number;
}

const en: Copy = {
  hook: 'Too many tabs?',
  tagline: ['Hold Option / Alt.', 'Flick.', 'Done.'],
  previous: ['Hold Option / Alt, flick, release', 'The wheel opens right under your cursor'],
  back: ['Flick up to go back', 'Through the tabs you actually visited'],
  scroll: ['Scroll to jump further', 'Several tabs in one go — the strip shows where you land'],
  close: ['Tidy up in one flick', 'Close everything to the right, after one confirm'],
  sectors: ['Your directions, your actions', '4, 6, 8 or 12 sectors'],
  send: ['Send a selection to AI', 'Straight into ChatGPT or Claude'],
  sent: 'Sent to ChatGPT',
  points: ['Runs locally', 'No ads', 'Customize every sector'],
  endLine: 'A wheel for your browser',
  endStore: 'Chrome Web Store · hiraishin.44san.com',
  keyTop: 'alt',
  keyBottom: '⌥ option',
  tabs: [
    'Inbox (12)', 'Calendar · Week 46', 'Q4 roadmap', 'Pull request #482', 'Weekly metrics',
    'Checkout redesign — spec', 'Design review notes', 'Flights TYO → SFO', 'Miso ramen recipe',
    'Hiraishin · A wheel for Chrome', 'API reference · /v2/tabs', 'Standup notes', 'Release checklist', 'Untitled sheet',
  ],
  docA: {
    crumb: 'Team docs / Planning / Q4',
    title: 'Q4 roadmap',
    meta: 'Planning doc · updated Nov 12',
    blocks: [
      { p: 'Three bets for the quarter: a faster checkout, a calmer onboarding and one shared design system across web and mobile.' },
      { h: 'Milestones' },
      { li: ['Checkout redesign in review by Nov 20', 'Onboarding experiment at 10% traffic', 'Design tokens shipped to both apps'] },
      { h: 'Open questions' },
      { p: 'Do we keep the legacy flow for enterprise accounts, or migrate everyone at once?' },
    ],
  },
  docB: {
    crumb: 'Team docs / Product / Checkout',
    title: 'Checkout redesign',
    meta: 'Product spec · updated Nov 14',
    blocks: [
      { h: 'Background' },
      { p: 'Over 40% of mobile users leave at the delivery step. In interviews, the most common reasons were re-confirming the address after a page change and seeing shipping costs only at the very end.' },
      { h: 'Proposal' },
      { li: ['Merge address, delivery and payment into one page', 'Update shipping live as the address changes', 'Remember the last payment method'] },
    ],
    selectIn: 1,
  },
  aiTab: 'ChatGPT',
};

const zh: Copy = {
  hook: '标签太多了？',
  tagline: ['按住 Option / Alt', '甩一下', '松手即达'],
  previous: ['按住 Option / Alt，甩动，松开', '轮盘就在光标所在处打开'],
  back: ['向上甩，后退', '按你实际访问过的标签顺序'],
  scroll: ['滚动滚轮，跳得更远', '一次跨过好几个标签，标签栏先告诉你落在哪'],
  close: ['一甩，收拾干净', '关闭右侧全部标签，执行前先确认数量'],
  sectors: ['你的方向，你的动作', '4、6、8 或 12 等分'],
  send: ['把选中文字发给 AI', '直接送进 ChatGPT 或 Claude'],
  sent: '已发送到 ChatGPT',
  points: ['本地运行', '没有广告', '每一瓣都可自定义'],
  endLine: '浏览器里的轮盘',
  endStore: 'Chrome 应用商店 · hiraishin.44san.com',
  keyTop: 'alt',
  keyBottom: '⌥ option',
  tabs: [
    '收件箱 (12)', '日历 · 第 46 周', 'Q4 路线图', '合并请求 #482', '每周数据',
    '结账改版 — 需求', '设计评审记录', '机票 东京 → 旧金山', '味噌拉面做法',
    'Hiraishin · Chrome 轮盘', 'API 参考 · /v2/tabs', '站会记录', '发布检查清单', '未命名表格',
  ],
  docA: {
    crumb: '团队文档 / 规划 / Q4',
    title: 'Q4 路线图',
    meta: '规划文档 · 11 月 12 日更新',
    blocks: [
      { p: '本季度押注三件事：更快的结账、更从容的新手引导，以及网页和移动端共用的一套设计系统。' },
      { h: '里程碑' },
      { li: ['结账改版 11 月 20 日前进入评审', '新手引导实验放量到 10%', '设计令牌同时上线两个应用'] },
      { h: '待定问题' },
      { p: '企业账号保留旧流程，还是一次性全部迁移？' },
    ],
  },
  docB: {
    crumb: '团队文档 / 产品 / 结账',
    title: '结账改版',
    meta: '产品需求 · 11 月 14 日更新',
    blocks: [
      { h: '背景' },
      { p: '超过 40% 的移动端用户在配送这一步离开。访谈中最常见的原因有两个：换页后要再次确认收货地址，以及直到最后一步才看到运费。不少人以为价格被临时加了钱，于是干脆关掉页面，去别家比价。' },
      { h: '方案' },
      { li: ['把地址、配送和支付合并到一页', '地址变化时实时更新运费', '记住上次使用的支付方式'] },
    ],
    selectIn: 1,
  },
  aiTab: 'ChatGPT',
};

const ja: Copy = {
  hook: 'タブ、多すぎませんか？',
  tagline: ['Option / Alt を押して', '振って', '離すだけ'],
  previous: ['Option / Alt を押して、振って、離す', 'ホイールはカーソルの位置に開きます'],
  back: ['上に振って戻る', '実際に見たタブの順にさかのぼります'],
  scroll: ['ホイールを回して、もっと先へ', '何タブ分も一度に。行き先はタブバーに表示されます'],
  close: ['ひと振りで片付け', '右側のタブをまとめて閉じる。実行前に数を確認します'],
  sectors: ['方向もアクションも自分で決める', '4・6・8・12 分割から選べます'],
  send: ['選択テキストを AI へ', 'ChatGPT や Claude にそのまま送信'],
  sent: 'ChatGPT に送信しました',
  points: ['ローカルで動作', '広告なし', 'セクターを自由に設定'],
  endLine: 'ブラウザのためのホイール',
  endStore: 'Chrome ウェブストア · hiraishin.44san.com',
  keyTop: 'alt',
  keyBottom: '⌥ option',
  tabs: [
    '受信トレイ (12)', 'カレンダー · 第46週', 'Q4 ロードマップ', 'プルリクエスト #482', '週次メトリクス',
    'チェックアウト刷新 — 仕様', 'デザインレビューのメモ', '航空券 東京 → SFO', '味噌ラーメンのレシピ',
    'Hiraishin · Chrome 用ホイール', 'API リファレンス · /v2/tabs', '朝会メモ', 'リリースチェックリスト', '無題のスプレッドシート',
  ],
  docA: {
    crumb: 'チームドキュメント / 計画 / Q4',
    title: 'Q4 ロードマップ',
    meta: '計画ドキュメント · 11月12日更新',
    blocks: [
      { p: '今四半期の重点は 3 つ。より速いチェックアウト、落ち着いたオンボーディング、Web とモバイルで共通のデザインシステムです。' },
      { h: 'マイルストーン' },
      { li: ['チェックアウト刷新を 11/20 までにレビューへ', 'オンボーディング実験をトラフィック 10% で開始', 'デザイントークンを両アプリに導入'] },
      { h: '未解決の論点' },
      { p: '法人アカウントは旧フローを残すか、それとも一斉に移行するか？' },
    ],
  },
  docB: {
    crumb: 'チームドキュメント / プロダクト / チェックアウト',
    title: 'チェックアウト刷新',
    meta: 'プロダクト仕様 · 11月14日更新',
    blocks: [
      { h: '背景' },
      { p: 'モバイルユーザーの 40% 以上が配送の段階で離脱しています。インタビューで多かった理由は、ページ遷移後の住所の再確認と、最後まで送料が分からないことでした。他社へ移る人も多くいます。' },
      { h: '提案' },
      { li: ['住所・配送・支払いを 1 ページに統合', '住所の変更に合わせて送料をすぐ更新', '前回の支払い方法を記憶'] },
    ],
    selectIn: 1,
  },
  aiTab: 'ChatGPT',
};

export const COPY: Record<Locale, Copy> = { en, zh, ja };
export const copyFor = (locale: Locale): Copy => COPY[locale];

/** System UI first; the CJK font for the locale comes before the other one, so kanji take the right shapes. */
const SYSTEM = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI"';
export const FONTS: Record<Locale, string> = {
  en: `${SYSTEM}, "PingFang SC", "Hiragino Sans", sans-serif`,
  zh: `${SYSTEM}, "PingFang SC", "Hiragino Sans GB", sans-serif`,
  ja: `${SYSTEM}, "Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif`,
};
