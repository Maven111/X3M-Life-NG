'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';

export function LogoutButton({ className = '' }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/auth?mode=login');
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleLogout}
      disabled={loading}
      className={`cursor-pointer font-body font-semibold transition-all duration-200 hover:bg-brand-gradient-primary hover:text-brand-white hover:border-transparent hover:shadow-elevation-3 hover:-translate-y-0.5 active:translate-y-0 ${className}`}
    >
      {loading ? 'Signing Out...' : 'Sign Out'}
    </Button>
  );
}

