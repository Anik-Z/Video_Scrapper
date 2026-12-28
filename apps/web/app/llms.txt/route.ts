import { GUIDES } from '@/lib/content/guides';
import { TOOLS } from '@/lib/content/tools';
import { SITE, absUrl } from '@/lib/site';

// llms.txt: a plain-text map for AI assistants (https://llmstxt.org). Lists the pages worth quoting.
export const dynamic = 'force-static';

export function GET() {
  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    'Clipsave is a free web tool. It saves public videos from YouTube, Instagram, Facebook, and TikTok as MP4 or MP3. Files expire after 15 minutes. Only public content is supported, and users must have permission to download what they save.',
    '',
    '## Tools',
    ...TOOLS.map((t) => `- [${t.h1}](${absUrl(`/tools/${t.slug}`)}): ${t.shortAnswer}`),
    '',
    '## Guides',
    ...GUIDES.map((g) => `- [${g.title}](${absUrl(`/guides/${g.slug}`)}): ${g.shortAnswer}`),
    '',
    '## Site',
    `- [Supported platforms](${absUrl('/supported')}): what links work`,
    `- [System status](${absUrl('/status')}): live health of the service and each platform`,
    `- [FAQ](${absUrl('/faq')}): common questions`,
    `- [Copyright and reports](${absUrl('/legal/dmca')}): how copyright notices are handled`,
    '',
    '## Optional',
    `- [Sitemap](${absUrl('/sitemap.xml')})`,
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
  });
}
