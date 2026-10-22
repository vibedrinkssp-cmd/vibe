import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Sempre 200 com { success, error }: supabase.functions.invoke mostra a
// mensagem real em vez de "non-2xx status code".
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// deduct_product_stock, auto_consume_energy_dose, sell_loose_cigarette e
// create_cash_transaction rodavam com a anon key pública sem checar quem
// chamava (achado da auditoria de 2026-09-23). Esta função é o único caminho
// que ainda pode chamá-las (service role):
//  - estoque/dose de energético: usadas pelo site do cliente também, então só
//    validam UUID e limitam a quantidade;
//  - cigarro solto e saque: exigem sessão de staff (admin/pdv).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_QTY_PER_CALL = 50;
const STAFF_ROLES = new Set(["admin", "pdv"]);
const WITHDRAWAL_METHODS = new Set(["pix", "card_credit", "card_debit", "vr"]);
const MAX_WITHDRAWAL = 5000;

type Admin = ReturnType<typeof createClient>;

async function hasStaffSession(admin: Admin, sessionToken: unknown, authHeader: string | null) {
  if (typeof sessionToken === "string" && sessionToken) {
    const { data } = await (admin.from("sessions") as any)
      .select("role")
      .eq("token", sessionToken)
      .eq("is_active", true)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (data && STAFF_ROLES.has(data.role)) return true;
  }
  if (authHeader?.startsWith("Bearer ")) {
    const { data: userData } = await admin.auth.getUser(authHeader.replace("Bearer ", ""));
    if (userData?.user) {
      const { data: roles } = await (admin.from("user_roles") as any)
        .select("role")
        .eq("user_id", userData.user.id);
      if ((roles ?? []).some((r: { role: string }) => STAFF_ROLES.has(r.role))) return true;
    }
  }
  return false;
}

const isQty = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= 1 && (v as number) <= MAX_QTY_PER_CALL;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const { action } = body;

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let rpc: { name: string; args: Record<string, unknown> };

    switch (action) {
      case "deduct-product-stock":
        if (!isUuid(body.product_id) || !isQty(body.quantity)) {
          return jsonResponse({ success: false, error: "Produto ou quantidade inválidos" });
        }
        rpc = { name: "deduct_product_stock", args: { p_product_id: body.product_id, p_quantity: body.quantity } };
        break;
      case "energy-dose":
        if (!isUuid(body.product_id) || !isQty(body.doses)) {
          return jsonResponse({ success: false, error: "Produto ou doses inválidos" });
        }
        rpc = { name: "auto_consume_energy_dose", args: { p_product_id: body.product_id, p_doses: body.doses } };
        break;
      case "sell-loose-cigarette":
        if (!isUuid(body.pack_id) || !isQty(body.quantity)) {
          return jsonResponse({ success: false, error: "Maço ou quantidade inválidos" });
        }
        if (!(await hasStaffSession(admin, body.sessionToken, req.headers.get("authorization")))) {
          return jsonResponse({ success: false, error: "Sessão inválida. Faça login novamente." });
        }
        rpc = { name: "sell_loose_cigarette", args: { p_pack_id: body.pack_id, p_quantity: body.quantity } };
        break;
      case "cash-withdrawal": {
        const { amount, payment_method, notes } = body;
        if (!Number.isFinite(amount) || amount < 5 || amount > MAX_WITHDRAWAL || amount % 5 !== 0) {
          return jsonResponse({ success: false, error: "Valor deve ser múltiplo de R$ 5" });
        }
        if (!WITHDRAWAL_METHODS.has(payment_method)) {
          return jsonResponse({ success: false, error: "Forma de pagamento inválida" });
        }
        if (!(await hasStaffSession(admin, body.sessionToken, req.headers.get("authorization")))) {
          return jsonResponse({ success: false, error: "Sessão inválida. Faça login novamente." });
        }
        rpc = {
          name: "create_cash_transaction",
          args: {
            p_type: "saque",
            p_amount: amount,
            p_payment_method: payment_method,
            p_responsible: "PDV",
            p_notes: typeof notes === "string" ? notes.slice(0, 300) : null,
          },
        };
        break;
      }
      default:
        return jsonResponse({ success: false, error: "Ação inválida" });
    }

    const { error } = await admin.rpc(rpc.name, rpc.args);
    // Erros de negócio (ex.: "Saldo insuficiente") voltam com 200 pra UI mostrar.
    if (error) return jsonResponse({ success: false, error: error.message });
    return jsonResponse({ success: true });
  } catch (err) {
    console.error("pos-ops internal error", err);
    return jsonResponse({ success: false, error: "Erro interno" }, 500);
  }
});
