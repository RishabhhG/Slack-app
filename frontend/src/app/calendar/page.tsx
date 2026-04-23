import { Suspense } from 'react';
import CalendarPage from '@/components/CalendarPage';

export default function Page() {
  return (
    <Suspense fallback={<div style={{ padding: 40, color: 'var(--ink-faint)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>Loading…</div>}>
      <CalendarPage />
    </Suspense>
  );
}