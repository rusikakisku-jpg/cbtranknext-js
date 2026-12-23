import {
  type BlogDetailLayout,
  type BlogPostMeta,
  normalizeCategoryDetails,
} from '../utils/blogPostMeta';

interface Props {
  layout: BlogDetailLayout;
  title: string;
  category: string;
  meta: BlogPostMeta;
  showOverview?: boolean;
  showSections?: boolean;
}

export default function BlogSarkariSections({
  layout,
  title,
  category,
  meta,
  showOverview = true,
  showSections = true,
}: Props) {
  const dates = meta.important_dates || [];
  const fees = meta.application_fee || [];
  const vacancies = meta.vacancy_details || [];
  const catTable = normalizeCategoryDetails(meta.category_details);
  const age = meta.age_limit;
  const ageCats = age?.categories || [];
  const hasAge = Boolean(age && (age.as_on || age.relaxation || ageCats.length > 0));
  const links = meta.links || [];
  const hasAnyLink = Boolean(
    meta.apply_online_url ||
      meta.notification_pdf ||
      meta.admit_card_url ||
      meta.result_url ||
      meta.official_website_url ||
      links.length > 0
  );

  const catLower = (category || '').toLowerCase();
  const isSyllabus = catLower.includes('syllabus');
  const isAdmit = catLower.includes('admit');
  const isResult = catLower.includes('result') || catLower.includes('answer');

  const datesHeading = isSyllabus
    ? 'Important Exam & Syllabus Dates'
    : isAdmit
    ? 'Important Dates & Exam Schedule'
    : isResult
    ? 'Important Dates & Schedule'
    : 'Important Dates';

  const feeHeading = isSyllabus
    ? 'Application / Download Fee'
    : isAdmit
    ? 'Admit Card / Download Fee'
    : isResult
    ? 'Result / Response Fee'
    : 'Application Fee';

  const renderOverview = Boolean(showOverview && meta.short_desc);
  const renderSections =
    showSections &&
    (dates.length > 0 ||
      fees.length > 0 ||
      hasAge ||
      vacancies.length > 0 ||
      catTable.rows.length > 0 ||
      Boolean(meta.how_to_apply) ||
      hasAnyLink);

  if (!renderOverview && !renderSections) return null;

  return (
    <div className="cbt-sarkari-detail">
      <style>{`
        .cbt-sarkari-detail {
          margin: 18px 0 24px;
          color: #0f172a;
        }
        .cbt-sarkari-summary-box {
          background: linear-gradient(135deg, #f0f9ff 0%, #f8fafc 100%);
          border: 1px solid #bae6fd;
          border-left: 4px solid #0284c7;
          border-radius: 10px;
          padding: 16px 18px;
          margin-bottom: 22px;
        }
        .cbt-sarkari-summary-badge {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #0369a1;
          background: #e0f2fe;
          padding: 3px 9px;
          border-radius: 999px;
          margin-bottom: 8px;
        }
        .cbt-sarkari-short-info {
          background: #fffbeb;
          border: 1px solid #fde68a;
          border-left: 4px solid #d97706;
          border-radius: 8px;
          padding: 14px 16px;
          font-size: 14.5px;
          line-height: 1.65;
          color: #1e293b;
          margin-bottom: 20px;
        }
        .cbt-sarkari-info-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }
        @media (max-width: 720px) {
          .cbt-sarkari-info-grid {
            grid-template-columns: 1fr;
          }
        }
        .cbt-sarkari-card {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          overflow: hidden;
          background: #ffffff;
          box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
        }
        .cbt-sarkari-card-head {
          background: #0b4f6c;
          color: #ffffff;
          font-weight: 800;
          font-size: 15px;
          padding: 10px 14px;
          text-align: center;
        }
        .cbt-sarkari-card-head.red {
          background: #b91c1c;
        }
        .cbt-sarkari-card-head.green {
          background: #047857;
        }
        .cbt-sarkari-card-body {
          padding: 14px 16px;
        }
        .cbt-sarkari-card-body ul {
          margin: 0;
          padding-left: 18px;
          list-style: disc;
        }
        .cbt-sarkari-card-body li {
          margin-bottom: 8px;
          font-size: 14px;
          line-height: 1.55;
          color: #1e293b;
        }
        .cbt-sarkari-card-body li:last-child {
          margin-bottom: 0;
        }
        .cbt-sarkari-val-date {
          color: #b91c1c;
          font-weight: 700;
        }
        .cbt-sarkari-val-fee {
          color: #0b4f6c;
          font-weight: 700;
        }
        .cbt-sarkari-section-title {
          text-align: center;
          margin: 22px 0 10px;
          font-size: 18.5px;
          font-weight: 800;
          color: #b91c1c;
        }
        .cbt-sarkari-section-title.blue {
          color: #1e3a8a;
        }
        .cbt-sarkari-table-wrap {
          width: 100%;
          overflow-x: auto;
          margin-bottom: 22px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          background: #ffffff;
        }
        .cbt-sarkari-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
          margin: 0;
        }
        .cbt-sarkari-table th,
        .cbt-sarkari-table td {
          border: 1px solid #cbd5e1;
          padding: 10px 12px;
          line-height: 1.5;
          vertical-align: middle;
        }
        .cbt-sarkari-table thead th {
          background: #1e3a8a;
          color: #ffffff;
          font-weight: 700;
          text-align: center;
        }
        .cbt-sarkari-table tbody tr:nth-child(even) {
          background: #f8fafc;
        }
        .cbt-sarkari-howto-box {
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 15px 18px;
          font-size: 14px;
          line-height: 1.7;
          color: #1e293b;
          white-space: pre-line;
        }
        .cbt-sarkari-links-banner {
          text-align: center;
          margin: 18px 0 8px;
          color: #b91c1c;
          font-weight: 700;
          font-size: 14.5px;
        }
        .cbt-sarkari-links-heading {
          display: inline-block;
          margin: 0;
          padding: 8px 20px;
          background: #047857;
          color: #ffffff;
          font-size: 17px;
          font-weight: 800;
          border-radius: 8px 8px 0 0;
        }
        .cbt-sarkari-link-btn {
          display: inline-block;
          padding: 5px 14px;
          border-radius: 6px;
          background: #1d4ed8;
          color: #ffffff !important;
          font-weight: 700;
          font-size: 13px;
          text-decoration: none;
        }
        .cbt-sarkari-link-btn:hover {
          background: #1e40af;
        }
      `}</style>

      {/* Short Overview */}
      {renderOverview &&
        (layout === 'blog_2col' ? (
          <div className="cbt-sarkari-summary-box">
            <div className="cbt-sarkari-summary-badge">{category || 'Exam'} Overview</div>
            <p style={{ margin: 0, lineHeight: 1.65 }}>{meta.short_desc}</p>
          </div>
        ) : (
          <div className="cbt-sarkari-short-info">{meta.short_desc}</div>
        ))}

      {/* Important Dates & Application Fee */}
      {renderSections && (dates.length > 0 || fees.length > 0) && (
        <div
          className="cbt-sarkari-info-grid"
          style={
            dates.length === 0 || fees.length === 0
              ? { gridTemplateColumns: '1fr' }
              : undefined
          }
        >
          {dates.length > 0 && (
            <div className="cbt-sarkari-card" id="dates">
              <div className="cbt-sarkari-card-head">{datesHeading}</div>
              <div className="cbt-sarkari-card-body">
                <ul>
                  {dates.map((item, i) => (
                    <li key={i}>
                      <span>{item.event}: </span>
                      <span className="cbt-sarkari-val-date">{item.date}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {fees.length > 0 && (
            <div className="cbt-sarkari-card" id="fees">
              <div className="cbt-sarkari-card-head red">{feeHeading}</div>
              <div className="cbt-sarkari-card-body">
                <ul>
                  {fees.map((item, i) => (
                    <li key={i}>
                      <span>{item.category}: </span>
                      <span className="cbt-sarkari-val-fee">{item.fee}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Age Limit Details */}
      {renderSections && hasAge && age && (
        <div className="cbt-sarkari-card" style={{ marginBottom: 22 }} id="agelimit">
          <div className="cbt-sarkari-card-head green">
            Age Limit Details {age.as_on ? `(as on ${age.as_on})` : ''}
          </div>
          <div className="cbt-sarkari-card-body">
            <ul>
              {ageCats.map((item, i) => {
                const parts: string[] = [];
                if (item.min_age) parts.push(`Min: ${item.min_age}`);
                if (item.max_age) parts.push(`Max: ${item.max_age}`);
                return (
                  <li key={i}>
                    <span>{item.category}: </span>
                    <strong>{parts.join(' | ')}</strong>
                  </li>
                );
              })}
              {age.relaxation && (
                <li>
                  <span>Age Relaxation: </span>
                  <strong>{age.relaxation}</strong>
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* Vacancy Details Table */}
      {renderSections && vacancies.length > 0 && (
        <div id="vacancies">
          <h2 className="cbt-sarkari-section-title">
            {isSyllabus
              ? 'Selection Process & Exam Pattern Details'
              : isAdmit
              ? 'Exam Scheme & Selection Details'
              : isResult
              ? 'Result & Post Overview'
              : `Vacancy Details${meta.total_vacancy ? ` : ${meta.total_vacancy}` : ''}`}
          </h2>
          <div className="cbt-sarkari-table-wrap">
            <table className="cbt-sarkari-table">
              <thead>
                <tr>
                  <th style={{ width: '30%' }}>
                    {isSyllabus ? 'Exam Stage / Paper' : isAdmit ? 'Post / Exam Stage' : 'Post Name'}
                  </th>
                  <th style={{ width: '20%' }}>
                    {isSyllabus ? 'Pattern & Duration' : isAdmit ? 'Exam Pattern' : 'Total Post'}
                  </th>
                  <th style={{ width: '50%' }}>
                    {isSyllabus
                      ? 'Syllabus & Subject Scheme'
                      : isAdmit
                      ? 'Eligibility & Selection Criteria'
                      : 'Eligibility Criteria'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {vacancies.map((v, i) => (
                  <tr key={i}>
                    <td>
                      <strong>{v.post_name || '-'}</strong>
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: '#1d4ed8' }}>
                      {v.total_post || '-'}
                    </td>
                    <td>{v.eligibility || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Category-Wise Vacancy Distribution Table */}
      {renderSections && catTable.rows.length > 0 && (
        <div>
          <h3 className="cbt-sarkari-section-title blue">
            {isSyllabus ? 'Category-Wise Minimum Qualifying Marks Standards' : 'Category Wise Vacancy Details'}
          </h3>
          <div className="cbt-sarkari-table-wrap">
            <table className="cbt-sarkari-table">
              <thead>
                <tr>
                  {catTable.columns.map((col, ci) => (
                    <th key={ci}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {catTable.rows.map((row, ri) => (
                  <tr key={ri}>
                    {catTable.columns.map((col, ci) => {
                      const val = row[ci] || '-';
                      const isFirst = ci === 0;
                      const isTotal =
                        ci === catTable.columns.length - 1 && /total|standard/i.test(col);
                      return (
                        <td
                          key={ci}
                          style={{
                            textAlign: isFirst ? 'left' : 'center',
                            fontWeight: isFirst || isTotal ? 700 : 400,
                            color: isTotal ? '#b91c1c' : undefined,
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* How to Apply Box */}
      {renderSections && meta.how_to_apply && (
        <div id="howto" style={{ marginBottom: 22 }}>
          <h3 style={{ color: '#b91c1c', fontSize: 17, fontWeight: 800, marginBottom: 8 }}>
            {isSyllabus
              ? `How to Check & Download ${title}:`
              : isAdmit
              ? `How to Download ${title}:`
              : isResult
              ? `How to Check ${title}:`
              : `How to Fill ${title} Online Form:`}
          </h3>
          <div className="cbt-sarkari-howto-box">{meta.how_to_apply}</div>
        </div>
      )}

      {/* Some Useful Important Links */}
      {renderSections && hasAnyLink && (
        <div id="links">
          <div className="cbt-sarkari-links-banner">
            {isSyllabus
              ? 'Candidates Can Download the Complete Syllabus & Exam Pattern PDF Below'
              : isAdmit
              ? 'Candidates Can Download Admit Card / Hall Ticket from the Links Below'
              : isResult
              ? 'Candidates Can Check Result / Notification Details from the Links Below'
              : 'Interested Candidates Can Read the Full Notification Before Applying Online'}
          </div>
          <div style={{ textAlign: 'center' }}>
            <h2 className="cbt-sarkari-links-heading">Some Useful Important Links</h2>
          </div>
          <div className="cbt-sarkari-table-wrap" style={{ borderTopLeftRadius: 8, borderTopRightRadius: 8 }}>
            <table className="cbt-sarkari-table">
              <tbody>
                {meta.apply_online_url && (
                  <tr>
                    <td style={{ fontWeight: 700, color: '#047857' }}>Apply Online</td>
                    <td style={{ textAlign: 'center' }}>
                      <a
                        href={meta.apply_online_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cbt-sarkari-link-btn"
                      >
                        Click Here
                      </a>
                    </td>
                  </tr>
                )}
                {meta.notification_pdf && (
                  <tr>
                    <td style={{ fontWeight: 700, color: '#b91c1c' }}>Download Notification (PDF)</td>
                    <td style={{ textAlign: 'center' }}>
                      <a
                        href={meta.notification_pdf}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cbt-sarkari-link-btn"
                      >
                        Click Here
                      </a>
                    </td>
                  </tr>
                )}
                {meta.admit_card_url && (
                  <tr>
                    <td style={{ fontWeight: 700, color: '#1d4ed8' }}>Download Admit Card</td>
                    <td style={{ textAlign: 'center' }}>
                      <a
                        href={meta.admit_card_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cbt-sarkari-link-btn"
                      >
                        Click Here
                      </a>
                    </td>
                  </tr>
                )}
                {meta.result_url && (
                  <tr>
                    <td style={{ fontWeight: 700, color: '#1d4ed8' }}>Download Result</td>
                    <td style={{ textAlign: 'center' }}>
                      <a
                        href={meta.result_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cbt-sarkari-link-btn"
                      >
                        Click Here
                      </a>
                    </td>
                  </tr>
                )}
                {links.map((link, i) => (
                  <tr key={i}>
                    <td style={{ fontWeight: 700 }}>{link.label}</td>
                    <td style={{ textAlign: 'center' }}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cbt-sarkari-link-btn"
                      >
                        {link.btn_text || 'Click Here'}
                      </a>
                    </td>
                  </tr>
                ))}
                {meta.official_website_url && (
                  <tr>
                    <td style={{ fontWeight: 700 }}>Official Website</td>
                    <td style={{ textAlign: 'center' }}>
                      <a
                        href={meta.official_website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cbt-sarkari-link-btn"
                      >
                        Click Here
                      </a>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
