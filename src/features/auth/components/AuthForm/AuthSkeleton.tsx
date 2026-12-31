import styles from './AuthForm.module.css';

export default function AuthSkeleton() {
  return (
    <main className={styles.page} data-pilot>
      <div className={styles.card} role="status" aria-label="Loading authentication form">
        <span className={styles.srOnly}>Loading authentication form</span>
        <div className={styles.skeleton} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </main>
  );
}
