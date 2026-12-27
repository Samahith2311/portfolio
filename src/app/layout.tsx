import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { profile } from '@/data/profile';
import { themeScript } from '@/lib/theme-script';
import './globals.css';

const mona = localFont({
  src: '../fonts/mona-sans.woff2',
  weight: '200 900',
  declarations: [{ prop: 'font-stretch', value: '75% 125%' }],
  variable: '--font-mona',
});

const redHat = localFont({
  src: '../fonts/red-hat-mono.woff2',
  weight: '400 600',
  variable: '--font-red-hat',
  preload: false,
});

const description = `Founder of Handshake NFC and Computer Science student at ${profile.college}, class of ${profile.classOf}. I build software end to end.`;

export const metadata: Metadata = {
  title: profile.name,
  description,
  openGraph: { title: profile.name, description, type: 'website' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e8eee3' },
    { media: '(prefers-color-scheme: dark)', color: '#1b342c' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${mona.variable} ${redHat.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans text-base antialiased">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
