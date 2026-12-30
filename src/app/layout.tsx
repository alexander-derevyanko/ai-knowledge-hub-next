import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';

import './globals.css';

import AppToaster from '@/shared/components/ui/AppToaster/AppToaster';
import ThemeProvider from '@/shared/components/layout/AppLayout/ThemeProvider';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'AI Knowledge Hub',
    template: '%s | AI Knowledge Hub',
  },
  description: 'Your personal AI knowledge workspace.',
  openGraph: {
    title: 'AI Knowledge Hub',
    description: 'Your personal AI knowledge workspace.',
    siteName: 'AI Knowledge Hub',
    type: 'website',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        <ThemeProvider>
          {children}
          <AppToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
