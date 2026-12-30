import Link from 'next/link';
import { ArrowRight, BookOpen, Database, MessageCircle } from 'lucide-react';

import DocumentCard from '@/shared/components/ui/DocumentCard/DocumentCard';
import { fetchDocuments } from '@/features/dashboard/api/documentsApi';
import { formatFileSize } from '@/shared/utils/formatFileSize';
import { DASHBOARD_STATS, DashboardStats } from './dashboard.constants';
import styles from './DashboardPage.module.css';

export default async function DashboardPage() {
  const documents = await fetchDocuments();

  const stats = DASHBOARD_STATS.map((stat) => {
    switch (stat.id) {
      case DashboardStats.Documents:
        return { ...stat, value: documents.length, icon: BookOpen, caption: 'In your workspace' };
      case DashboardStats.Questions:
        return { ...stat, value: '-', icon: MessageCircle, caption: 'Ask your knowledge base' };
      case DashboardStats.Storage:
        return {
          ...stat,
          value: formatFileSize(documents.reduce((total, doc) => total + doc.sizeBytes, 0)),
          icon: Database,
          caption: 'Across your documents',
        };
    }
  });

  return (
    <div className={styles.dashboard} data-pilot>
      <header className={styles.heading}>
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, Alex. Your knowledge, all in one place.</p>
        </div>
        <Link href="/documents" className={styles.primary}>
          View documents <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </header>
      <section className={styles.stats} aria-label="Statistics">
        {stats.map(({ id, title, value, icon: Icon, caption }) => (
          <article className={styles.stat} key={id}>
            <div className={styles.statTop}>
              <span>{title}</span>
              <span className={styles.statIcon}>
                <Icon size={18} aria-hidden="true" />
              </span>
            </div>
            <strong>{value}</strong>
            <p>{caption}</p>
          </article>
        ))}
      </section>
      <section aria-labelledby="recent-documents" className={styles.recent}>
        <div className={styles.sectionHeading}>
          <div>
            <h2 id="recent-documents">Recent Documents</h2>
            <p>A quick look at your workspace.</p>
          </div>
          <Link href="/documents">
            View all <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles.documents}>
          {documents.map((document) => (
            <DocumentCard key={document.id} document={document} href={null} />
          ))}
        </div>
      </section>
    </div>
  );
}
