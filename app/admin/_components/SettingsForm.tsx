'use client';
/** Live website settings form (admin-card look of odishaaspirants settings.ejs). */
import { useState } from 'react';
import AjaxForm from './AjaxForm';

export interface SettingsValues {
  cbt_ads_enabled: string;
  cbt_typing_ads_enabled?: string;
  cbt_site_ads_master?: string;
  cbt_results_ads_enabled?: string;
}

export default function SettingsForm({ values, base }: { values: SettingsValues; base: string }) {
  const [v, setV] = useState({
    cbt_ads_enabled: values.cbt_ads_enabled === '0' ? '0' : '1',
    cbt_typing_ads_enabled: values.cbt_typing_ads_enabled === '1' ? '1' : '0',
    cbt_site_ads_master: values.cbt_site_ads_master === '0' ? '0' : '1',
    cbt_results_ads_enabled: values.cbt_results_ads_enabled === '0' ? '0' : '1',
  });
  const adsOn = v.cbt_ads_enabled === '1';
  const typingAdsOn = v.cbt_typing_ads_enabled === '1';
  const masterOn = v.cbt_site_ads_master === '1';
  const resultsAdsOn = v.cbt_results_ads_enabled === '1';

  return (
    <AjaxForm action={`${base}/api/settings`}>{pending => (<>
      {/* tells the API this form has the master + results switches (see api/settings/route.ts) */}
      <input type="hidden" name="cbt_ads_form_v2" value="1" />

      {/* ── Full website master switch ── */}
      <div className="admin-card" id="section-ads-master">
        <div className="admin-card-header">
          <div>
            <h2>🌐 Full Website Ads — Master Switch</h2>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              One switch for the whole website. OFF = no Google ads anywhere (main pages, /results and /typing).
              ON = each section below follows its own switch.
            </div>
          </div>
        </div>
        <div className="form-group">
          <div className="cbt-check-row">
            <label>
              <input
                type="checkbox"
                name="cbt_site_ads_master"
                checked={masterOn}
                onChange={e => setV(prev => ({ ...prev, cbt_site_ads_master: e.target.checked ? '1' : '0' }))}
              />
              Show Google ads on the website (all sections)
            </label>
            <span className={`cbt-toggle-pill ${masterOn ? 'on' : 'off'}`} style={{ cursor: 'default' }}>
              {masterOn ? '● ALL ADS ENABLED' : '○ ALL ADS OFF'}
            </span>
          </div>
          {!masterOn && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b', padding: '10px 14px', borderRadius: 6, marginTop: 10, fontWeight: 600, fontSize: 13 }}>
              ⛔ Master switch is OFF — Google ads are hidden on EVERY page, whatever the section switches below say.
            </div>
          )}
        </div>
      </div>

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
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 8 }}>
            Covers every main CBTRank page except <code>/results</code> and <code>/typing</code>, which have their own switches below.
          </div>

          <div className="cbt-check-row" style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
            <label>
              <input
                type="checkbox"
                name="cbt_results_ads_enabled"
                checked={resultsAdsOn}
                onChange={e => setV(prev => ({ ...prev, cbt_results_ads_enabled: e.target.checked ? '1' : '0' }))}
              />
              Results (/results) — Show Google ads on result pages
            </label>
            <span className={`cbt-toggle-pill ${resultsAdsOn ? 'on' : 'off'}`} style={{ cursor: 'default' }}>
              {resultsAdsOn ? '● RESULTS ADS ON' : '○ RESULTS ADS OFF'}
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 8 }}>
            Covers <code>/results</code>, the state lists and every exam result page (search + PDF view).
          </div>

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
