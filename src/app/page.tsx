
"use client"

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAppContext } from '@/context/app-context';

export default function RootPage() {
  const router = useRouter();
  const { user, loadingAuth } = useAppContext();

  useEffect(() => {
    if (!loadingAuth) {
      if (user) {
        router.replace('/home');
      } else {
        router.replace('/welcome');
      }
    }
  }, [user, loadingAuth, router]);

  return null; // Or a loading spinner
}

