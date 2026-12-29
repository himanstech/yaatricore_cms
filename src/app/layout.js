import './globals.css';
import { AdminProvider } from '@/context/AdminContext';

export const metadata = {
  title: 'YatraCore Admin · Normal Admin CMS',
  description: 'Event, trip, booking, blog, lead, and support management console for YatraCore.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <AdminProvider>{children}</AdminProvider>
      </body>
    </html>
  );
}
