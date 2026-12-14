/** Tipos do livro de vozes. */

export type TranscriptStatus = 'PENDING' | 'DONE' | 'FAILED' | 'MANUAL' | 'SKIPPED';

export interface VoiceMessage {
  id: string;
  authorName: string;
  audioUrl: string;
  mimeType: string;
  durationSec: number | null;
  listenUrl: string;
  transcript: string | null;
  transcriptStatus: TranscriptStatus;
  transcriptError: string | null;
  includeInBook: boolean;
  photoId: string | null;
  createdAt: string;
  table: { id: string; name: string } | null;
  guest: { id: string; name: string } | null;
  bookPhoto: { id: string; url: string; thumbnailUrl: string | null } | null;
  photoSuggested: boolean;
}

export interface VoiceBookOverview {
  open: boolean;
  transcriptionAvailable: boolean;
  tables: Array<{ id: string; name: string; recordUrl: string; messages: number }>;
  messages: VoiceMessage[];
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '';
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Descarrega um ficheiro recebido da API (PDFs pedidos com autenticação). */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
