/** Everything the dashboard shows, fetched in ONE database round-trip. */
import { d1Batch } from './db';
import { EXAM_COUNT_SQL, EXAM_RECENT_SQL } from './exams';
import { BLOG_COUNT_SQL, BLOG_RECENT_SQL } from './blogs';

export async function getDashboardData() {
  const [ec, bc, re, rb] = await d1Batch([
    { sql: EXAM_COUNT_SQL }, { sql: BLOG_COUNT_SQL }, { sql: EXAM_RECENT_SQL }, { sql: BLOG_RECENT_SQL },
  ]);
  return {
    exams: { total: Number(ec[0]?.total || 0), visible: Number(ec[0]?.visible || 0), latest: Number(ec[0]?.latest || 0) },
    blogs: { total: Number(bc[0]?.total || 0), published: Number(bc[0]?.published || 0), views: Number(bc[0]?.views || 0) },
    recentExams: re as { id: number; title: string; is_visible: number; set_on_top: number }[],
    recentBlogs: rb as { id: number; title: string; status: string }[],
  };
}
