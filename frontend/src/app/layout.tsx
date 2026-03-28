import type { Metadata } from 'next';
import './globals.css';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import Link from 'next/link';
import { KeyEntryModal } from '@/components/KeyEntryModal';

export const metadata: Metadata = {
  title: 'Conversational BI',
  description: 'Ask questions about your database in plain English',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">
        <nav className="bg-gray-900 text-white px-6 py-3 flex items-center gap-6 shadow">
          <span className="font-semibold text-blue-400">BI</span>
          <Link href="/connect" className="text-sm hover:text-gray-300">Connect</Link>
          <Link href="/query" className="text-sm hover:text-gray-300">Query</Link>
          <Link href="/dashboard" className="text-sm hover:text-gray-300">Dashboard</Link>
        </nav>
        <main className="p-6 max-w-6xl mx-auto">{children}</main>
        <KeyEntryModal />
      </body>
    </html>
  );
}
