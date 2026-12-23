// node promo/src/cn/pack.mjs — assemble offline launch kits from the current publish page.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('../../../', import.meta.url)));
const launch = 'docs/launch';
const episodes = ['all', 'history', 'close-right', 'jump', 'send-ai', 'circle'];
const cn = ['xiaohongshu-douyin', ...episodes.map(id => 'series-' + id), 'series-replies', 'replies'];
const films = ['all-en', 'all-ja'];
const wide = ['all-wide', 'all-wide-en', 'all-wide-ja'];
const international = ['x-en','x-ja','reddit', ...films.map(id => 'series-' + id)];
const source = readFileSync(join(launch, 'index.html'), 'utf8');
const sectionPattern = /<section id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g;
const labels = {
  标题: 'title', 正文: 'body', 作品描述: 'description', 置顶评论: 'pinned', 口播稿: 'voice',
  小红书备选: 'xiaohongshu', 抖音备选: 'douyin', 为什么不直接复制: 'copy', 能自动填表吗: 'autofill',
  怎么切错页了: 'last-tab', 安装与上手: 'install', 收费: 'pricing', 权限与隐私: 'privacy',
  '发送给 AI': 'ai', 画圈没反应: 'circle', 收集反馈: 'feedback', 主帖: 'post', 跟帖: 'reply',
  评论: 'comment', 首条评论: 'comment', 产品链接: 'website', 视频链接: 'video',
  短视频标题: 'short-title', 短视频描述: 'short-description', 视频文字说明: 'transcript',
  'X 主帖': 'x-post', 和分屏的区别: 'split-view', 能自动对比吗: 'specs', 怎么试用: 'trial',
  视频标题: 'video-title', 视频描述: 'video-description', 怎么切回刚才那页: 'back', 会不会误关标签: 'close',
  标签太多切得慢: 'jump', '怎么发给 AI': 'send', 不想按键盘: 'one-hand', 演示链接: 'demo-links', 动图链接: 'gif-links',
  能自动看日程吗: 'calendar', 能固定两个页面吗: 'two-tabs',
};

function assemble(tmp, name, sections) {
  const out = join(tmp, name);
  mkdirSync(out, {recursive: true});
  let page = (sections ? source.replace(sectionPattern, (s, id) => sections.includes(id) ? s : '') : source)
    .replaceAll('../../icons/mark.svg', 'mark.svg').replaceAll('../../site/media/', 'media/');
  if (sections === international) {
    page = page.replace(/<figure id="job"[^>]*>[\s\S]*?<\/figure>/, '')
      .replace('多语言发布素材', '英文与日文发布素材');
  }
  if (sections === cn) page = page.replace('多语言发布素材','小红书与抖音发布素材');
  writeFileSync(join(out, 'index.html'), page);
  copyFileSync('icons/mark.svg', join(out, 'mark.svg'));
  if (sections !== international) {
    mkdirSync(join(out,'cn'));
    for (const f of ['job.mp4', 'job-cover.png', 'research.md']) {
      copyFileSync(join(launch, 'cn', f), join(out, 'cn', f));
    }
  }
  mkdirSync(join(out, 'series'));
  for (const id of [...(sections === international ? [] : episodes), ...(sections === cn ? [] : films), ...(sections ? [] : wide)]) {
    for (const f of [id + '.mp4', id + '-cover.png']) copyFileSync(join(launch, 'series', f), join(out, 'series', f));
  }
  if (sections !== cn) {
    mkdirSync(join(out,'intl'));
    const names = ['research.md'];
    for (const lang of ['en','ja']) for (const ratio of ['4x5','9x16']) {
      names.push(lang+'-'+ratio+'.mp4',lang+'-'+ratio+'.png');
    }
    for (const f of names) copyFileSync(join(launch,'intl',f),join(out,'intl',f));
  }
  if (!sections) {
    mkdirSync(join(out, 'media'));
    for (const lang of ['zh','ja','en']) {
      for (const ext of ['jpg','mp4']) {
        const f = 'promo-' + lang + '.' + ext;
        copyFileSync(join('site/media', f), join(out, 'media', f));
      }
      for (const kind of ['wheel','settings']) {
        const f = kind + '-' + lang + '.png';
        copyFileSync(join(launch, f), join(out, f));
      }
    }
  }
  let fields = 0;
  for (const [, id, section] of page.matchAll(sectionPattern)) {
    const folder = join(out, 'text', id);
    mkdirSync(folder, {recursive:true});
    let i = 0;
    for (const [, label, text] of section.matchAll(/<pre data-label="([^"]+)">([\s\S]+?)<\/pre>/g)) {
      assert(!/[<>]|&\w+;|TODO/.test(text), 'Expected plain text in ' + id);
      if ((['x-en','x-ja'].includes(id) && !label.startsWith('短视频') && label !== '视频文字说明')
        || (id.startsWith('series-all') && ['主帖', '跟帖', 'X 主帖'].includes(label))) {
        const post = text.replace(/https:\/\/\S+/g, '.'.repeat(23));
        const weight = [...post].reduce((n,c) => n + (c.codePointAt(0) <= 0x10ff ? 1 : 2),0);
        assert(weight <= 280, id + ' ' + label + ' too long: ' + weight);
      }
      const key = labels[label] ?? label.toLowerCase();
      writeFileSync(join(folder, (++i) + '-' + key + '.txt'), text + '\n');
      fields++;
    }
    assert(i > 0, id);
  }
  for (const [, href] of page.split('<script>')[0].matchAll(/(?:href|src|poster)="([^"]+)"/g)) {
    if (!href.startsWith('https:')) assert(readFileSync(join(out, href)).length, href);
  }
  const zip = name + '.zip';
  execFileSync('zip', ['-qrX', zip, name], {cwd: tmp});
  execFileSync('unzip', ['-tq', zip], {cwd: tmp, stdio:'inherit'});
  copyFileSync(join(tmp, zip), join('dist', zip));
  console.log('dist/' + zip, fields, 'copyable text files');
}

const tmp = mkdtempSync(join(tmpdir(), 'hiraishin-launch-'));
try {
  mkdirSync('dist', {recursive: true});
  assemble(tmp, 'Hiraishin-CN', cn);
  assemble(tmp, 'Hiraishin-EN-JA', international);
  assemble(tmp, 'Hiraishin-launch');
} finally {
  rmSync(tmp, {recursive:true, force:true});
}
