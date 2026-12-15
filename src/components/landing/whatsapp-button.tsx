import { MessageCircle } from 'lucide-react';
import { formatPhone, whatsappUrl } from '@/lib/site-contacts';

/** Botão fixo no canto inferior esquerdo da página inicial: abre uma conversa no WhatsApp. */
export function WhatsAppButton({ number }: { number: string | null }) {
  if (!number) return null;
  return (
    <a
      href={whatsappUrl(number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Falar connosco no WhatsApp (${formatPhone(number)})`}
      title="Falar connosco no WhatsApp"
      className="group fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] p-3.5 text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 sm:left-6 sm:bottom-6"
    >
      <MessageCircle className="h-6 w-6" aria-hidden />
      <span className="hidden pr-1 text-sm font-semibold sm:inline">WhatsApp</span>
    </a>
  );
}
