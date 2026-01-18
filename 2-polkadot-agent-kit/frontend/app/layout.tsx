import type { Metadata } from 'next';
import './globals.css';
import '@luno-kit/ui/styles.css';
import Providers from '@/app/providers';

export const metadata: Metadata = {
  title: 'Polkadot Staking Agent - AI-Powered Nomination Pool Staking',
  description: 'An AI-powered application for managing nomination pool staking on Polkadot, built with Polkadot Agent Kit and LunoKit',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
