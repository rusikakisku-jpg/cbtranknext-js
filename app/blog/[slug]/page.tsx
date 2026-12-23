export const runtime = 'edge';

import type { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import { notFound } from 'next/navigation';
import { fetchBlogsFromCloudflareD1, fetchBlogBySlug } from '../../data/blogs';
import BlogViewTracker from '../../components/BlogViewTracker';
import AdSlot from '../../components/AdSlot';
import BlogSarkariSections from '../../components/BlogSarkariSections';
import { defaultBlogPostMeta, extractBlogPostMeta, normalizeCategoryDetails } from '../../utils/blogPostMeta';

interface PageProps {
  params: Promise<{ slug: string }>;
}

function toIsoDate(dateStr?: string): string {
  if (!dateStr) return new Date('2025-01-01').toISOString();
  const parsed = Date.parse(dateStr);
  return !isNaN(parsed) ? new Date(parsed).toISOString() : new Date('2025-01-01').toISOString();
}

/** Splits long article HTML cleanly at a top-level heading/paragraph boundary near the midpoint. */
function splitHtmlAtMiddle(html: string): [string, string] | null {
  if (!html || html.length < 800) return null;
  const minPos = Math.floor(html.length * 0.3);
  const maxPos = Math.floor(html.length * 0.75);
  const target = Math.floor(html.length * 0.5);

  const candidates: number[] = [];
  const tagRegex = /<\/?(table|ul|ol|blockquote|pre|h2|h3|p)\b[^>]*>/gi;
  let nestDepth = 0;
  let m: RegExpExecArray | null;

  while ((m = tagRegex.exec(html)) !== null) {
    const full = m[0];
    const tag = m[1].toLowerCase();
    const isClose = full.startsWith('</');
    const isSelfClose = full.endsWith('/>');

    if (tag === 'table' || tag === 'ul' || tag === 'ol' || tag === 'blockquote' || tag === 'pre') {
      if (!isClose && !isSelfClose) nestDepth++;
      else if (isClose && nestDepth > 0) nestDepth--;
      continue;
    }

    if (nestDepth === 0) {
      if ((tag === 'h2' || tag === 'h3') && !isClose) {
        if (m.index >= minPos && m.index <= maxPos) candidates.push(m.index);
      } else if (tag === 'p' && isClose) {
        const after = m.index + full.length;
        if (after >= minPos && after <= maxPos) candidates.push(after);
      }
    }
  }

  if (candidates.length === 0) return null;
  let best = candidates[0];
  let bestDist = Math.abs(best - target);
  for (const pos of candidates) {
    const d = Math.abs(pos - target);
    if (d < bestDist) {
      best = pos;
      bestDist = d;
    }
  }

  const head = html.slice(0, best).trim();
  const tail = html.slice(best).trim();
  if (!head || !tail) return null;
  return [head, tail];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const allPosts = await fetchBlogsFromCloudflareD1();
  let post = allPosts.find(p => p.slug === slug);
  if (!post) {
    post = (await fetchBlogBySlug(slug)) || undefined;
  }

  if (!post) {
    return {
      title: 'Article Not Found | CBT RANK',
    };
  }

  const canonicalUrl = `https://cbtrank.com/blog/${slug}`;
  const coverUrl = post.coverImage
    ? (post.coverImage.startsWith('http') ? post.coverImage : `https://upload.cbtrank.com/${post.coverImage.replace(/^\/+/, '')}`)
    : 'https://upload.cbtrank.com/logo.png';

  return {
    title: `${post.title} | CBT RANK Blog`,
    description: post.excerpt,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: canonicalUrl,
      type: 'article',
      siteName: 'CBT RANK',
      publishedTime: toIsoDate(post.date),
      authors: [post.author_name || 'Team CBTRANK'],
      images: [
        {
          url: coverUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [coverUrl],
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  let resolvedParams = { slug: '' };
  try {
    resolvedParams = await Promise.resolve(params);
  } catch (e) {}

  const slug = resolvedParams.slug;
  const allPosts = await fetchBlogsFromCloudflareD1();
  let post = allPosts.find(p => p.slug === slug);
  if (!post) {
    post = (await fetchBlogBySlug(slug)) || undefined;
  }

  if (!post) {
    notFound();
  }

  const recentPosts = allPosts.length > 0 ? allPosts.slice(0, 5) : (post ? [post] : []);
  const popularPosts = allPosts.length > 0 ? [...allPosts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5) : (post ? [post] : []);

  const sourcePosts = allPosts.length > 0 ? allPosts : (post ? [post] : []);
  const categories = Array.from(new Set(sourcePosts.map(p => p.category || 'Exam Analysis'))).map(cat => ({
    category: cat,
    count: sourcePosts.filter(p => (p.category || 'Exam Analysis') === cat).length,
  }));

  const isHtmlString = typeof post.content === 'string';
  const extracted = isHtmlString
    ? extractBlogPostMeta(post.content as string)
    : { cleanHtml: '', meta: defaultBlogPostMeta() };
  const cleanHtml = extracted.cleanHtml;
  const postMeta = extracted.meta;
  const isClassicMode = postMeta.layout === 'classic';
  const postDisplayDate = postMeta.post_date || (post.date ? post.date.split(' ')[0] : 'Recent');

  const coverUrl = post.coverImage
    ? (post.coverImage.startsWith('http') ? post.coverImage : `https://upload.cbtrank.com/${post.coverImage.replace(/^\/+/, '')}`)
    : 'https://upload.cbtrank.com/logo.png';

  const currentUrl = `https://cbtrank.com/blog/${post.slug}`;

  // 1. BlogPosting Schema (Google Rich Results / Google Discover)
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    'headline': post.title,
    'description': post.excerpt,
    'image': coverUrl,
    'datePublished': toIsoDate(post.date),
    'dateModified': toIsoDate(post.date),
    'author': {
      '@type': 'Person',
      'name': post.author_name || 'Team CBTRANK',
    },
    'publisher': {
      '@type': 'Organization',
      'name': 'CBT RANK',
      'logo': {
        '@type': 'ImageObject',
        'url': 'https://upload.cbtrank.com/logo.png',
      },
    },
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': currentUrl,
    },
  };

  // 2. BreadcrumbList Schema
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': 'https://cbtrank.com',
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Blog',
        'item': 'https://cbtrank.com/blog',
      },
      {
        '@type': 'ListItem',
        'position': 3,
        'name': post.title,
        'item': currentUrl,
      },
    ],
  };

  const htmlParts = isHtmlString && cleanHtml ? splitHtmlAtMiddle(cleanHtml) : null;
  const jsonSections = !isHtmlString && Array.isArray(post.content)
    ? (post.content as Array<{ heading?: string; paragraph: string }>)
    : [];
  const midSectionIndex = jsonSections.length >= 3 ? Math.floor(jsonSections.length / 2) - 1 : -1;
  const relatedPosts = recentPosts.filter(p => p.slug !== post.slug).slice(0, 5);

  // Clean 2-mode separation matching odishaaspirants:
  // - Mode 1 (classic): Sarkari structured sections ONLY (fallback to rich article only if no Sarkari body sections exist).
  // - Mode 2 (blog_2col): Rich editorial article ONLY (fallback to Sarkari structured sections only if no rich article exists).
  const hasRichArticle = isHtmlString ? cleanHtml.trim().length > 0 : jsonSections.length > 0;
  const hasSarkariBodySections = Boolean(
    postMeta.notification_pdf ||
      postMeta.admit_card_url ||
      postMeta.result_url ||
      postMeta.how_to_apply ||
      postMeta.apply_online_url ||
      postMeta.official_website_url ||
      (postMeta.important_dates && postMeta.important_dates.length > 0) ||
      (postMeta.application_fee && postMeta.application_fee.length > 0) ||
      (postMeta.vacancy_details && postMeta.vacancy_details.length > 0) ||
      normalizeCategoryDetails(postMeta.category_details).rows.length > 0 ||
      Boolean(
        postMeta.age_limit &&
          (postMeta.age_limit.as_on ||
            postMeta.age_limit.relaxation ||
            (postMeta.age_limit.categories && postMeta.age_limit.categories.length > 0))
      ) ||
      (postMeta.links && postMeta.links.length > 0)
  );
  const showSarkariSections = isClassicMode ? hasSarkariBodySections : !hasRichArticle;
  const showRichArticle = isClassicMode ? (!hasSarkariBodySections && hasRichArticle) : hasRichArticle;

  return (
    <main style={{ minHeight: '80vh', padding: '12px 0 36px' }}>
      <style>{`
        .cbt-adslot.cbt-adslot-blog-mid {
          margin: 24px 0 !important;
          padding: 0 !important;
          width: 100%;
        }
        .cbt-adslot.cbt-adslot-blog-sidebar-top,
        .cbt-adslot.cbt-adslot-blog-sticky {
          margin: 0 !important;
          padding: 0 !important;
          width: 100%;
        }
        @media only screen and (min-width: 960px) {
          .blog-sidebar-sticky {
            position: sticky;
            top: 84px;
          }
          .cbt-adslot.cbt-adslot-blog-sticky .cbt-adslot-box {
            min-height: 600px;
          }
        }
        .cbt-classic-container {
          max-width: 960px;
          margin: 0 auto;
          padding: 0 14px;
        }
        .cbt-classic-card {
          background: #ffffff;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          padding: 24px 26px;
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05);
        }
        @media (max-width: 640px) {
          .cbt-classic-card {
            padding: 16px 14px;
          }
        }
        .cbt-classic-breadcrumb {
          font-size: 13px;
          color: #64748b;
          margin-bottom: 12px;
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          align-items: center;
        }
        .cbt-classic-breadcrumb a {
          color: #0369a1;
          text-decoration: none;
          font-weight: 600;
        }
        .cbt-classic-title {
          font-size: clamp(22px, 3vw, 28px);
          font-weight: 800;
          color: #b91c1c;
          margin: 0 0 8px 0;
          line-height: 1.3;
        }
        .cbt-classic-meta-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 10px 18px;
          align-items: center;
          padding: 10px 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 13.5px;
          margin-bottom: 16px;
        }
        .cbt-classic-social-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 18px;
        }
        .cbt-classic-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 14px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 700;
          color: #ffffff;
          text-decoration: none;
        }
        .cbt-classic-related {
          margin-top: 26px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          overflow: hidden;
        }
        .cbt-classic-related-head {
          background: #0b4f6c;
          color: #ffffff;
          font-weight: 800;
          font-size: 15px;
          padding: 10px 16px;
        }
        .cbt-classic-related ul {
          margin: 0;
          padding: 10px 18px;
          list-style: disc;
        }
        .cbt-classic-related li {
          margin: 7px 0;
          font-size: 14px;
        }
        .cbt-classic-related a {
          color: #1d4ed8;
          font-weight: 600;
          text-decoration: none;
        }
        .cbt-classic-related a:hover {
          text-decoration: underline;
        }
      `}</style>
      <BlogViewTracker slug={post.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {isClassicMode ? (
        <div className="cbt-classic-container">
          <article className="cbt-classic-card">
            <nav className="cbt-classic-breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span>/</span>
              <Link href="/blog">Blog</Link>
              {post.category && (
                <>
                  <span>/</span>
                  <Link href={`/blog?q=${encodeURIComponent(post.category)}`}>{post.category}</Link>
                </>
              )}
              <span>/</span>
              <span style={{ color: '#0f172a', fontWeight: 600 }}>{post.title}</span>
            </nav>

            <h1 className="cbt-classic-title">{post.title}</h1>

            <div className="cbt-classic-meta-strip">
              {postMeta.department && (
                <span>
                  <strong style={{ color: '#0b4f6c' }}>Board / Dept:</strong> {postMeta.department}
                </span>
              )}
              <span>
                <strong style={{ color: '#b91c1c' }}>Post Date / Update:</strong> {postDisplayDate}
              </span>
              {postMeta.last_date && (
                <span>
                  <strong style={{ color: '#b91c1c' }}>Last Date:</strong> {postMeta.last_date}
                </span>
              )}
              {postMeta.total_vacancy && (
                <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 4, fontWeight: 700 }}>
                  {postMeta.total_vacancy}
                </span>
              )}
              <span style={{ color: '#64748b' }}>By {post.author_name || 'Mangal'}</span>
            </div>

            <div className="cbt-classic-social-row">
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title} - ${currentUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cbt-classic-pill"
                style={{ background: '#16a34a' }}
              >
                Share on WhatsApp
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(post.title)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cbt-classic-pill"
                style={{ background: '#0284c7' }}
              >
                Share on Telegram
              </a>
              <Link href="/answerkey" className="cbt-classic-pill" style={{ background: '#0b4f6c' }}>
                Rank &amp; Score Calculator &rarr;
              </Link>
            </div>

            {post.coverImage && (
              <div style={{ marginBottom: 18, textAlign: 'center' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverUrl}
                  alt={post.title}
                  loading="lazy"
                  style={{ maxWidth: '100%', height: 'auto', maxHeight: 420, borderRadius: 8, border: '1px solid #e2e8f0', objectFit: 'cover' }}
                />
              </div>
            )}

            {/* Google AdSense manual ad (top of article) */}
            <AdSlot placement="blog_top" />

            {/* Classic Sarkari Structured Sections (never mixed with rich article body) */}
            <BlogSarkariSections
              layout="classic"
              title={post.title}
              category={post.category || 'Exam Analysis'}
              meta={postMeta}
              showOverview={Boolean(postMeta.short_desc)}
              showSections={showSarkariSections}
            />

            {/* Fallback Rich Article (ONLY when Classic post has zero Sarkari body sections) */}
            {showRichArticle && (
              <div className="article-body article-content" style={{ marginTop: 18 }}>
                {isHtmlString ? (
                  htmlParts ? (
                    <>
                      <div dangerouslySetInnerHTML={{ __html: htmlParts[0] }} />
                      <AdSlot placement="blog_mid_content" className="cbt-adslot-blog-mid" />
                      <div dangerouslySetInnerHTML={{ __html: htmlParts[1] }} />
                    </>
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: cleanHtml }} />
                  )
                ) : (
                  jsonSections.map((sec, i) => (
                    <Fragment key={i}>
                      <section style={{ marginBottom: '20px' }}>
                        {sec.heading && <h2>{sec.heading}</h2>}
                        <p>{sec.paragraph}</p>
                      </section>
                      {i === midSectionIndex && (
                        <AdSlot placement="blog_mid_content" className="cbt-adslot-blog-mid" />
                      )}
                    </Fragment>
                  ))
                )}
              </div>
            )}

            {/* Google AdSense manual ad (after article content) */}
            <AdSlot placement="blog_after_content" />

            {/* Answer Key CTA Box */}
            <div style={{ marginTop: '26px', padding: '18px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111111', marginBottom: '6px' }}>
                Check Your Answer Key Marks &amp; Rank
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '12px' }}>
                Calculate your raw score, normalized rank, and shift statistics instantly.
              </p>
              <Link href="/answerkey" className="btn-cta" style={{ display: 'inline-flex', padding: '10px 22px', fontSize: '0.88rem' }}>
                Open Calculator &rarr;
              </Link>
            </div>

            {relatedPosts.length > 0 && (
              <div className="cbt-classic-related">
                <div className="cbt-classic-related-head">Related Exam Updates &amp; Articles</div>
                <ul>
                  {relatedPosts.map(p => (
                    <li key={p.slug}>
                      <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        </div>
      ) : (
      <div className="blog-main-container">
        <div className="blog-layout">
          
          {/* Main Article Content Area */}
          <div className="content-area">
            <article className="article-wrap">
              
              {/* Breadcrumb (matching odishaaspirants 2-Column Blog mode) */}
              <nav className="cbt-classic-breadcrumb" aria-label="Breadcrumb">
                <Link href="/">Home</Link>
                <span>&raquo;</span>
                <Link href="/blog">Blog</Link>
                {post.category && (
                  <>
                    <span>&raquo;</span>
                    <Link href={`/blog?q=${encodeURIComponent(post.category)}`}>{post.category}</Link>
                  </>
                )}
                <span>&raquo;</span>
                <span style={{ color: '#0f172a', fontWeight: 600 }}>{post.title}</span>
              </nav>

              {/* Header */}
              <header className="article-header">
                <div className="article-cats">
                  <Link
                    href={`/blog?q=${encodeURIComponent(post.category || '')}`}
                    className="article-cat-tag"
                  >
                    {post.category || 'Exam Analysis'}
                  </Link>
                </div>

                <h1 className="article-title">
                  {post.title}
                </h1>

                <div className="article-meta">
                  <span className="byline">by {post.author_name || 'Mangal'}</span>
                  {postMeta.department && (
                    <span className="byline">{postMeta.department}</span>
                  )}
                  {postMeta.total_vacancy && (
                    <span className="byline">{postMeta.total_vacancy}</span>
                  )}
                  <span className="posted-on" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                      <line x1="16" y1="2" x2="16" y2="6"/>
                      <line x1="8" y1="2" x2="8" y2="6"/>
                      <line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>{' '}
                    {postDisplayDate}
                  </span>
                </div>

                {/* Cover Image */}
                {post.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt={post.title}
                    className="article-cover"
                    loading="lazy"
                  />
                )}
              </header>

              {/* Google AdSense manual ad (top of article) */}
              <AdSlot placement="blog_top" />

              {/* 2-Column Overview / Fallback Sarkari Sections (never mixed with rich article body) */}
              <BlogSarkariSections
                layout="blog_2col"
                title={post.title}
                category={post.category || 'Exam Analysis'}
                meta={postMeta}
                showOverview={Boolean(postMeta.short_desc)}
                showSections={showSarkariSections}
              />

              {/* Article Body (Shown in 2-Column Blog mode) */}
              {showRichArticle && (
                <div className="article-body article-content">
                  {isHtmlString ? (
                    htmlParts ? (
                      <>
                        <div dangerouslySetInnerHTML={{ __html: htmlParts[0] }} />
                        <AdSlot placement="blog_mid_content" className="cbt-adslot-blog-mid" />
                        <div dangerouslySetInnerHTML={{ __html: htmlParts[1] }} />
                      </>
                    ) : (
                      cleanHtml ? <div dangerouslySetInnerHTML={{ __html: cleanHtml }} /> : null
                    )
                  ) : (
                    jsonSections.map((sec, i) => (
                      <Fragment key={i}>
                        <section style={{ marginBottom: '20px' }}>
                          {sec.heading && (
                            <h2>
                              {sec.heading}
                            </h2>
                          )}
                          <p>
                            {sec.paragraph}
                          </p>
                        </section>
                        {i === midSectionIndex && (
                          <AdSlot placement="blog_mid_content" className="cbt-adslot-blog-mid" />
                        )}
                      </Fragment>
                    ))
                  )}
                </div>
              )}

              {/* Google AdSense manual ad (after article content) */}
              <AdSlot placement="blog_after_content" />

              {/* Share Bar */}
              <div className="share-bar">
                <span className="share-label">Share:</span>
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title} - ${currentUrl}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="share-btn share-wa"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(post.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="share-btn share-tg"
                >
                  Telegram
                </a>
              </div>

              {/* Answer Key CTA Box */}
              <div style={{ marginTop: '32px', padding: '20px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111111', marginBottom: '6px' }}>
                  Check Your Answer Key Marks &amp; Rank
                </h3>
                <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '14px' }}>
                  Calculate your raw score, normalized rank, and shift statistics instantly.
                </p>
                <Link href="/answerkey" className="btn-cta" style={{ display: 'inline-flex', padding: '10px 22px', fontSize: '0.88rem' }}>
                  Open Calculator &rarr;
                </Link>
              </div>

              {/* Related Posts (matching odishaaspirants 2-Column Blog mode) */}
              {relatedPosts.length > 0 && (
                <div style={{ marginTop: '28px', borderTop: '1px solid #e2e8f0', paddingTop: '18px' }}>
                  <h3 style={{ color: '#0f172a', fontSize: '16.5px', fontWeight: 800, marginBottom: '12px' }}>
                    More {post.category || 'Exam'} Updates
                  </h3>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {relatedPosts.map(p => (
                      <li
                        key={p.slug}
                        style={{
                          padding: '9px 12px',
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '6px',
                        }}
                      >
                        <Link
                          href={`/blog/${p.slug}`}
                          style={{ fontWeight: 700, color: '#1d4ed8', fontSize: '13.5px', textDecoration: 'none' }}
                        >
                          {p.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            </article>
          </div>

          {/* Sidebar */}
          <aside className="sidebar">
            
            {/* Answer Key Calculator Button Widget */}
            <div className="widget widget-calc">
              <Link
                href="/answerkey"
                className="calc-btn-link"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '14px 20px',
                  background: 'linear-gradient(135deg, #0066ff 0%, #0044cc 100%)',
                  color: '#ffffff',
                  fontSize: '0.95rem',
                  fontWeight: 700,
                  borderRadius: '8px',
                  textDecoration: 'none',
                  boxShadow: '0 4px 12px rgba(0, 102, 255, 0.25)',
                  transition: 'all 0.2s ease',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="2" width="16" height="20" rx="2"/>
                  <line x1="8" y1="6" x2="16" y2="6"/>
                  <line x1="16" y1="14" x2="16" y2="18"/>
                  <path d="M16 10h.01"/>
                  <path d="M12 10h.01"/>
                  <path d="M8 10h.01"/>
                  <path d="M12 14h.01"/>
                  <path d="M8 14h.01"/>
                  <path d="M12 18h.01"/>
                  <path d="M8 18h.01"/>
                </svg>
                Answer Key Calculator
              </Link>
            </div>

            {/* Search Widget */}
            <div className="widget widget-search">
              <h3 className="widget-title">Search</h3>
              <form action="/blog" method="GET" className="search-form">
                <input
                  type="search"
                  name="q"
                  className="search-input"
                  placeholder="Search articles..."
                />
                <button type="submit" className="search-btn" aria-label="Submit Search">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                </button>
              </form>
            </div>

            {/* Google AdSense manual ad (article sidebar top, below Search) */}
            <AdSlot placement="blog_sidebar_top" className="cbt-adslot-blog-sidebar-top" />

            {/* Recent Posts Widget */}
            {recentPosts.length > 0 && (
              <div className="widget widget-popular">
                <h3 className="widget-title">Recent Posts</h3>
                <ul className="popular-posts-list">
                  {recentPosts.map((p) => (
                    <li key={p.slug} className="popular-item">
                      <Link href={`/blog/${p.slug}`} style={{ flexShrink: 0, display: 'block' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.coverImage && p.coverImage.startsWith('http') ? p.coverImage : (p.coverImage ? `https://upload.cbtrank.com/${p.coverImage.replace(/^\/+/, '')}` : 'https://upload.cbtrank.com/logo.png')}
                          alt={p.title || 'Recent Post'}
                          className="popular-thumb"
                          loading="lazy"
                        />
                      </Link>
                      <div className="popular-info">
                        <Link href={`/blog/${p.slug}`} className="popular-title-link">
                          {p.title}
                        </Link>
                        <span className="popular-date">{p.date ? p.date.split(' ')[0] : 'Recent'}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Popular Posts Widget */}
            {popularPosts.length > 0 && (
              <div className="widget widget-popular">
                <h3 className="widget-title">Popular Posts</h3>
                <ul className="popular-posts-list">
                  {popularPosts.map((p) => (
                    <li key={p.slug} className="popular-item">
                      <Link href={`/blog/${p.slug}`} style={{ flexShrink: 0, display: 'block' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.coverImage && p.coverImage.startsWith('http') ? p.coverImage : (p.coverImage ? `https://upload.cbtrank.com/${p.coverImage.replace(/^\/+/, '')}` : 'https://upload.cbtrank.com/logo.png')}
                          alt={p.title || 'Popular Post'}
                          className="popular-thumb"
                          loading="lazy"
                        />
                      </Link>
                      <div className="popular-info">
                        <Link href={`/blog/${p.slug}`} className="popular-title-link">
                          {p.title}
                        </Link>
                        <span className="popular-date">{p.date ? p.date.split(' ')[0] : 'Recent'}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Sticky Vertical AdSense Unit in Article Sidebar */}
            <div className="blog-sidebar-sticky">
              <AdSlot placement="blog_sidebar_sticky" format="vertical" className="cbt-adslot-blog-sticky" />
            </div>

          </aside>

        </div>
      </div>
      )}
    </main>
  );
}
