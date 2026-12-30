import styles from './DashboardSkeleton.module.css';

export default function DashboardSkeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-label="Loading dashboard">
      <span className={styles.srOnly}>Loading dashboard</span>
      <div className={styles.header} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className={styles.stats} aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <div key={item}>
            <span />
            <span />
            <span />
          </div>
        ))}
      </div>
      <div className={styles.list} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
