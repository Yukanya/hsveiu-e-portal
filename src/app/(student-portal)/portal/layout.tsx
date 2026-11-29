import React from 'react';
import { PublicPortalShell } from '@/components/public/public-portal-shell';

export default function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PublicPortalShell>{children}</PublicPortalShell>;
}
