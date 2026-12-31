import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/features/auth/lib/current-user';

import Appearance from './Appearance';
import styles from './SettingsPage.module.css';

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className={styles.page} data-pilot>
      <header>
        <h1>Settings</h1>
        <p>Manage your account and preferences.</p>
      </header>
      <section className={styles.card} aria-labelledby="appearance">
        <h2 id="appearance">Appearance</h2>
        <p>Choose how the application looks on this device.</p>
        <Appearance />
      </section>
      <section className={styles.card} aria-labelledby="account">
        <h2 id="account">Account</h2>
        <p>Your account details are read-only.</p>
        <dl>
          <dt>Name</dt>
          <dd>{user.name}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </dl>
      </section>
    </div>
  );
}
