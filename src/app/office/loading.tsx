import React from 'react';
import { SteppingInLoader } from '@/components/ui/SteppingInLoader';

export default function OfficeLoading() {
  return (
    <SteppingInLoader
      headline="Stepping into X3M Ideas"
      subline="1st Cannes Lion Winner in Nigeria & Africa"
      statusLabel="Loading Lagos HQ..."
    />
  );
}
