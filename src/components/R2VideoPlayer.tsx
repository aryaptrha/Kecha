'use client';

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';

interface R2VideoPlayerProps {
  src: string;
  title: string;
}

export default function R2VideoPlayer({ src, title }: R2VideoPlayerProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="min-h-40 border-4 border-dashed border-secondary/40 flex flex-col items-center justify-center gap-2 p-4 text-center bg-background/50">
        <p role="status" className="text-xs font-bold text-secondary">Video tidak dapat diputar di sini.</p>
        <a href={src} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-primary underline">
          Buka video <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="border-4 border-secondary bg-black shadow-[4px_4px_0px_0px_var(--color-secondary)]">
      {/* The browser streams this with HTTP range requests, which R2 public buckets support. */}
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
