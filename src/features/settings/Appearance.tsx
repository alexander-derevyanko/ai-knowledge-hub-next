'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';

import styles from './SettingsPage.module.css';

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function Appearance() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  return (
    <div className={styles.options} role="group" aria-label="Appearance">
      {['light', 'dark', 'system'].map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={mounted && theme === option}
          onClick={() => setTheme(option)}
        >
          {option[0].toUpperCase() + option.slice(1)}
        </button>
      ))}
    </div>
  );
}
