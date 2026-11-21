import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SafeSpace 2026 — Admin Portal',
  description: 'Super Administrator Console for SafeSpace 2026 personal safety platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-bg text-text-primary font-sans antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
