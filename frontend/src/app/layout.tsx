import type { Metadata } from 'next';
import './globals.css';
import "../bones/registry"
export const metadata: Metadata = {
  title: 'Reply Queue',
  description: 'A single daily feed of conversations you owe replies to.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
