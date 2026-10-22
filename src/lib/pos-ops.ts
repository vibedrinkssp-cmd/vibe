import { supabase } from '@/integrations/supabase/client-safe';
import { resolveSessionToken } from '@/lib/caderneta';

// Estoque, dose de energético, cigarro solto e saque só são chamáveis via
// service role (RPCs públicas sem checagem de quem chama — achado da auditoria).
// Tudo passa pela edge function pos-ops, que valida e limita os valores.
// Retorna a mensagem de erro, ou null se deu certo.
type PosOp =
  | { action: 'deduct-product-stock'; product_id: string; quantity: number }
  | { action: 'energy-dose'; product_id: string; doses: number }
  | { action: 'sell-loose-cigarette'; pack_id: string; quantity: number }
  | { action: 'cash-withdrawal'; amount: number; payment_method: string; notes: string | null };

async function invokePosOps(op: PosOp): Promise<string | null> {
  const sessionToken = resolveSessionToken(null);
  const { data, error } = await supabase.functions.invoke('pos-ops', {
    body: { ...op, ...(sessionToken ? { sessionToken } : {}) },
  });
  if (error) return error.message || 'Erro na operação';
  if (!data?.success) return data?.error || 'Erro na operação';
  return null;
}

export const deductProductStock = (productId: string, quantity: number) =>
  invokePosOps({ action: 'deduct-product-stock', product_id: productId, quantity });

export const consumeEnergyDose = (productId: string, doses: number) =>
  invokePosOps({ action: 'energy-dose', product_id: productId, doses });

export const sellLooseCigarette = (packId: string, quantity: number) =>
  invokePosOps({ action: 'sell-loose-cigarette', pack_id: packId, quantity });

export const registerCashWithdrawal = (amount: number, paymentMethod: string, notes: string | null) =>
  invokePosOps({ action: 'cash-withdrawal', amount, payment_method: paymentMethod, notes });
