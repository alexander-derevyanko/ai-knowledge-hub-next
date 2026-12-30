'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, LayoutDashboard, MessageSquare } from 'lucide-react';

import styles from './Sidebar.module.css';

const navigation = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Documents', path: '/documents', icon: BookOpen },
  { name: 'AI Chat', path: '/chat', icon: MessageSquare },
];

export function SidebarNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className={styles.navigation}>
      {navigation.map(({ name, path, icon: Icon }) => {
        const active = pathname === path || pathname.startsWith(`${path}/`);

        return (
          <Link
            key={path}
            href={path}
            aria-current={active ? 'page' : undefined}
            className={active ? styles.active : undefined}
            onClick={onNavigate}
          >
            <Icon size={19} aria-hidden="true" />
            <span>{name}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <Link href="/dashboard" className={styles.brand}>
        <span className={styles.brandIcon}>
          <BookOpen size={19} aria-hidden="true" />
        </span>
        <span>AI Knowledge Hub</span>
      </Link>
      <SidebarNavigation />
    </aside>
  );
}
