// SEC-010: host allowlist. Exact match or subdomain of an allowed domain only.
export const PLATFORMS = ['youtube', 'instagram', 'facebook', 'tiktok'] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_NAMES: Readonly<Record<Platform, string>> = {
  youtube: 'YouTube',
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
};

export const HOST_ALLOWLIST: Readonly<Record<Platform, readonly string[]>> = {
  youtube: ['youtube.com', 'youtu.be'],
  instagram: ['instagram.com'],
  facebook: ['facebook.com', 'fb.watch'],
  tiktok: ['tiktok.com'],
};

export function platformForHost(hostname: string): Platform | null {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  for (const platform of PLATFORMS) {
    for (const domain of HOST_ALLOWLIST[platform]) {
      if (host === domain || host.endsWith(`.${domain}`)) return platform;
    }
  }
  return null;
}
