import { Russo_One, Onest } from 'next/font/google';
import Link from 'next/link';
import { AuthProvider } from '@/lib/auth';
import NavAuth from '@/components/NavAuth';
import './globals.css';

const russo = Russo_One({ weight: '400', subsets: ['latin', 'cyrillic'], variable: '--font-russo' });
const onest = Onest({ subsets: ['latin', 'cyrillic'], variable: '--font-onest' });

export const metadata = { title: 'Fight Card', description: 'Расписание боёв и трансляция турнира' };

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${russo.variable} ${onest.variable}`}>
      <body className="min-h-screen antialiased">
        <AuthProvider>
        <nav className="border-b border-line bg-paper">
          <div className="mx-auto flex max-w-4xl items-center gap-6 px-4 py-3 sm:px-6">
            <Link href="/" className="font-display text-xl">Fight Card</Link>
            <Link href="/" className="text-steel hover:text-ink">Турнир</Link>
            <Link href="/fighters" className="text-steel hover:text-ink">Бойцы</Link>
            <Link href="/archive" className="text-steel hover:text-ink">Архив</Link>
            <Link href="/compare" className="text-steel hover:text-ink">Сравнение</Link>
            <NavAuth />
          </div>
        </nav>
        {children}
        </AuthProvider>
      </body>
    </html>
  );
}
