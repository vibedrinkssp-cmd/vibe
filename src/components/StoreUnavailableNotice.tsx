import { MapPin, MessageCircle, Ban } from 'lucide-react';
import { STORE_INFO } from '@/lib/business-hours';

interface StoreUnavailableNoticeProps {
  /** Endereço vindo das configurações da loja; cai no padrão se vazio. */
  address?: string | null;
  /** "compact" = caixa menor (carrinho); "full" = tela de bloqueio do checkout. */
  variant?: 'full' | 'compact';
}

/** Mostrado quando não dá para entregar: o pagamento online fica bloqueado e o cliente é orientado a comprar no balcão. */
export function StoreUnavailableNotice({ address, variant = 'full' }: StoreUnavailableNoticeProps) {
  const compact = variant === 'compact';
  return (
    <div
      className="rounded-xl border-2 border-red-500 bg-red-600 p-5 text-center text-white"
      role="alert"
      data-testid="notice-loja-indisponivel"
    >
      <p className={`flex items-center justify-center gap-2 font-extrabold leading-tight ${compact ? 'text-lg' : 'text-2xl'}`}>
        <Ban className="h-6 w-6 shrink-0" /> Poxa, infelizmente não conseguimos te atender agora
      </p>
      <p className="mt-2 text-base font-semibold">
        No momento estamos sem entrega e o pagamento online está indisponível. Mas você pode comprar no balcão!
      </p>
      <div className="mt-4 space-y-2 rounded-lg bg-black/25 p-3 text-sm font-medium">
        <p className="flex items-center justify-center gap-2">
          <MapPin className="h-4 w-4 shrink-0" /> {address || STORE_INFO.ADDRESS}
        </p>
        <a
          href={STORE_INFO.WHATSAPP_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 underline"
          data-testid="link-whatsapp-duvidas"
        >
          <MessageCircle className="h-4 w-4 shrink-0" /> Dúvidas? WhatsApp {STORE_INFO.WHATSAPP}
        </a>
      </div>
    </div>
  );
}
