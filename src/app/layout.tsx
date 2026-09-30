import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { RootProvider } from '@/components/layout/root-provider';

export const metadata: Metadata = {
  title: 'Vehicle Booking',
  description: 'Manage your vehicle bookings with ease.',
  applicationName: 'Vehicle Booking',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Vehicle Booking',
  },
  icons: {
    icon: [
      {
        url: '/icons/icon-192.png?v=2',
        type: 'image/png',
        sizes: '192x192',
      },
      {
        url: '/icons/icon-512.png?v=2',
        type: 'image/png',
        sizes: '512x512',
      },
    ],
    shortcut: '/icons/icon-192.png?v=2',
    apple: '/icons/apple-touch-icon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@400;700&family=Noto+Sans:wght@400;700&family=Playfair+Display:wght@700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <RootProvider>{children}</RootProvider>
        <Toaster />
      </body>
    </html>
  );
}
