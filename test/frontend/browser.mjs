import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';

export async function launchBrowser(directory) {
  if (tmpdir() !== directory) {
    throw new Error('Chromium temporary directory is outside the run');
  }
  mkdirSync(directory, { mode: 0o700 });
  const { chromium } = await import('@playwright/test');
  return chromium.launchServer({
    host: '127.0.0.1',
    timeout: 15000,
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  });
}

export async function closeBrowser(browser, directory) {
  if (browser) {
    const { pid } = browser.process();
    const signalGroup = (signal) => {
      try {
        process.kill(-pid, signal);
        return true;
      } catch (error) {
        if (error.code !== 'ESRCH') {
          throw error;
        }
        return false;
      }
    };
    const grace = new AbortController();
    try {
      await Promise.race([browser.close(), delay(5000, undefined, { signal: grace.signal })]);
    } catch (error) {
      console.warn('Chromium graceful shutdown failed', error);
    } finally {
      grace.abort();
    }
    // The launcher owns this group, including Chromium descendants that can outlive its leader.
    if (signalGroup(0)) {
      console.warn(`Force-stopping Chromium process group ${pid}`);
      signalGroup('SIGKILL');
      const deadline = performance.now() + 3000;
      while (signalGroup(0)) {
        if (performance.now() >= deadline) {
          throw new Error(`Chromium process group ${pid} survived cleanup`);
        }
        await delay(25);
      }
    }
  }
  rmSync(directory, { force: true, recursive: true });
  if (existsSync(directory)) {
    throw new Error(`Browser temporary files remain at ${directory}`);
  }
  if (browser) {
    console.log('Chromium process group terminated and temporary profiles removed');
  }
}
