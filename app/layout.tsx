import type { Metadata } from "next";
import Header from '@/components/Header';
import './globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 antialiased">
        <Header />
        {/* Added pt-24 to push content below the fixed header */}
        <div className="pt-24">
          {children}
        </div>
      </body>
    </html>
  );
}