import { X_POST_ID } from '@/utils/video';

type XMedia = {
  type?: string;
  ext_media_availability?: { status?: string };
  video_info?: {
    variants?: { content_type?: string; bitrate?: number; url?: string }[];
  };
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = params.get('id') ?? '';
  const index = params.get('index') ?? '1';
  if (!X_POST_ID.test(id) || !/^[1-9]\d?$/.test(index)) {
    return Response.json({ error: 'Invalid X video link' }, { status: 400 });
  }

  // Public X embeds use this syndication endpoint. Keep the original ID as a string.
  const endpoint = new URL('https://cdn.syndication.twimg.com/tweet-result');
  const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/[0.]/g, '');
  endpoint.search = new URLSearchParams({ id, token }).toString();

  try {
    const response = await fetch(endpoint, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404 || response.status === 403) {
      return Response.json({ error: 'X video unavailable' }, { status: 404 });
    }
    if (!response.ok) throw new Error('X syndication request failed');

    const post: { id_str?: string; mediaDetails?: XMedia[] } = await response.json();
    const media = post.id_str === id && Array.isArray(post.mediaDetails)
      ? post.mediaDetails.filter(({ type }) => type === 'video')[Number(index) - 1]
      : undefined;
    const availability = media?.ext_media_availability?.status;
    const variants = media?.video_info?.variants;
    if ((!availability || availability === 'Available') && Array.isArray(variants)) {
      const sources = variants.flatMap(({ content_type, bitrate, url }) => {
        if (content_type !== 'video/mp4' || typeof url !== 'string') return [];
        try {
          const source = new URL(url);
          return source.origin === 'https://video.twimg.com' && !source.username && !source.password
            ? [{ src: source.href, bitrate: bitrate ?? 0 }]
            : [];
        } catch {
          return [];
        }
      });
      const best = sources.sort((a, b) => b.bitrate - a.bitrate)[0];
      if (best) return Response.json({ src: best.src });
    }
  } catch {
    return Response.json({ error: 'Could not load X video' }, { status: 502 });
  }

  return Response.json({ error: 'X video unavailable' }, { status: 404 });
}
