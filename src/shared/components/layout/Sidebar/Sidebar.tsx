'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { BookOpen, LayoutDashboard, Menu, MessageSquare, X } from 'lucide-react';

import type { UserIdentity } from '@/features/auth/types/auth';
import UserMenu from '@/shared/components/ui/UserMenu/UserMenu';
import styles from './Sidebar.module.css';

const navigation = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Documents', path: '/documents', icon: BookOpen },
  { name: 'AI Chat', path: '/chat', icon: MessageSquare },
];

function SidebarContent({ user, onNavigate }: { user: UserIdentity; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <>
      <Link href="/dashboard" className={styles.brand} onClick={onNavigate}>
        <span className={styles.brandIcon}>
          <BookOpen size={19} aria-hidden="true" />
        </span>
        <span>AI Knowledge Hub</span>
      </Link>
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
      <div className={styles.footer}>
        <UserMenu user={user} onNavigate={onNavigate} />
      </div>
    </>
  );
}

export default function Sidebar({ user }: { user: UserIdentity }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className={styles.sidebar} data-pilot>
        <SidebarContent user={user} />
      </aside>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger className={styles.menuButton} aria-label="Open navigation">
          <Menu size={21} aria-hidden="true" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content
            className={styles.drawer}
            data-pilot
            onEscapeKeyDown={(event) => {
              if (document.activeElement?.closest('[data-account-open]')) {
                event.preventDefault();
              }
            }}
          >
            <div className={styles.drawerHeader}>
              <Dialog.Title>Navigation</Dialog.Title>
              <Dialog.Close className={styles.closeButton} aria-label="Close navigation">
                <X size={21} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className={styles.srOnly}>
              Choose a workspace page.
            </Dialog.Description>
            <SidebarContent user={user} onNavigate={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
