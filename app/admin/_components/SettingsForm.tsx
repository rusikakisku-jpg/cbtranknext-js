'use client';
/** Live website settings form (admin-card / form-row look of odishaaspirants settings.ejs) with live preview. */
import { useState } from 'react';
import AjaxForm from './AjaxForm';

export interface SettingsValues {
  cbt_notice_enabled: string; cbt_notice_text: string; cbt_notice_url: string;
  cbt_notice_bg: string; cbt_notice_color: string; cbt_ads_enabled: string;
}

export default function SettingsForm({ values, base }: { values: SettingsValues; base: string }) {
  const [v, setV] = useState(values);
  const set = (k: keyof SettingsValues, val: string) => setV(prev => ({ ...prev, [k]: val }));
  const noticeOn = v.cbt_notice_enabled === '1';
  const adsOn = v.cbt_ads_enabled === '1';

  return (
    <AjaxForm action={`${base}/api/settings`}>{pending => (<>
      {/* ── Notice / announcement bar ── */}
      <div className="admin-card" id="section-announcement">
        <div className="admin-card-header">
          <div>
            <h2>📢 Notice / Announcement Bar</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>A strip shown just below the website header on every public page.</div>
          </div>
        </div>

        <div className="form-group">
          <div className="cbt-check-row">
            <label>
              <input type="checkbox" name="cbt_notice_enabled" checked={noticeOn} onChange={e => set('cbt_notice_enabled', e.target.checked ? '1' : '0')} />
              Show notice bar on website
            </label>
            <span className={`cbt-toggle-pill ${noticeOn ? 'on' : 'off'}`} style={{ cursor: 'default' }}>{noticeOn ? '● ON' : '○ OFF'}</span>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cbt_notice_text">Notice Text ({v.cbt_notice_text.length}/250)</label>
          <input id="cbt_notice_text" name="cbt_notice_text" className="form-control" maxLength={250} value={v.cbt_notice_text}
            onChange={e => set('cbt_notice_text', e.target.value)} placeholder="e.g. 🔥 SSC CGL 2026 Tier-1 Answer Key is out — check your score now!" />
        </div>

        <div className="form-row">
          <div className="form-group" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="cbt_notice_url">Link (optional)</label>
            <input id="cbt_notice_url" name="cbt_notice_url" className="form-control" value={v.cbt_notice_url}
              onChange={e => set('cbt_notice_url', e.target.value)} placeholder="/ssc-cgl-tier-1/answerkey  or  https://t.me/cbtrank" />
            <span className="cbt-form-hint">Clicking the bar opens this link. Leave empty for plain text.</span>
          </div>
          <div className="form-group">
            <label htmlFor="cbt_notice_bg">Background</label>
            <input id="cbt_notice_bg" name="cbt_notice_bg" type="color" className="form-control" style={{ height: 42, padding: 4 }}
              value={v.cbt_notice_bg} onChange={e => set('cbt_notice_bg', e.target.value)} />
          </div>
          <div className="form-group">
            <label htmlFor="cbt_notice_color">Text Colour</label>
            <input id="cbt_notice_color" name="cbt_notice_color" type="color" className="form-control" style={{ height: 42, padding: 4 }}
              value={v.cbt_notice_color} onChange={e => set('cbt_notice_color', e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label>Live Preview</label>
          <div style={{ background: v.cbt_notice_bg, color: v.cbt_notice_color, padding: '9px 14px', borderRadius: 8, fontWeight: 600, fontSize: 14, textAlign: 'center', opacity: noticeOn ? 1 : 0.45 }}>
            {v.cbt_notice_text || 'Your notice text will appear here'}{v.cbt_notice_url ? '  →' : ''}
          </div>
          {!noticeOn && <span className="cbt-form-hint">Preview only — the bar is OFF, so visitors will not see it.</span>}
        </div>
      </div>

      {/* ── Ads master switch ── */}
      <div className="admin-card" id="section-adsense">
        <div className="admin-card-header">
          <div>
            <h2>💰 Google AdSense — Master Switch</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>Emergency on/off for every Google ad on the public website (Auto ads + manual ad units).</div>
          </div>
        </div>
        <div className="form-group">
          <div className="cbt-check-row">
            <label>
              <input type="checkbox" name="cbt_ads_enabled" checked={adsOn} onChange={e => set('cbt_ads_enabled', e.target.checked ? '1' : '0')} />
              Show Google ads on website
            </label>
            <span className={`cbt-toggle-pill ${adsOn ? 'on' : 'off'}`} style={{ cursor: 'default' }}>{adsOn ? '● ADS ON' : '○ ADS OFF'}</span>
          </div>
          {!adsOn && (
            <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', padding: '10px 14px', borderRadius: 6, marginTop: 12, fontWeight: 600, fontSize: 13 }}>
              ⚠️ With ads OFF the website earns no AdSense revenue. Use this only for emergencies (e.g. an AdSense policy issue).
            </div>
          )}
        </div>
      </div>

      <div className="cbt-form-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : '💾 Save Settings'}</button>
        <span style={{ fontSize: 12.5, color: '#64748b' }}>Changes reach visitors within about a minute.</span>
      </div>
    </>)}</AjaxForm>
  );
}
