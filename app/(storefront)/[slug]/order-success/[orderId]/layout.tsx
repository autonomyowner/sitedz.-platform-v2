import type { Metadata } from 'next';
import { ReactNode } from 'react';

// Order confirmation pages expose per-order details and must never be indexed.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function OrderSuccessLayout({ children }: { children: ReactNode }) {
  return children;
}
