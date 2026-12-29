import { Inter } from 'next/font/google';
import './globals.css';
import { AdminProvider } from '@/context/AdminContext';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata = {
  title: 'YatraCore Admin · Normal Admin CMS',
  description: 'Event, trip, booking, blog, lead, and support management console for YatraCore.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AdminProvider>{children}</AdminProvider>
      </body>
    </html>
  );
}
