// Page contents for the tabs that become active. The landing page is a real screenshot of
// site/index.html; the two documents are drawn here so a selection can sweep across their words.
import { Img, staticFile } from 'remotion';
import type { DocCopy, Locale } from './copy';
import { VIEW_H, VIEW_W } from './show';

const FONT = 'var(--font)';
/** Selection steps: one CJK character, or one run of other text, or the space between. */
const STEP = /\s+|[\u3000-\u9fff\uff00-\uffef]|[^\s\u3000-\u9fff\uff00-\uffef]+/g;

export function SitePage({ locale }: { locale: Locale }) {
  return <Img src={staticFile(`shots/site-${locale}.png`)} style={{ width: VIEW_W, height: VIEW_H, display: 'block' }} />;
}

/** `select` is 0..1: how much of the selectable paragraph is highlighted, word by word (character by character in CJK). */
export function DocPage({ doc, select = 0 }: { doc: DocCopy; select?: number }) {
  return (
    <div style={{ width: VIEW_W, height: VIEW_H, background: '#fff', color: '#24292f', font: `19px/1.75 ${FONT}`, overflow: 'hidden' }}>
      <div style={{ height: 58, borderBottom: '1px solid #e6e8eb', display: 'flex', alignItems: 'center', padding: '0 40px', color: '#57606a', fontSize: 15 }}>
        {doc.crumb}
      </div>
      <div style={{ width: 760, margin: '52px auto 0', padding: '0 32px' }}>
        <div style={{ fontSize: 38, fontWeight: 700, lineHeight: 1.25, marginBottom: 8 }}>{doc.title}</div>
        <div style={{ color: '#8c959f', fontSize: 15, marginBottom: 28 }}>{doc.meta}</div>
        {doc.blocks.map((block, i) => {
          if (block.h) return <div key={i} style={{ fontSize: 24, fontWeight: 650, margin: '26px 0 6px' }}>{block.h}</div>;
          if (block.li) return <ul key={i} style={{ margin: '4px 0', paddingLeft: 26 }}>{block.li.map((item) => <li key={item} style={{ margin: '3px 0' }}>{item}</li>)}</ul>;
          if (i !== doc.selectIn) return <p key={i} style={{ margin: '0 0 10px' }}>{block.p}</p>;
          const words = block.p!.match(STEP) ?? [];
          const count = Math.round(select * words.length);
          return (
            <p key={i} data-select-paragraph style={{ margin: '0 0 10px' }}>
              {words.map((word, w) => (
                <span key={w} style={w < count ? { background: '#b4d5fe' } : undefined}>{word}</span>
              ))}
            </p>
          );
        })}
      </div>
    </div>
  );
}
