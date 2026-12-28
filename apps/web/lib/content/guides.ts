// Long-form guides target informational searches and link to tools (topical authority + internal links).
export interface GuideSection {
  heading: string;
  paragraphs: string[];
}

export interface Guide {
  slug: string;
  title: string;
  description: string;
  shortAnswer: string;
  published: string;
  modified: string;
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  relatedTools: string[];
}

export const GUIDES: Guide[] = [
  {
    slug: 'is-it-legal-to-download-videos',
    title: 'Is It Legal to Download Videos from YouTube, Instagram, or TikTok?',
    description: 'A plain-language guide to when saving public videos is allowed, when it is not, and how to stay on the right side of copyright and platform rules.',
    shortAnswer:
      'Downloading a public video is legal when you own it, it is in the public domain, or you have the creator\'s permission. Saving someone else\'s content for reuse without permission can infringe copyright, even if it is public.',
    published: '2026-12-27',
    modified: '2026-12-27',
    sections: [
      {
        heading: 'Public does not mean free to reuse',
        paragraphs: [
          'Copyright protects a creative work whether or not it is public. A video that anyone can watch is still owned by its creator. Watching it on the platform is allowed. Copying it, saving it, and sharing it are separate acts, and each needs a legal basis.',
          'Platforms\' terms of service also restrict downloading unless the platform provides a download button or the creator has enabled one.',
        ],
      },
      {
        heading: 'When saving is generally acceptable',
        paragraphs: [
          'You made the video yourself and want a backup copy. You are saving a video in the public domain. The creator has explicitly allowed downloads or released the work under a license that permits it, such as some Creative Commons licenses. You want to keep a copy for personal, offline viewing and do not share it.',
          'Laws differ by country. Some jurisdictions have private-copy exceptions, and others do not. This guide is general information, not legal advice.',
        ],
      },
      {
        heading: 'When it is not',
        paragraphs: [
          'Re-uploading a downloaded video to another platform, using music or footage in your own content, selling copies, or saving private or login-only content is not acceptable without permission. Circumventing protections to reach restricted content is not allowed on Clipsave at all.',
        ],
      },
      {
        heading: 'How to stay safe',
        paragraphs: [
          'Ask the creator when in doubt. Check the license on the video description. Keep downloads for personal use. Credit the creator if you quote or reference their work. Delete copies you no longer need.',
        ],
      },
    ],
    faqs: [
      { q: 'Is downloading a YouTube video illegal?', a: 'It depends on rights and use. Saving a video you own or have permission to use is generally acceptable. Saving someone else\'s video to reuse it without permission can infringe copyright.' },
      { q: 'Can I download a Creative Commons video?', a: 'Usually yes, provided you follow the license, including any attribution requirement.' },
    ],
    relatedTools: ['youtube-video-downloader', 'tiktok-video-downloader'],
  },
  {
    slug: 'why-video-downloads-fail',
    title: 'Why Video Downloads Fail and How to Fix Them',
    description: 'The most common reasons a video link will not download, what each error means, and what to try next.',
    shortAnswer:
      'Most failed downloads come from private or restricted videos, a removed video, or a platform change that briefly breaks our extractor. Read the error message, then check the system status page before trying again.',
    published: '2026-12-27',
    modified: '2026-12-27',
    sections: [
      {
        heading: 'Private, deleted, or restricted videos',
        paragraphs: [
          'If the creator set a video to private, limited it to followers, or removed it, nothing can download it. The message "This video is private" or "This video no longer exists" is accurate. Try the link in a private browser window. If it asks you to sign in, it is restricted.',
        ],
      },
      {
        heading: 'Region and age limits',
        paragraphs: [
          'Some videos are blocked in certain countries, and some require age confirmation through a signed-in account. Clipsave does not use accounts, so these videos are not available.',
        ],
      },
      {
        heading: 'Platform changes',
        paragraphs: [
          'Platforms update their pages often. When that happens, the tool that reads them can fall behind for a while. The system status page shows whether the downloader is current. A message such as "We couldn\'t process this video" usually means a platform change, and the fix is an update.',
        ],
      },
      {
        heading: 'Rate limits and limits on size',
        paragraphs: [
          'Free downloads have a daily limit. Very long videos or very large files can exceed our limits. Choosing a lower quality or a shorter clip usually works.',
        ],
      },
    ],
    faqs: [
      { q: 'Why does my link say unsupported?', a: 'We accept single video pages from YouTube, Instagram, Facebook, and TikTok. Profiles, playlists, and search pages are not supported.' },
      { q: 'How long should I wait before trying again?', a: 'For platform busy messages, a few minutes. For a failed extraction, check the status page first.' },
    ],
    relatedTools: ['youtube-video-downloader', 'instagram-reel-downloader'],
  },
  {
    slug: 'mp4-vs-mp3-which-format',
    title: 'MP4 vs MP3: Which Format Should You Download?',
    description: 'Choose between MP4 video and MP3 audio based on what you need: picture, sound only, file size, or compatibility.',
    shortAnswer:
      'Choose MP4 when you need the picture as well as the sound. Choose MP3 when you only need audio, such as for talks, podcasts, or music. MP3 files are much smaller.',
    published: '2026-12-27',
    modified: '2026-12-27',
    sections: [
      {
        heading: 'What each format contains',
        paragraphs: [
          'MP4 is a video container, usually with H.264 video and AAC audio. It plays on almost every phone, computer, and TV. MP3 holds audio only and is compatible with nearly all music players.',
        ],
      },
      {
        heading: 'Quality and size',
        paragraphs: [
          'Higher video resolutions look sharper and produce larger files. 1080p is best for large screens, 720p works well on phones, and 480p saves the most space. Clipsave encodes audio at 192 kbps, which suits speech and most music.',
        ],
      },
      {
        heading: 'Choosing',
        paragraphs: [
          'For lectures with slides, pick MP4 at 720p so the slides stay readable. For a podcast or a song, pick MP3. For a clip to watch on a slow connection, pick 480p MP4.',
        ],
      },
    ],
    faqs: [
      { q: 'Can I convert MP4 to MP3?', a: 'Clipsave can download a video directly as MP3 audio from its link. Use the YouTube to MP3 converter for that.' },
      { q: 'Which format plays in most apps?', a: 'MP4 is the most widely supported video format. MP3 is the most widely supported audio format.' },
    ],
    relatedTools: ['youtube-to-mp3', 'youtube-video-downloader'],
  },
  {
    slug: 'save-public-videos-on-your-phone',
    title: 'How to Save a Public Video to Your Phone',
    description: 'A step-by-step guide to saving a public video from your phone\'s browser, with tips for storage, quality, and playback.',
    shortAnswer:
      'Copy the public video link in the app\'s share menu, open Clipsave in your phone\'s browser, paste the link, choose a quality, and tap Download file. Save it before the 15-minute timer ends.',
    published: '2026-12-27',
    modified: '2026-12-27',
    sections: [
      {
        heading: 'Before you start',
        paragraphs: [
          'Make sure you have permission to save the video, and that it is public. Check your free storage, because a 1080p file can be several hundred megabytes.',
        ],
      },
      {
        heading: 'Steps',
        paragraphs: [
          'In the app, tap Share and choose Copy link. Open Clipsave in Safari or Chrome and paste the link into the box. Tap Get video, pick a quality, and tap Prepare. When the file is ready, tap Download file. Your phone will ask where to save it.',
        ],
      },
      {
        heading: 'Playing it back',
        paragraphs: [
          'MP4 files play in the Photos or Files app. MP3 files play in most music apps. If a file will not open, try a lower quality, which often plays more reliably on older devices.',
        ],
      },
    ],
    faqs: [
      { q: 'Do I need to install an app?', a: 'No. Clipsave works in your phone\'s browser.' },
      { q: 'Why did my download expire?', a: 'Files are deleted 15 minutes after they are prepared. Start the download again to get a new copy.' },
    ],
    relatedTools: ['instagram-reel-downloader', 'tiktok-video-downloader'],
  },
];

export function guideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
