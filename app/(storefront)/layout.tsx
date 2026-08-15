'use client';

import { ReactNode } from 'react';
import { CartProvider } from '@/lib/CartContext';

export default function StorefrontRootLayout({ children }: { children: ReactNode }) {
  return (
    <CartProvider>{children}</CartProvider>
  );
}
