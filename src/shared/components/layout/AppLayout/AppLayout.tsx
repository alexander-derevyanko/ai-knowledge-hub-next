import Header from '../Header/Header';
import Sidebar from '../Sidebar/Sidebar';
import styles from './AppLayout.module.css';

type AppLayoutProps = { children: React.ReactNode };

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main-content">
        Skip to content
      </a>
      <Sidebar />
      <div className={styles.workspace}>
        <Header />
        <main id="main-content" className={styles.main}>
          {children}
        </main>
      </div>
    </div>
  );
}
