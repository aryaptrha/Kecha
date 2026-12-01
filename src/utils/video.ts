const YOUTUBE_HOSTS = new Set([
  'youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com',
  'youtube-nocookie.com', 'www.youtube-nocookie.com',
]);

export const X_POST_ID = /^[1-9]\d{0,19}$/;
const X_VIDEO_INDEX = /^[1-9]\d?$/;

// Cloudflare R2 public bucket URLs (https://pub-<hash>.r2.dev/<key>). Custom domains bound to a
// bucket can be allowed with NEXT_PUBLIC_R2_VIDEO_HOSTS="media.example.com,cdn.example.com".
const R2_PUBLIC_HOST = /^pub-[a-f0-9]{32}\.r2\.dev$/;
const R2_VIDEO_PATH = /\.(?:mp4|m4v|webm|mov)$/i;
const R2_CUSTOM_HOSTS = new Set(
  (process.env.NEXT_PUBLIC_R2_VIDEO_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean),
);

type VideoLink = { url: string } & (
  | { provider: 'youtube'; id: string; start: number }
  | { provider: 'x'; id: string; index: number }
  | { provider: 'r2'; src: string }
);

function getStartSeconds(url: URL): number {
  const time = url.searchParams.get('t') ?? url.searchParams.get('start')
    ?? new URLSearchParams(url.hash.slice(1)).get('t') ?? '';
  const parts = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time);
  if (!parts) return 0;

  const seconds = Number(parts[1] ?? 0) * 3600 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0);
  return Number.isSafeInteger(seconds) ? seconds : 0;
}

export function parseVideoLink(input: string): VideoLink | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) {
    return null;
  }

  const { hostname, pathname } = url;
  if (/^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/.test(hostname)) {
    const match = /^\/(?:[\w]{1,15}\/status|i\/web\/status)\/([^/]+)(?:\/video\/([^/]+))?\/?$/.exec(pathname);
    if (!match || !X_POST_ID.test(match[1]) || (match[2] && !X_VIDEO_INDEX.test(match[2]))) return null;

    const id = match[1];
    const index = Number(match[2] ?? 1);
    return { provider: 'x', id, index, url: `https://x.com${pathname.replace(/\/$/, '')}` };
  }

  if (url.protocol === 'https:' && (R2_PUBLIC_HOST.test(hostname) || R2_CUSTOM_HOSTS.has(hostname))) {
    if (!R2_VIDEO_PATH.test(pathname) || pathname.includes('//')) return null;
    const src = `https://${hostname}${pathname}`;
    return { provider: 'r2', src, url: src };
  }

  let id: string | null | undefined;
  if (hostname === 'youtu.be' || hostname === 'www.youtu.be') {
    id = /^\/([^/]+)\/?$/.exec(pathname)?.[1];
  } else if (YOUTUBE_HOSTS.has(hostname)) {
    id = pathname === '/watch' || pathname === '/watch/'
      ? url.searchParams.get('v')
      : /^\/(?:embed|shorts|live|v|e|u\/\w+)\/([^/]+)\/?$/.exec(pathname)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;

  return { provider: 'youtube', id, start: getStartSeconds(url), url: url.href };
}
