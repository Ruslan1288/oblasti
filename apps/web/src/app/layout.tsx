import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Області — Україна Цифрова',
  description: 'Повітряні тривоги, графіки відключення світла',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Області',
  },
};

export const viewport = {
  themeColor: '#0A0A0A',
};

import BottomNav from '@/components/BottomNav';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#0A0A0A]">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
