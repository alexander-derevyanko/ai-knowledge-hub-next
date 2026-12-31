import { Suspense } from 'react';
import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/features/auth/lib/current-user';
import AppLayout from '@/shared/components/layout/AppLayout/AppLayout';
import styles from '@/shared/components/layout/AppLayout/AppLayout.module.css';

async function ProtectedLayoutContent({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return <AppLayout user={{ name: user.name, email: user.email }}>{children}</AppLayout>;
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div role="status" className={styles.loading}>
          Loading...
        </div>
      }
    >
      <ProtectedLayoutContent>{children}</ProtectedLayoutContent>
    </Suspense>
  );
}
