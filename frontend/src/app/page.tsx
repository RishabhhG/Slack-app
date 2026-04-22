import { Suspense } from 'react';
import InboxPage from '@/components/InboxPage';

export default function Page() {
  return (
    <Suspense fallback={<div style={{ padding: 40, color: 'var(--text3)' }}>Loading…</div>}>
      <InboxPage />
    </Suspense>
  );
}
