'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';

interface XVideoPlayerProps {
  id: string;
  index: number;
  url: string;
  title: string;
}

export default function XVideoPlayer({ id, index, url, title }: XVideoPlayerProps) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ id, index: String(index) });

    async function loadVideo() {
      try {
        const response = await fetch(`/api/x-video?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('X video unavailable');
        const { src } = await response.json();
        if (typeof src !== 'string' || !src) throw new Error('Missing X video source');
        if (!controller.signal.aborted) setSrc(src);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    loadVideo();
    return () => controller.abort();
  }, [id, index]);

  if (failed) {
    return (
      <div className="min-h-40 border-4 border-dashed border-secondary/40 flex flex-col items-center justify-center gap-2 p-4 text-center bg-background/50">
        <p role="status" className="text-xs font-bold text-secondary">Video X tidak dapat diputar di sini.</p>
        <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-primary underline">
          Buka di X <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    );
  }

  if (!src) {
    return (
      <div role="status" className="aspect-video border-4 border-secondary flex items-center justify-center bg-background text-secondary text-xs font-bold">
        Memuat video X...
      </div>
    );
  }

  return (
    <div className="border-4 border-secondary bg-black shadow-[4px_4px_0px_0px_var(--color-secondary)]">
      <video
        aria-label={title}
        className="block w-full max-h-[75vh]"
        src={src}
        controls
        playsInline
        preload="metadata"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
