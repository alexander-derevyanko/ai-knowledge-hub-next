'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { ChevronDown } from 'lucide-react';

import LogoutButton from '@/features/auth/components/LogoutButton/LogoutButton';
import styles from './UserMenu.module.css';

export default function UserMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    function outside(event: MouseEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }

    document.addEventListener('mousedown', outside);

    return () => document.removeEventListener('mousedown', outside);
  }, []);

  return (
    <div
      className={styles.root}
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        className={styles.trigger}
        type="button"
        aria-expanded={open}
        aria-controls="account-panel"
        onClick={() => setOpen(!open)}
      >
        <span className={styles.avatar}>A</span>
        <span>Alex</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div id="account-panel" className={styles.panel}>
          <div className={styles.profile}>
            <strong>Alex</strong>
            <span>alex@example.com</span>
          </div>
          <label className={styles.label} htmlFor="appearance">
            Appearance
          </label>
          <select
            id="appearance"
            className={styles.select}
            value={theme ?? 'system'}
            onChange={(event) => setTheme(event.target.value)}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <Link href="/settings" className={styles.link} onClick={() => setOpen(false)}>
            Settings
          </Link>
          <div className={styles.logout}>
            <LogoutButton setIsOpen={setOpen} />
          </div>
        </div>
      )}
    </div>
  );
}
