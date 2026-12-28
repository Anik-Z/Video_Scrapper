import type { MetadataRoute } from 'next';
import { absUrl } from '@/lib/site';

// Keep crawlers out of the API, per-user download pages, and internal tools.
// Generative AI crawlers are allowed on public content: they drive the answer-engine discovery this site relies on.
export default function robots(): MetadataRoute.Robots {
  const disallow = ['/v1/', '/admin/', '/download/', '/report/status'];
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow },
      { userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot', 'Google-Extended'], allow: '/', disallow },
    ],
    sitemap: absUrl('/sitemap.xml'),
  };
}
