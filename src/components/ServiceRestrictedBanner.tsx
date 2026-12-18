import { useEffect, useState } from "react";
import { STORE_INFO } from "@/lib/business-hours";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const RECHECK_MS = 60_000;
const PAYMENT_REQUIRED = 402;

async function isServiceRestricted(): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return false;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/products?select=id&limit=1`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      cache: "no-store",
    });
    return response.status === PAYMENT_REQUIRED;
  } catch {
    return false;
  }
}

/**
 * Aviso para o cliente quando o banco está bloqueado (HTTP 402).
 * Só consulta de novo enquanto estiver bloqueado, então não gasta tráfego no dia a dia.
 */
export function ServiceRestrictedBanner() {
  const [restricted, setRestricted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      const blocked = await isServiceRestricted();
      if (cancelled) return;
      setRestricted(blocked);
      if (blocked) timer = setTimeout(check, RECHECK_MS);
    };

    void check();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (!restricted) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-[100] bg-amber-500 px-4 py-3 text-center text-sm font-semibold text-black shadow-lg"
    >
      Estamos com uma instabilidade no sistema. Faça seu pedido pelo WhatsApp{" "}
      <a href={STORE_INFO.WHATSAPP_LINK} className="underline" target="_blank" rel="noreferrer">
        {STORE_INFO.WHATSAPP}
      </a>{" "}
      ou direto no balcão. Já estamos resolvendo.
    </div>
  );
}
