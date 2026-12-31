import type { ReactNode } from 'react';
import { BrainCircuit } from 'lucide-react';
import Link from 'next/link';
import styles from './AuthForm.module.css';

export default function AuthLayout({
  title,
  description,
  footer,
  link,
  linkText,
  children,
}: {
  title: string;
  description: string;
  footer: string;
  link: string;
  linkText: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.page} data-pilot>
      <div className={styles.card}>
        <div className={styles.icon}>
          <BrainCircuit size={26} aria-hidden="true" />
        </div>
        <div className={styles.heading}>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {children}
        <div className={styles.footer}>
          <span>{footer}</span> <Link href={link}>{linkText}</Link>
        </div>
      </div>
    </main>
  );
}
