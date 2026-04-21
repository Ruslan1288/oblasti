import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';
import BottomNav from '@/components/BottomNav';
import { ThemeSync } from '@/components/ThemeSync';
import { OnboardingModal } from '@/components/OnboardingModal';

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk" className={`${geist.variable} h-full antialiased dark`} suppressHydrationWarning>
      <head>
        {/* Read theme from localStorage before paint to avoid flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=JSON.parse(localStorage.getItem('app_settings')||'{}');if(s.theme==='light'){document.documentElement.classList.remove('dark');}else{document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full bg-background text-text-1">
        <ThemeSync />
        <OnboardingModal />
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
