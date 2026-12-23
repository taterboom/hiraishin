// Every word on screen that is not the product's own UI. Names in quotes match src/locales.
// Step lines pair up with `stepAt` in episodes.tsx.
export type Locale = 'zh' | 'en' | 'ja';
export type EpisodeId = 'close-right' | 'jump' | 'send-ai' | 'circle' | 'history';
const SYSTEM = '-apple-system, "SF Pro Display"';

export interface Copy {
  lang: string; font: string;
  /** Sizes of the feature name and the step line. */
  size: [title: number, step: number];
  /** Weight and outline of both; the Japanese face is heavy enough on its own. */
  bold: [weight: number, stroke: number];
  brand: [name: string, what: string];
  all: {title: string; line: string};
  page: {tab: (n: number) => string; name: (n: number) => string; path: (n: number) => string; text: string[]; sample: string};
  seen: string; scroll: string; returns: string; selectFirst: string;
  episodes: Record<EpisodeId, {title: string; cover?: string; gesture: string; steps: string[]}>;
}

export const COPY: Record<Locale, Copy> = {
  zh: {
    lang: 'zh-CN', font: '"PingFang SC","Hiragino Sans GB",sans-serif', size: [92, 72], bold: [760, 2],
    brand: ['飛雷神 Hiraishin', '电脑 Chrome 扩展'],
    all: {title: 'Chrome 标签页轮盘', line: '5 个主要功能'},
    page: {tab: (n) => `第 ${n} 个标签页`, name: (n) => `资料 ${n}`, path: (n) => `资料　/　资料 ${n}`, text: ['植物通过光合作用，', '把光能转化为化学能，', '储存在糖类中。'], sample: '示例页面'},
    seen: '看过的顺序', scroll: '滚轮', returns: '图中已开启「发送后返回来源页」', selectFirst: '请先选择文字',
    episodes: {
      'close-right': {title: '关闭右侧标签页', gesture: '↙', steps: ['右边一排，一次收起', '按住 Option / Alt\n动一下，轮盘出现', '往左下甩 ↙\n选中「关闭右侧」', '松开，先显示数量\n确认后再关闭', '当前页和左边的\n都会保留']},
      jump: {title: '一次跳过多个标签', gesture: '← + 滚轮', steps: ['不用一格一格切', '按住 Option / Alt\n动一下，轮盘出现', '往左甩 ←\n选中「切到左侧」', '滚动滚轮\n选要跳几个', '标签栏先高亮目标\n松开才跳过去']},
      'send-ai': {title: '选中文字，发给 AI', cover: '不用复制粘贴', gesture: '↖', steps: ['先选中一段文字', '按住 Option / Alt\n动一下，轮盘出现', '往左上甩 ↖\n选中「发送到 ChatGPT」', '松开就发送\n不用复制粘贴', 'ChatGPT 和 Claude\n都支持']},
      circle: {title: '单手画圈，召出轮盘', gesture: '画一圈半', steps: ['不用按键盘', '鼠标快速画一圈半\n轮盘就会出现', '移到「切回上一 Tab」\n点一下执行', '默认开启\n可在设置里关闭']},
      history: {title: '后退、前进、来回切', cover: '按看过的顺序走', gesture: '↑ ↓ ↘', steps: ['依次看了 2、7、4', '按住 Option / Alt', '往上甩 ↑ 后退', '再甩一次，再退一页', '往下甩 ↓ 前进', '往右下甩 ↘\n切回上一 Tab', '再甩一次\n两页来回切']},
    },
  },
  en: {
    lang: 'en', font: `${SYSTEM}, "Helvetica Neue", sans-serif`, size: [80, 66], bold: [760, 1],
    brand: ['Hiraishin', 'Chrome extension for desktop'],
    all: {title: 'A wheel for Chrome tabs', line: '5 main features'},
    page: {tab: (n) => `Tab ${n}`, name: (n) => `Notes ${n}`, path: (n) => `Notes  /  Notes ${n}`, text: ['Plants turn light', 'into energy, then', 'store it as sugar.'], sample: 'Sample page'},
    seen: 'Visited', scroll: 'scroll', returns: '“Return to the source page after sending” is on', selectFirst: 'Select text first',
    episodes: {
      'close-right': {title: 'Close tabs to the right', gesture: '↙', steps: ['Close them all in one go', 'Hold Option / Alt\nand move to open the wheel', 'Flick down-left ↙\n“Close tabs to the right”', 'Release to see how many\nConfirm to close them', 'This tab and the ones\non its left stay open']},
      jump: {title: 'Jump several tabs', gesture: '← + scroll', steps: ['Skip the ones in between', 'Hold Option / Alt\nand move to open the wheel', 'Flick left ←\n“Tab to the left”', 'Scroll to choose\nhow many tabs', 'See where you’ll land\nRelease to jump']},
      'send-ai': {title: 'Send selected text to AI', gesture: '↖', steps: ['Select some text', 'Hold Option / Alt\nand move to open the wheel', 'Flick up-left ↖\n“Send to ChatGPT”', 'Release to send\nNo copy and paste', 'Works with ChatGPT\nand Claude']},
      circle: {title: 'One hand? Draw a circle', gesture: 'a circle and a half', steps: ['No key to hold', 'Draw a quick circle\nand a half', 'Move to “Previous tab”\nand click', 'On by default\nTurn it off in settings']},
      history: {title: 'Retrace your tabs', gesture: '↑ ↓ ↘', steps: ['You viewed 2, 7, then 4', 'Hold Option / Alt', 'Flick up ↑ to go back', 'Again to go back once more', 'Flick down ↓ to go forward', 'Flick down-right ↘\nto the previous tab', 'Again, to switch back\nand forth']},
    },
  },
  ja: {
    lang: 'ja', font: `${SYSTEM}, "Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif`, size: [76, 62], bold: [700, 0],
    brand: ['飛雷神 Hiraishin', 'PC版 Chrome 拡張機能'],
    all: {title: 'Chromeタブ用ホイール', line: '主な機能は5つ'},
    page: {tab: (n) => `${n} 番目のタブ`, name: (n) => `資料 ${n}`, path: (n) => `資料　/　資料 ${n}`, text: ['植物は光合成により、', '光を化学エネルギー', 'として蓄える。'], sample: 'サンプル'},
    seen: '見た順', scroll: 'スクロール', returns: '「送信後に元のページへ戻る」をオンにした例', selectFirst: '先にテキストを選択してください',
    episodes: {
      'close-right': {title: '右側のタブを閉じる', gesture: '↙', steps: ['右側をまとめて閉じます', 'Option / Altを押しながら\n動かすとホイールが出ます', '左下へ振る ↙\n「右側のタブを閉じる」', '離すと、まず個数を表示\n確認してから閉じます', '今のタブと左側は\nそのまま残ります']},
      jump: {title: '離れたタブへ一気に移動', gesture: '← + スクロール', steps: ['1つずつ切り替えなくてOK', 'Option / Altを押しながら\n動かすとホイールが出ます', '左へ振る ←\n「左のタブへ」', 'スクロールして\n移動する数を選びます', '移動先のタブが先に光ります\nキーを離すと移動']},
      'send-ai': {title: '選んだ文章をAIに送る', gesture: '↖', steps: ['まず文章を選択', 'Option / Altを押しながら\n動かすとホイールが出ます', '左上へ振る ↖\n「ChatGPT に送信」', '離すと送信\nコピペはいりません', 'ChatGPTとClaudeに\n対応しています']},
      circle: {title: '片手なら、円を描くだけ', gesture: '円を1周半', steps: ['キーを押さなくてOK', 'マウスですばやく\n円を1周半描きます', '「直前のタブに切り替え」\nに合わせてクリック', '最初からオン\n設定でオフにできます']},
      history: {title: 'タブを戻る・進む・行き来', gesture: '↑ ↓ ↘', steps: ['2、7、4の順に見ました', 'Option / Altを押す', '上へ振る ↑ 戻る', 'もう一度で、さらに戻る', '下へ振る ↓ 進む', '右下へ振る ↘\n直前のタブへ', 'もう一度振ると\n2つのタブを行き来']},
    },
  },
};
