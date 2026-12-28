import { ImageResponse } from 'next/og';
import { SITE } from '@/lib/site';

export const runtime = 'edge';
export const alt = SITE.tagline;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: 'linear-gradient(135deg,#1e1b4b,#4f46e5)', color: 'white', fontFamily: 'sans-serif' }}>
        <div style={{ fontSize: 30, fontWeight: 700, opacity: 0.9 }}>{SITE.name}</div>
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1, maxWidth: 960 }}>{SITE.tagline}</div>
        <div style={{ fontSize: 28, opacity: 0.85 }}>MP4 and MP3 · Paste a link · Files expire in 15 minutes</div>
      </div>
    ),
    { ...size },
  );
}
