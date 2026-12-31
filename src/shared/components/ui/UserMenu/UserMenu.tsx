'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { ChevronUp, Moon, Sun } from 'lucide-react';

import type { UserIdentity } from '@/features/auth/types/auth';
import LogoutButton from '@/features/auth/components/LogoutButton/LogoutButton';
import styles from './UserMenu.module.css';

export default function UserMenu({
  user,
  onNavigate,
}: {
  user: UserIdentity;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    function outside(event: MouseEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', outside);

    return () => document.removeEventListener('mousedown', outside);
  }, []);

  return (
    <div
      className={styles.root}
      ref={root}
      data-account-open={open ? '' : undefined}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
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
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {user.name.trim().charAt(0).toUpperCase() || user.email.charAt(0).toUpperCase()}
        </span>
        <span className={styles.name}>{user.name}</span>
        <ChevronUp size={16} aria-hidden="true" />
      </button>
      {open && (
        <div id={panelId} className={styles.panel}>
          <div className={styles.profile}>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <div className={styles.label}>Appearance</div>
          <div className={styles.appearance} role="group" aria-label="Appearance">
            <button
              type="button"
              aria-label="Light appearance"
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              <Sun size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Dark appearance"
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              <Moon size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-pressed={theme === 'system'}
              onClick={() => setTheme('system')}
            >
              System
            </button>
          </div>
          <Link
            href="/settings"
            className={styles.link}
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
          >
            Settings
          </Link>
          <div className={styles.logout}>
            <LogoutButton
              setIsOpen={(value) => {
                setOpen(value);

                if (!value) {
                  onNavigate?.();
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
