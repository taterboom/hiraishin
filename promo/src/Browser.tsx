// A neutral browser window: tab strip, toolbar, the page, and the extension's real overlay on top.
import { Img, staticFile } from 'remotion';
import { Wheel } from '../../ui/overlay/Wheel';
import { Confirmation } from '../../ui/overlay/Confirmation';
import { t as tr } from '../../src/i18n.js';
import { actionInfo, COMPASS } from './actions';
import type { Copy, Locale } from './copy';
import { DocPage, SitePage } from './Pages';
import { DOC_A_TAB, DOC_B_TAB, GESTURES, SITE_TAB, STRIP_H, TOOL_H, VIEW_H, VIEW_W, VIEW_Y, WIN_H, WIN_W, type Show } from './show';

const UI = 'var(--font)';
const C = { frame: '#202622', strip: '#202622', active: '#2f3833', preview: '#3a4a3f', ink: '#e9ede8', muted: '#9aa49c', amber: '#e5bd7d', sage: '#a6be97' };
const FAVICON = ['#5b8def', '#e07a5f', '#81b29a', '#f2cc8f', '#9b7ede', '#e5bd7d', '#6cc3d5', '#ef8fb1', '#c9a227', '', '#7fb069', '#d08c60', '#8ab4f8', '#4caf50'];

function Favicon({ index, title }: { index: number; title: string }) {
  if (index === SITE_TAB) return <Img src={staticFile('mark.svg')} style={{ width: 16, height: 16, borderRadius: 4, flex: '0 0 auto' }} />;
  const color = index < 0 ? '#e9ede8' : FAVICON[index];
  return (
    <div style={{ width: 16, height: 16, borderRadius: 4, background: color, flex: '0 0 auto', display: 'grid', placeItems: 'center', fontSize: index < 0 ? 8 : 10, fontWeight: 800, color: '#1b201d' }}>
      {index < 0 ? 'CG' : title.replace(/[^A-Za-z぀-鿿]/g, '').slice(0, 1).toUpperCase()}
    </div>
  );
}

function Strip({ show, copy }: { show: Show; copy: Copy }) {
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: WIN_W, height: STRIP_H, background: C.strip }}>
      {[['#ff5f57', 0], ['#febc2e', 1], ['#28c840', 2]].map(([color, i]) => (
        <div key={i} style={{ position: 'absolute', left: 20 + Number(i) * 20, top: STRIP_H / 2 - 6, width: 12, height: 12, borderRadius: 6, background: color as string }} />
      ))}
      {show.strip.map((tab) => {
        const active = tab.index === show.activeTab;
        const preview = !active && tab.index === show.previewTab;
        const title = tab.index < 0 ? copy.aiTab : copy.tabs[tab.index];
        return (
          <div key={tab.key} style={{ position: 'absolute', left: tab.x, top: 7, width: tab.w, height: STRIP_H - 7, overflow: 'hidden' }}>
            <div style={{
              position: 'absolute', inset: '0 2px 0 2px', borderRadius: '10px 10px 0 0',
              background: active ? C.active : preview ? C.preview : 'transparent',
              boxShadow: preview ? `inset 0 0 0 1.5px ${C.sage}` : undefined,
              display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px', boxSizing: 'border-box',
              color: active || preview ? C.ink : C.muted, font: `${active ? 600 : 450} 13px/1 ${UI}`, whiteSpace: 'nowrap',
            }}>
              <Favicon index={tab.index} title={title} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
            </div>
            {!active && <div style={{ position: 'absolute', right: 0, top: 10, width: 1, height: 18, background: '#39433d' }} />}
          </div>
        );
      })}
    </div>
  );
}

function Toolbar() {
  return (
    <div style={{ position: 'absolute', left: 0, top: STRIP_H, width: WIN_W, height: TOOL_H, background: C.active }}>
      {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: 18 + i * 30, top: 14, width: 14, height: 14, borderRadius: 7, border: '1.6px solid #6f7a72', boxSizing: 'border-box' }} />)}
      <div style={{ position: 'absolute', left: 120, right: 120, top: 7, height: 28, borderRadius: 14, background: '#1b201d' }} />
      <Img src={staticFile('mark.svg')} style={{ position: 'absolute', right: 52, top: 10, width: 22, height: 22, borderRadius: 5 }} />
    </div>
  );
}

function Cursor({ x, y, click, scroll }: { x: number; y: number; click: number; scroll: number }) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}>
      {click > 0 && <div style={{ position: 'absolute', left: -22 * (1.4 - click * 0.4), top: -22 * (1.4 - click * 0.4), width: 44 * (1.4 - click * 0.4), height: 44 * (1.4 - click * 0.4), borderRadius: '50%', border: `3px solid rgba(229,189,125,${click})`, boxSizing: 'border-box' }} />}
      {scroll > 0 && (
        <svg width="34" height="44" viewBox="0 0 34 44" style={{ position: 'absolute', left: 26, top: 18, opacity: Math.min(1, scroll * 1.6) }}>
          <rect x="7" y="4" width="20" height="32" rx="10" fill="rgba(32,38,34,.9)" stroke="#f7faf3" strokeWidth="2" />
          <rect x="15.5" y={9 - (1 - scroll) * 4} width="3" height="8" rx="1.5" fill="#e5bd7d" />
        </svg>
      )}
      <svg width="30" height="40" viewBox="0 0 15 20" style={{ position: 'absolute', left: -2, top: -2, filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.35))' }}>
        <path d="M1 1 L1 16.5 L5 12.8 L7.9 19 L10.5 17.8 L7.7 11.8 L13 11.8 Z" fill="#fff" stroke="#111" strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Browser({ show, copy, locale }: { show: Show; copy: Copy; locale: Locale }) {
  const page = show.activeTab === SITE_TAB ? <SitePage locale={locale} />
    : show.activeTab === DOC_A_TAB ? <DocPage doc={copy.docA} />
      : show.activeTab === DOC_B_TAB ? <DocPage doc={copy.docB} select={show.selectWords} /> : null;
  const wheel = show.wheel;
  const slots = COMPASS.map(actionInfo);
  const closeCenter = GESTURES[3].center;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: WIN_W, height: WIN_H, borderRadius: 14, overflow: 'hidden', background: C.frame, boxShadow: '0 30px 80px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.06)' }}>
      <Strip show={show} copy={copy} />
      <Toolbar />
      <div style={{ position: 'absolute', left: 0, top: VIEW_Y, width: VIEW_W, height: VIEW_H, overflow: 'hidden', transform: 'translateZ(0)' }}>
        {page}
        {wheel && (
          <div style={{ position: 'absolute', inset: 0, opacity: wheel.opacity, ['--cue-delay' as string]: `${-(wheel.cueAge % 1.6)}s` }}>
            <div style={{ position: 'absolute', inset: 0, transform: `scale(${wheel.scale})`, transformOrigin: `${wheel.center.x}px ${wheel.center.y}px` }}>
              <Wheel slots={slots} activeIndex={wheel.activeIndex} position={{ left: wheel.center.x, top: wheel.center.y }}
                hint={tr('overlay.hint.release')} rightCount={8} offset={wheel.offset} scrollCue={wheel.scrollCue}
                showHint={wheel.showHint} unavailable={() => ''} />
            </div>
          </div>
        )}
        {show.confirm && (
          // The card centres itself from getBoundingClientRect, which includes the camera's scale;
          // in the film its place is pinned instead (304 px wide, about 210 px tall).
          <style>{`.confirmation-card { left: ${closeCenter.x - 152}px !important; top: ${closeCenter.y - VIEW_Y - 105}px !important; }`}</style>
        )}
        {show.confirm && (
          <div style={{ position: 'absolute', inset: 0, opacity: show.confirm.opacity, transform: `scale(${show.confirm.scale})`, transformOrigin: `${closeCenter.x}px ${closeCenter.y - VIEW_Y}px` }}>
            <Confirmation state={{ count: 8, token: 'film', busy: false, error: '', center: { x: closeCenter.x, y: closeCenter.y - VIEW_Y } }}
              onCancel={() => {}} onConfirm={() => {}} />
          </div>
        )}
        {show.toast > 0 && (
          <div style={{
            position: 'absolute', right: 32, top: 24, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderRadius: 14,
            background: 'rgba(52,60,56,.96)', color: C.ink, font: `600 17px/1.2 ${UI}`, boxShadow: '0 12px 36px rgba(0,0,0,.25)',
            opacity: Math.min(1, show.toast), transform: `translateY(${(1 - show.toast) * -16}px) scale(${0.96 + show.toast * 0.04})`,
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill={C.sage} /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#1b201d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {copy.sent}
          </div>
        )}
      </div>
      {show.pointer.visible && <Cursor x={show.pointer.x} y={show.pointer.y} click={show.click} scroll={show.scrollPulse} />}
    </div>
  );
}
