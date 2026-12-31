import type { UserIdentity } from '@/features/auth/types/auth';

import Sidebar from '../Sidebar/Sidebar';
import styles from './AppLayout.module.css';

type AppLayoutProps = { children: React.ReactNode; user: UserIdentity };

export default function AppLayout({ children, user }: AppLayoutProps) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main-content">
        Skip to content
      </a>
      <Sidebar user={user} />
      <main id="main-content" className={styles.main}>
        {children}
      </main>
    </div>
  );
}
