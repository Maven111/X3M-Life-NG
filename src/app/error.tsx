'use client';

import React from 'react';
import { Card, Button } from '@/components/ui';

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isChunkError =
    error.name === 'ChunkLoadError' || error.message?.includes('Loading chunk');

  const handleRecover = () => {
    if (isChunkError && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background text-foreground">
      <Card variant="elevated" className="max-w-md w-full text-center space-y-4">
        <h2 className="text-xl font-bold font-heading text-foreground">
          {isChunkError ? 'App Updated — Refresh Required' : 'Something went wrong'}
        </h2>
        <p className="text-sm text-surface-foreground/70 font-body">
          {isChunkError
            ? 'A newer version of this page was built on the server. Reload the page to continue seamlessly.'
            : error.message || 'An unexpected error occurred while loading this page.'}
        </p>
        <Button onClick={handleRecover} className="w-full cursor-pointer">
          {isChunkError ? 'Reload Page' : 'Try Again'}
        </Button>
      </Card>
    </div>
  );
}

