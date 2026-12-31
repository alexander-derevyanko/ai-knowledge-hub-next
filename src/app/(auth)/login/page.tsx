import { Suspense } from 'react';
import { redirect } from 'next/navigation';

import LoginForm from '@/features/auth/components/LoginForm/LoginForm';
import AuthSkeleton from '@/features/auth/components/AuthForm/AuthSkeleton';
import { getCurrentUser } from '@/features/auth/lib/current-user';

async function LoginPageContent() {
  const user = await getCurrentUser();

  if (user) {
    redirect('/dashboard');
  }

  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <LoginPageContent />
    </Suspense>
  );
}
