import type { MetadataRoute } from 'next';
import { fetchBlogsFromCloudflareD1 } from './data/blogs';
import { fetchResultsSitemapEntries } from './results/_lib/server-exams';
import { TYPING_EXAMS } from './typing/_data/exams';

export const runtime = 'edge';

interface Exam {
  slug: string;
  is_visible?: number | boolean;
  is_latest?: number | string;
  set_on_top?: number | string;
  updated_at?: string;
}

function parseExamDate(exam: Exam, todayDate: Date): Date {
  if (exam.updated_at) {
    const parsed = Date.parse(exam.updated_at);
    if (!isNaN(parsed)) return new Date(parsed);
  }
  if (Number(exam.is_latest) === 1 || Number(exam.set_on_top) === 1) {
    return todayDate;
  }
  return new Date('2025-01-15T00:00:00.000Z');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://cbtrank.com';
  const todayDate = new Date();
  todayDate.setUTCHours(0, 0, 0, 0);

  let examUrls: MetadataRoute.Sitemap = [];
  let blogUrls: MetadataRoute.Sitemap = [];

  try {
    const res = await fetch('https://api.cbtrank.com/exams', {
      headers: { 'User-Agent': 'CBTRank-Sitemap/1.0' },
      next: { revalidate: 3600 }
    });
    if (res.ok) {
      const exams = await res.json();
      if (Array.isArray(exams)) {
        examUrls = exams
          .filter((exam: Exam) => exam && exam.slug && exam.is_visible !== 0 && exam.is_visible !== false)
          .map((exam: Exam) => ({
            url: `${baseUrl}/${exam.slug}/answerkey`,
            lastModified: parseExamDate(exam, todayDate),
            changeFrequency: 'daily' as const,
            priority: 0.9,
          }));
      }
    }
  } catch (e) {
    // Graceful fallback to static d1_exams.json if offline
    try {
      const fallbackRes = await fetch(`${baseUrl}/d1_exams.json`);
      if (fallbackRes.ok) {
        const exams = await fallbackRes.json();
        if (Array.isArray(exams)) {
          examUrls = exams.map((exam: Exam) => ({
            url: `${baseUrl}/${exam.slug}/answerkey`,
            lastModified: parseExamDate(exam, todayDate),
            changeFrequency: 'daily' as const,
            priority: 0.9,
          }));
        }
      }
    } catch (err) {}
  }

  try {
    const blogs = await fetchBlogsFromCloudflareD1();
    if (Array.isArray(blogs) && blogs.length > 0) {
      blogUrls = blogs
        .filter((b) => b && b.slug)
        .map((b) => {
          let postDate = todayDate;
          const rawDate = b.updated_at || b.published_at || b.publish_date || b.date || b.created_at;
          if (rawDate) {
            const parsed = Date.parse(rawDate);
            if (!isNaN(parsed)) postDate = new Date(parsed);
          }
          return {
            url: `${baseUrl}/blog/${b.slug}`,
            lastModified: postDate,
            changeFrequency: 'daily' as const,
            priority: 0.9,
          };
        });
    }
  } catch (err) {}

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/answerkey`,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/results`,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about-us`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact-us`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${baseUrl}/terms-and-conditions`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
  ];

  const typingPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/typing`,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/typing/exams`,
      lastModified: todayDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/typing/guides`,
      lastModified: todayDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/typing/pricing`,
      lastModified: todayDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/typing/about`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/typing/contact`,
      lastModified: todayDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    },
    {
      url: `${baseUrl}/typing/privacy-policy`,
      lastModified: todayDate,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: `${baseUrl}/typing/terms`,
      lastModified: todayDate,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: `${baseUrl}/typing/refund-policy`,
      lastModified: todayDate,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: `${baseUrl}/typing/delivery-policy`,
      lastModified: todayDate,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    {
      url: `${baseUrl}/typing/disclaimer`,
      lastModified: todayDate,
      changeFrequency: 'yearly' as const,
      priority: 0.4,
    },
    ...TYPING_EXAMS.map(exam => ({
      url: `${baseUrl}/typing/test/${exam.slug}`,
      lastModified: todayDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];

  let resultStateUrls: MetadataRoute.Sitemap = [];
  let resultExamUrls: MetadataRoute.Sitemap = [];
  try {
    const { stateSlugs, examSlugs } = await fetchResultsSitemapEntries();
    resultStateUrls = stateSlugs.map(slug => ({
      url: `${baseUrl}/results/${slug}`,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    }));
    resultExamUrls = examSlugs.map(slug => ({
      url: `${baseUrl}/results/${slug}`,
      lastModified: todayDate,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    }));
  } catch { /* ignore if D1 unavailable during build */ }

  return [...staticPages, ...resultStateUrls, ...resultExamUrls, ...typingPages, ...examUrls, ...blogUrls];
}
