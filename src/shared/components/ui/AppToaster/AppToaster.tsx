'use client';

import { Toaster } from 'sonner';

export default function AppToaster() {
  return (
    <Toaster
      position="bottom-right"
      richColors
      closeButton
      duration={4000}
      visibleToasts={3}
      style={{ zIndex: 150 }}
    />
  );
}
