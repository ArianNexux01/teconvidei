'use client';

import type { ReactNode } from 'react';
import { toast as sonner } from 'sonner';

/**
 * Adaptador: o projeto tinha dois sistemas de avisos e só o Sonner estava montado (em providers.tsx),
 * por isso os avisos de useToast nunca apareciam. Mantém a mesma API e mostra-os pelo Sonner.
 */
interface ToastInput {
  title?: ReactNode;
  description?: ReactNode;
  variant?: 'default' | 'destructive';
}

export function toast({ title, description, variant }: ToastInput) {
  const message = title ?? description ?? '';
  const options = title && description ? { description } : undefined;
  return variant === 'destructive' ? sonner.error(message, options) : sonner.success(message, options);
}

export function useToast() {
  return { toast };
}
