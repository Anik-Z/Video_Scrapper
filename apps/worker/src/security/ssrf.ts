import { lookup } from 'node:dns/promises';
import { AppError, isPrivateAddress } from '@vd/shared';

/**
 * SEC-012: resolve the host and refuse private, loopback, link-local, and metadata addresses.
 *
 * Limitation: this check runs before yt-dlp connects, so a DNS rebinding race is possible.
 * The egress proxy must also deny internal ranges at the network layer (SEC-013). Redirects
 * are followed by yt-dlp, so the egress deny list is the primary control for those hops.
 */
export async function assertPublicHost(hostname: string): Promise<void> {
  let addresses: { address: string }[];
  try {
    addresses = await lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new AppError('EXTRACTOR_ERROR', 'dns lookup failed');
  }
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new AppError('INVALID_URL', 'host resolves to a non-public address');
  }
}
