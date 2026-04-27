import type { Metadata } from 'next';
import './globals.css';
import { AdminProvider } from '@/context/AdminContext';

export const metadata: Metadata = {
  title: 'SunPay Admin',
  description: 'SunPay Administration Dashboard',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ fontFamily: "'Lexend', sans-serif" }}>
        <AdminProvider>
          {children}
        </AdminProvider>
      </body>
    </html>
  );
}
