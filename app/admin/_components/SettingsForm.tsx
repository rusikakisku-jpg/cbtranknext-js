'use client';
/** Live website settings form (admin-card look of odishaaspirants settings.ejs). */
import { useState } from 'react';
import AjaxForm from './AjaxForm';

export interface SettingsValues {
  cbt_ads_enabled: string;
  cbt_typing_ads_enabled?: string;
}

export default function SettingsForm({ values, base }: { values: SettingsValues; base: string }) {
  const [v, setV] = useState({
    cbt_ads_enabled: values.cbt_ads_enabled === '0' ? '0' : '1',
    cbt_typing_ads_enabled: values.cbt_typing_ads_enabled === '1' ? '1' : '0',
  });
  const adsOn = v.cbt_ads_enabled === '1';
  const typingAdsOn = v.cbt_typing_ads_enabled === '1';

  return (
    <AjaxForm action={`${base}/api/settings`}>{pending => (<>
      {/* ── Ads master switch ── */}
      <div className="admin-card" id="section-adsense">
        <div className="admin-card-header">
          <div>
            <h2>💰 Google AdSense — Website Switches</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Independently enable or disable Google ads on the main CBTRank website and the standalone /typing website.
            </div>
          </div>
        </div>

        <div className="form-group">
          <div className="cbt-check-row">
            <label>
              <input
                type="checkbox"
                name="cbt_ads_enabled"
                checked={adsOn}
                onChange={e => setV(prev => ({ ...prev, cbt_ads_enabled: e.target.checked ? '1' : '0' }))}
              />
              CBTRank — Show Google ads on main website
            </label>
            <span className={`cbt-toggle-pill ${adsOn ? 'on' : 'off'}`} style={{ cursor: 'default' }}>
              {adsOn ? '● CBTRANK ADS ON' : '○ CBTRANK ADS OFF'}
            </span>
          </div>
          {!adsOn && (
            <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', padding: '10px 14px', borderRadius: 6, marginTop: 10, fontWeight: 600, fontSize: 13 }}>
              ⚠️ Main CBTRank Google ads are OFF. Use this only when you want ads hidden across main CBTRank pages.
            </div>
          )}

          <div className="cbt-check-row" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
            <label>
              <input
                type="checkbox"
                name="cbt_typing_ads_enabled"
                checked={typingAdsOn}
                onChange={e => setV(prev => ({ ...prev, cbt_typing_ads_enabled: e.target.checked ? '1' : '0' }))}
              />
              Typing (/typing) — Enable Google ads for Free users
            </label>
            <span className={`cbt-toggle-pill ${typingAdsOn ? 'on' : 'off'}`} style={{ cursor: 'default' }}>
              {typingAdsOn ? '● TYPING ADS ON' : '○ TYPING ADS OFF'}
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 8 }}>
            When checked, ads appear only for Free tier visitors on <code>/typing</code>; Paid / Pro Pass users never see ads. Unchecked keeps <code>/typing</code> completely ad-free.
          </div>
        </div>
      </div>

      <div className="cbt-form-actions" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : '💾 Save Settings'}</button>
        <span style={{ fontSize: 12.5, color: '#64748b' }}>Changes reach visitors within about a minute.</span>
      </div>
    </>)}</AjaxForm>
  );
}
