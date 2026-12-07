import { Suspense } from 'react';
import { AppLoading, UnifiedLogin } from '@/components/operations/ui';

export default function LoginPage() {
  return (
    <Suspense fallback={<AppLoading type="member" />}>
      <UnifiedLogin />
    </Suspense>
  );
}
