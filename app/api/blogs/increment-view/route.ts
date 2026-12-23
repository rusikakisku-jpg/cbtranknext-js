export const runtime = 'edge';

import { getRequestContext } from '@cloudflare/next-on-pages';
import { NextRequest, NextResponse } from 'next/server';
import { incrementBlogView } from '../../../data/blogs';

interface D1PreparedLike {
  bind: (...values: unknown[]) => D1PreparedLike;
  all: () => Promise<{ results?: Record<string, unknown>[] }>;
  run: () => Promise<unknown>;
}

interface D1DatabaseLike {
  prepare: (sql: string) => D1PreparedLike;
}

function getD1(): D1DatabaseLike | null {
  try {
    const env = getRequestContext().env as unknown as Record<string, unknown>;
    const db = env?.DB as D1DatabaseLike | undefined;
    return db && typeof db.prepare === 'function' ? db : null;
  } catch {
    return null;
  }
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-store, max-age=0',
};

async function incrementViaD1Binding(
  db: D1DatabaseLike,
  slug: string,
  id?: number
): Promise<{ found: boolean; slug?: string; id?: number; views?: number }> {
  const bySlug = Boolean(slug);
  const key = bySlug ? slug : id;

  // Verify the article exists first so fake slugs never look like a successful count
  const existing = await db
    .prepare(bySlug ? 'SELECT id, slug, views FROM blogs WHERE slug = ? LIMIT 1' : 'SELECT id, slug, views FROM blogs WHERE id = ? LIMIT 1')
    .bind(key)
    .all();
  const row = existing.results?.[0];
  if (!row) {
    return { found: false };
  }

  const blogId = Number(row.id);
  await db
    .prepare('UPDATE blogs SET views = COALESCE(views, 0) + 1 WHERE id = ?')
    .bind(blogId)
    .run();

  const updated = await db
    .prepare('SELECT id, slug, views FROM blogs WHERE id = ? LIMIT 1')
    .bind(blogId)
    .all();
  const after = updated.results?.[0] || row;

  return {
    found: true,
    id: Number(after.id ?? blogId),
    slug: String(after.slug ?? slug),
    views: Number(after.views ?? Number(row.views || 0) + 1),
  };
}

export async function POST(request: NextRequest) {
  try {
    let slug = '';
    let id: number | undefined = undefined;

    try {
      const body = await request.json();
      if (body) {
        if (body.slug) slug = String(body.slug).trim();
        if (body.id !== undefined && !isNaN(Number(body.id))) id = Number(body.id);
      }
    } catch {
      // Ignore invalid JSON body and check query params below
    }

    // Fallback to URL search parameters if body was empty
    if (!slug && id === undefined) {
      const url = new URL(request.url);
      slug = url.searchParams.get('slug')?.trim() || '';
      const idParam = url.searchParams.get('id');
      if (idParam && !isNaN(Number(idParam))) {
        id = Number(idParam);
      }
    }

    if (!slug && id === undefined) {
      return NextResponse.json(
        { success: false, error: 'Missing blog slug or id' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // Primary: Direct native Cloudflare D1 binding (no same-zone fetch, no API token needed)
    const db = getD1();
    if (db) {
      const res = await incrementViaD1Binding(db, slug, id);
      if (!res.found) {
        return NextResponse.json(
          { success: false, slug: slug || undefined, id, message: 'Blog article not found' },
          { status: 404, headers: CORS_HEADERS }
        );
      }
      return NextResponse.json(
        {
          success: true,
          slug: res.slug,
          id: res.id,
          views: res.views,
          message: 'View recorded successfully',
        },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    // Fallback when running outside Cloudflare Pages runtime (e.g. local Node dev)
    const result = await incrementBlogView(slug, id);

    return NextResponse.json(
      {
        success: result.success,
        slug: slug || undefined,
        id,
        views: result.views,
        message: result.success ? 'View recorded successfully' : result.error,
      },
      {
        status: result.success ? 200 : 500,
        headers: CORS_HEADERS,
      }
    );
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const slug = url.searchParams.get('slug')?.trim() || '';
  const idParam = url.searchParams.get('id');
  const id = idParam && !isNaN(Number(idParam)) ? Number(idParam) : undefined;

  if (!slug && id === undefined) {
    return NextResponse.json(
      { success: false, error: 'Missing slug or id' },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  // Read-only lookup on GET so bots/prefetchers cannot inflate view counts
  const db = getD1();
  if (db) {
    try {
      const bySlug = Boolean(slug);
      const res = await db
        .prepare(bySlug ? 'SELECT id, slug, views FROM blogs WHERE slug = ? LIMIT 1' : 'SELECT id, slug, views FROM blogs WHERE id = ? LIMIT 1')
        .bind(bySlug ? slug : id)
        .all();
      const row = res.results?.[0];
      if (!row) {
        return NextResponse.json(
          { success: false, error: 'Blog article not found' },
          { status: 404, headers: CORS_HEADERS }
        );
      }
      return NextResponse.json(
        {
          success: true,
          slug: String(row.slug ?? slug),
          id: Number(row.id),
          views: Number(row.views || 0),
        },
        { status: 200, headers: CORS_HEADERS }
      );
    } catch (error: unknown) {
      return NextResponse.json(
        { success: false, error: error instanceof Error ? error.message : 'Failed to fetch views' },
        { status: 500, headers: CORS_HEADERS }
      );
    }
  }

  return NextResponse.json(
    { success: false, error: 'Database binding unavailable' },
    { status: 503, headers: CORS_HEADERS }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
