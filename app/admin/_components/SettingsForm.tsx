'use client';
/** Live website settings form (admin-card look of odishaaspirants settings.ejs). */
import { useState } from 'react';
import AjaxForm from './AjaxForm';

export interface SettingsValues {
  cbt_ads_enabled: string;
}

export default function SettingsForm({ values, base }: { values: SettingsValues; base: string }) {
  const [v, setV] = useState(values);
  const adsOn = v.cbt_ads_enabled === '1';

  return (
    <AjaxForm action={`${base}/api/settings`}>{pending => (<>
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
              <input type="checkbox" name="cbt_ads_enabled" checked={adsOn} onChange={e => setV({ cbt_ads_enabled: e.target.checked ? '1' : '0' })} />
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
