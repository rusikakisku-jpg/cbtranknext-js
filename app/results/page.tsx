export const runtime = 'edge';

import type { Metadata } from 'next';
import Link from 'next/link';
import {
  fetchBlogsFromCloudflareD1,
  sortBlogsByLatest,
  type BlogPost,
} from '../data/blogs';
import { extractBlogPostMeta, type BlogPostMeta } from '../utils/blogPostMeta';
import './results.css';

interface ResultsPageProps {
  searchParams?: Promise<{
    q?: string;
  }>;
}

interface EnrichedResultItem {
  post: BlogPost;
  meta: BlogPostMeta;
  isDirectResult: boolean;
}

export async function generateMetadata({ searchParams }: ResultsPageProps): Promise<Metadata> {
  const resolved = searchParams ? await Promise.resolve(searchParams) : {};
  const query = String(resolved?.q || '').trim();
  const title = query
    ? `Results matching "${query}" | CBT RANK`
    : 'Latest Govt Exam Results, Merit Lists & Cut-Off Updates | CBT RANK';
  const canonicalUrl = query
    ? `https://cbtrank.com/results?q=${encodeURIComponent(query)}`
    : 'https://cbtrank.com/results';

  return {
    title,
    description:
      'Check the latest SSC, RRB, Railway, and State Government exam results, merit list PDFs, cut-off analysis, and official result links on CBTRank.',
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description:
        'Latest SSC, RRB, and State Govt exam results, merit list PDFs, and official result links on CBTRank.',
      url: canonicalUrl,
      type: 'website',
      siteName: 'CBT RANK',
      images: [{ url: 'https://upload.cbtrank.com/logo.png', width: 1200, height: 630, alt: 'CBT RANK Results' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description:
        'Latest SSC, RRB, and State Govt exam results, merit list PDFs, and official result links on CBTRank.',
      images: ['https://upload.cbtrank.com/logo.png'],
    },
  };
}

function cleanExcerpt(text?: string): string {
  if (!text) return '';
  const clean = text.replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= 165) return clean;
  return clean.slice(0, 162).trim() + '...';
}

function safeExternalUrl(raw?: string): string {
  const val = String(raw || '').trim();
  if (/^https?:\/\//i.test(val)) return val;
  return '';
}

export default async function ResultsPage({ searchParams }: ResultsPageProps) {
  const resolved = searchParams ? await Promise.resolve(searchParams) : {};
  const query = String(resolved?.q || '').trim();
  const qLower = query.toLowerCase();

  let allPosts: BlogPost[] = [];
  try {
    allPosts = await fetchBlogsFromCloudflareD1();
  } catch {
    allPosts = [];
  }
  const sortedPosts = sortBlogsByLatest(Array.isArray(allPosts) ? allPosts : []);

  const enriched: EnrichedResultItem[] = sortedPosts.map(post => {
    const rawContent = typeof post.content === 'string' ? post.content : '';
    const { meta } = extractBlogPostMeta(rawContent);
    const catLower = String(post.category || '').toLowerCase();
    const titleLower = String(post.title || '').toLowerCase();
    const hasResultUrl = Boolean(safeExternalUrl(meta.result_url));
    const matchesResultTopic =
      /result|merit|cut[- ]?off|score|final list/i.test(catLower) ||
      /result|merit list|cut[- ]?off/i.test(titleLower);
    return {
      post,
      meta,
      isDirectResult: hasResultUrl || matchesResultTopic,
    };
  });

  const resultItems = enriched.filter(item => item.isDirectResult);
  const filteredResults = query
    ? resultItems.filter(({ post, meta }) => {
        const hay = `${post.title || ''} ${post.excerpt || ''} ${post.category || ''} ${meta.department || ''}`.toLowerCase();
        return hay.includes(qLower);
      })
    : resultItems;

  const recentPosts = sortedPosts.slice(0, 6);

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Latest Govt Exam Results & Merit Lists | CBT RANK',
    url: 'https://cbtrank.com/results',
    description:
      'Official SSC, RRB, Railway, and State Government exam results, merit list PDFs, and cut-off updates.',
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://cbtrank.com' },
      { '@type': 'ListItem', position: 2, name: 'Results', item: 'https://cbtrank.com/results' },
    ],
  };

  return (
    <main className="cbt-results-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <section className="cbt-results-hero">
        <div className="cbt-results-badge">Official Result Updates</div>
        <h1>Latest Exam Results &amp; Merit Lists</h1>
        <p>
          Track SSC, RRB Railway, Defence, and State Government exam results, cut-off analysis, and direct merit list PDF links in one place.
        </p>
        <form className="cbt-results-search" method="GET" action="/results" role="search">
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search by exam name, SSC, RRB, Odisha..."
            aria-label="Search exam results"
          />
          <button type="submit">Search Results</button>
        </form>
      </section>

      <div className="cbt-results-layout">
        <section className="cbt-results-card" aria-label="Published Exam Results">
          <div className="cbt-results-card-head">
            <h2>{query ? `Search Results for "${query}"` : 'Published Results & Cut-Off Updates'}</h2>
            <span className="cbt-results-count">
              {filteredResults.length} {filteredResults.length === 1 ? 'Result' : 'Results'}
            </span>
          </div>

          {query && (
            <div className="cbt-results-clear-row">
              <span>Showing matching updates for <strong>{query}</strong></span>
              <Link href="/results">Clear Filter</Link>
            </div>
          )}

          {filteredResults.length > 0 ? (
            <div className="cbt-results-list">
              {filteredResults.map(({ post, meta }) => {
                const directUrl = safeExternalUrl(meta.result_url);
                const postDate = meta.post_date || post.date || '';
                return (
                  <article key={post.slug} className="cbt-result-item">
                    <div className="cbt-result-meta">
                      <span className={`cbt-result-pill${directUrl ? ' live' : ''}`}>
                        {directUrl ? 'Result Link Live' : post.category || 'Result Update'}
                      </span>
                      {meta.department && <span>{meta.department}</span>}
                      {postDate && <span>• {postDate}</span>}
                    </div>
                    <h3 className="cbt-result-title">
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>
                    {(meta.short_desc || post.excerpt) && (
                      <p className="cbt-result-excerpt">{cleanExcerpt(meta.short_desc || post.excerpt)}</p>
                    )}
                    <div className="cbt-result-actions">
                      <Link href={`/blog/${post.slug}`} className="cbt-res-btn cbt-res-btn-outline">
                        View Details →
                      </Link>
                      {directUrl && (
                        <a
                          href={directUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cbt-res-btn cbt-res-btn-primary"
                        >
                          Check Result / PDF ↗
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="cbt-results-empty">
              <h3>{query ? 'No matching exam results found' : 'No result posts published yet'}</h3>
              <p>
                {query
                  ? `We could not find any result or cut-off update matching "${query}". Try searching with a broader exam name.`
                  : 'New official exam results and merit list PDFs appear here automatically as soon as they are published from the admin panel.'}
              </p>
              <div className="cbt-result-actions" style={{ justifyContent: 'center' }}>
                {query && (
                  <Link href="/results" className="cbt-res-btn cbt-res-btn-outline">
                    Show All Results
                  </Link>
                )}
                <Link href="/answerkey" className="cbt-res-btn cbt-res-btn-primary">
                  Open Answer Key Calculator →
                </Link>
                <Link href="/blog" className="cbt-res-btn cbt-res-btn-outline">
                  Browse Exam Updates
                </Link>
              </div>
            </div>
          )}
        </section>

        <aside className="cbt-results-sidebar">
          <div className="cbt-results-card">
            <div className="cbt-results-card-head">
              <h2>Quick Exam Tools</h2>
            </div>
            <div className="cbt-side-links">
              <Link href="/answerkey" className="cbt-side-tool">
                <strong>Answer Key Calculator</strong>
                <span>Calculate marks, check section-wise breakdown &amp; download your scorecard.</span>
              </Link>
              <Link href="/typing" className="cbt-side-tool">
                <strong>Typing Practice Suite</strong>
                <span>Practice SSC, RRB NTPC, DSSSB &amp; High Court typing tests online.</span>
              </Link>
              <Link href="/blog" className="cbt-side-tool">
                <strong>All Exam Guides &amp; Blog</strong>
                <span>Read normalization guides, cut-off analysis &amp; syllabus updates.</span>
              </Link>
            </div>
          </div>

          {recentPosts.length > 0 && (
            <div className="cbt-results-card">
              <div className="cbt-results-card-head">
                <h2>Recent Updates</h2>
              </div>
              <div>
                {recentPosts.map(post => (
                  <div key={post.slug} className="cbt-side-recent-item">
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    <span>{post.category || 'Exam Update'}{post.date ? ` • ${post.date}` : ''}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
