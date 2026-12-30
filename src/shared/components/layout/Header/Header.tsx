'use client';

import { useState } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';

import { SidebarNavigation } from '@/shared/components/layout/Sidebar/Sidebar';
import UserMenu from '@/shared/components/ui/UserMenu/UserMenu';
import styles from './Header.module.css';

export default function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header className={styles.header}>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger className={styles.menuButton} aria-label="Open navigation">
          <Menu size={21} aria-hidden="true" />
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content className={styles.drawer}>
            <div className={styles.drawerHeader}>
              <Dialog.Title>Navigation</Dialog.Title>
              <Dialog.Close className={styles.closeButton} aria-label="Close navigation">
                <X size={21} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className={styles.srOnly}>
              Choose a workspace page.
            </Dialog.Description>
            <SidebarNavigation onNavigate={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Link href="/dashboard" className={styles.brand}>
        AI Knowledge Hub
      </Link>
      <UserMenu />
    </header>
  );
}
