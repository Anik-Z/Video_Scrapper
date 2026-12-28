// Landing-page content. Each tool page answers one search intent directly (AEO) and links to related pages.
// Claims stay accurate: no promises of "any" video, no watermark-removal claims, permission is always stated.
import type { Platform } from '@vd/shared/client';

export interface ToolPage {
  slug: string;
  platform: Platform | null;
  kind: 'video' | 'audio';
  title: string;
  h1: string;
  description: string;
  shortAnswer: string;
  intro: string[];
  steps: { name: string; text: string }[];
  faqs: { q: string; a: string }[];
  related: string[];
  featureList: string[];
  updated: string;
}

export const TOOLS: ToolPage[] = [
  {
    slug: 'youtube-video-downloader',
    platform: 'youtube',
    kind: 'video',
    title: 'YouTube Video Downloader: Save Public Videos as MP4',
    h1: 'YouTube video downloader',
    description:
      'Download public YouTube videos as MP4 in 1080p, 720p, or 480p. Paste the link, pick a quality, and save. Files are ready in seconds and expire after 15 minutes.',
    shortAnswer:
      'To download a public YouTube video, paste its link into Clipsave, choose an MP4 quality, and save the file. You can only save videos you have permission to use.',
    intro: [
      'Clipsave saves public YouTube videos to your device as MP4 files. It works with standard watch links and youtu.be short links. Private videos and videos that require sign-in cannot be downloaded.',
      'Use the quality choices to balance size and sharpness. 720p is a good default for phones. 1080p suits larger screens. 480p is the smallest option for slow connections.',
    ],
    steps: [
      { name: 'Copy the video link', text: 'Open the YouTube video and copy its address, for example https://www.youtube.com/watch?v=…' },
      { name: 'Paste it into Clipsave', text: 'Paste the link in the box on this page and select Get video.' },
      { name: 'Choose MP4 and a quality', text: 'Pick 1080p, 720p, or 480p. Smaller sizes finish faster.' },
      { name: 'Download the file', text: 'Select Download file before the 15-minute timer runs out.' },
    ],
    faqs: [
      { q: 'Is it legal to download YouTube videos?', a: 'You may download videos you own, videos in the public domain, or videos you have permission to download. Downloading other creators\' videos without permission can infringe copyright and breach YouTube\'s terms.' },
      { q: 'Can I download a YouTube video as MP4 for free?', a: 'Yes. Clipsave is free to use. The free tier has a daily limit on the number of downloads.' },
      { q: 'Why is my YouTube link not working?', a: 'The video may be private, age-restricted, region-locked, or deleted. Check the status page as well, because YouTube changes can briefly affect downloads.' },
      { q: 'What is the longest YouTube video I can download?', a: 'Videos up to 60 minutes long are supported. Choose a lower quality for long videos to finish faster.' },
    ],
    related: ['youtube-to-mp3', 'facebook-video-downloader', 'instagram-reel-downloader'],
    featureList: ['Download public YouTube videos as MP4', 'Quality choices from 480p to 1080p', 'No account required'],
    updated: '2026-12-27',
  },
  {
    slug: 'youtube-to-mp3',
    platform: 'youtube',
    kind: 'audio',
    title: 'YouTube to MP3 Converter: Save Audio at 192 kbps',
    h1: 'YouTube to MP3 converter',
    description:
      'Save the audio from a public YouTube video as an MP3 file at 192 kbps. Useful for talks, lectures, podcasts, and music you have permission to use.',
    shortAnswer:
      'To convert a public YouTube video to MP3, paste the link, choose MP3 audio at 192 kbps, and download the file. Only convert audio you have the right to use.',
    intro: [
      'The MP3 option extracts the audio track and encodes it at 192 kbps, a common balance between quality and file size for speech and most music.',
      'Audio-only files are much smaller than video, so they download quickly on mobile data.',
    ],
    steps: [
      { name: 'Copy the YouTube link', text: 'Copy the address of the public video you want the audio from.' },
      { name: 'Paste it and continue', text: 'Paste the link above and select Get video.' },
      { name: 'Choose MP3 audio', text: 'Select MP3 audio, 192 kbps.' },
      { name: 'Save the file', text: 'Select Download file before the timer runs out.' },
    ],
    faqs: [
      { q: 'What bitrate is the MP3?', a: 'Clipsave encodes MP3 files at 192 kbps.' },
      { q: 'Can I convert a YouTube video to MP3 on my phone?', a: 'Yes. The page works in mobile browsers, and audio files are small enough for most connections.' },
      { q: 'Does converting to MP3 make it legal?', a: 'No. The format does not change the rights. Only convert audio you own or have permission to use.' },
    ],
    related: ['youtube-video-downloader', 'facebook-video-downloader'],
    featureList: ['Extract audio from public YouTube videos', 'MP3 at 192 kbps', 'Free'],
    updated: '2026-12-27',
  },
  {
    slug: 'instagram-reel-downloader',
    platform: 'instagram',
    kind: 'video',
    title: 'Instagram Reel Downloader: Save Public Reels as MP4',
    h1: 'Instagram reel downloader',
    description:
      'Download public Instagram reels and posts as MP4. Paste the link, choose a quality, and save. Only public content can be downloaded, and only with permission.',
    shortAnswer:
      'To download a public Instagram reel, copy its link, paste it into Clipsave, and choose an MP4 quality. Private accounts and posts that need sign-in are not supported.',
    intro: [
      'Clipsave supports public Instagram reels and posts. Copy the link from the reel\'s share menu or from the browser address bar.',
      'If a post belongs to a private account, Clipsave cannot access it, and we do not ask for your Instagram login.',
    ],
    steps: [
      { name: 'Copy the reel link', text: 'Open the public reel and copy its link from the share menu or address bar.' },
      { name: 'Paste the link', text: 'Paste it above and select Get video.' },
      { name: 'Pick a quality', text: 'Choose the MP4 quality that suits your screen and connection.' },
      { name: 'Download', text: 'Select Download file before the 15-minute timer runs out.' },
    ],
    faqs: [
      { q: 'Can I download a private Instagram account\'s reels?', a: 'No. Clipsave only downloads content anyone can view without signing in. We never use your Instagram login.' },
      { q: 'Do I need the Instagram app?', a: 'No. Copy the link in any browser, paste it here, and download.' },
      { q: 'Can I reuse a reel I downloaded?', a: 'Only with permission from the creator or under a license that allows it. Reusing someone else\'s content without permission can infringe copyright.' },
    ],
    related: ['tiktok-video-downloader', 'youtube-video-downloader', 'facebook-video-downloader'],
    featureList: ['Download public Instagram reels as MP4', 'Works with reels and public posts', 'No Instagram login required'],
    updated: '2026-12-27',
  },
  {
    slug: 'facebook-video-downloader',
    platform: 'facebook',
    kind: 'video',
    title: 'Facebook Video Downloader: Save Public Videos as MP4',
    h1: 'Facebook video downloader',
    description:
      'Download public Facebook videos, including fb.watch links, as MP4 or MP3. Paste the link, choose a format, and save before the file expires.',
    shortAnswer:
      'To download a public Facebook video, paste its link or fb.watch link into Clipsave and choose a format. Videos in private groups or friends-only posts cannot be downloaded.',
    intro: [
      'Clipsave works with public Facebook video pages and fb.watch short links.',
      'Videos shared in private groups, or limited to friends, need a signed-in account to view, so they are outside what Clipsave can download.',
    ],
    steps: [
      { name: 'Copy the video link', text: 'Open the public video and copy its address or the fb.watch link.' },
      { name: 'Paste it above', text: 'Paste the link and select Get video.' },
      { name: 'Choose a format', text: 'Select MP4 at your preferred quality, or MP3 audio.' },
      { name: 'Save the file', text: 'Select Download file before the timer runs out.' },
    ],
    faqs: [
      { q: 'Can I download a Facebook video from a private group?', a: 'No. Videos in private groups or restricted to friends require sign-in, which Clipsave does not use.' },
      { q: 'Does fb.watch work?', a: 'Yes. Paste the fb.watch link as shared.' },
      { q: 'Why does my Facebook video fail?', a: 'The video may be private, deleted, or temporarily unavailable from our region. The status page shows whether Facebook downloads are working.' },
    ],
    related: ['youtube-video-downloader', 'tiktok-video-downloader', 'youtube-to-mp3'],
    featureList: ['Download public Facebook videos', 'Supports fb.watch links', 'MP4 or MP3 output'],
    updated: '2026-12-27',
  },
  {
    slug: 'tiktok-video-downloader',
    platform: 'tiktok',
    kind: 'video',
    title: 'TikTok Video Downloader: Save Public TikToks as MP4',
    h1: 'TikTok video downloader',
    description:
      'Download public TikTok videos as MP4 from a link, including vm.tiktok.com short links. Choose a quality and save. Only download content you have permission to use.',
    shortAnswer:
      'To download a public TikTok, paste its link or vm.tiktok.com short link into Clipsave and choose MP4. Videos from private accounts are not supported.',
    intro: [
      'Paste a standard TikTok video link or a short vm.tiktok.com link. Clipsave will recognize the platform as soon as you paste it.',
      'Private accounts and videos that require sign-in cannot be downloaded.',
    ],
    steps: [
      { name: 'Copy the TikTok link', text: 'Use the Share option in TikTok and copy the link.' },
      { name: 'Paste it above', text: 'Paste the link and select Get video.' },
      { name: 'Choose MP4 quality', text: 'Pick the quality you want.' },
      { name: 'Download', text: 'Select Download file before the timer runs out.' },
    ],
    faqs: [
      { q: 'Does Clipsave add a TikTok watermark or remove one?', a: 'Clipsave saves the file the platform serves. We do not offer watermark removal, and you may not use content in ways its creator has not allowed.' },
      { q: 'Can I download a TikTok from a private account?', a: 'No. Only public content is supported.' },
      { q: 'Is TikTok downloading allowed?', a: 'Downloading public content for personal use is a grey area that depends on the creator\'s rights and TikTok\'s terms. Only save what you have permission to use.' },
    ],
    related: ['instagram-reel-downloader', 'youtube-video-downloader', 'facebook-video-downloader'],
    featureList: ['Download public TikTok videos', 'Supports vm.tiktok.com short links', 'MP4 output'],
    updated: '2026-12-27',
  },
];

export function toolBySlug(slug: string): ToolPage | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
