# Deploy do Vibe Drinks

## Como o site vai ao ar
- Hospedagem: **Vercel** (projeto `vibedrinks-novo`). Todo `git push` na branch `master` publica sozinho.
- A CLI da Vercel não tem acesso a este projeto: publique só por push.
- Domínio: `adegavibedrinks.com.br` (registro e DNS na HostGator; e-mail Titan). Conferir a renovação todo mês de dezembro.
- Banco/Auth/Storage: **Supabase**, projeto `msbbdwmygabidjngsanv` (plano Free). Acompanhar egress e logs no painel.

## Variáveis de ambiente (Vercel)
| Variável | Descrição |
|----------|-----------|
| `VITE_SUPABASE_URL` | `https://msbbdwmygabidjngsanv.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública (anon) do Supabase |
| `VITE_GOOGLE_MAPS_KEY` | Opcional, para mapas |

## Antes de publicar
```bash
npx tsc --noEmit   # tipos
npx vitest run   # testes (inclui store-hours)
npm run build      # build de produção
```

## Roteamento e cabeçalhos
`vercel.json` tem o rewrite das rotas do React para `/index.html`, o cache de `/assets` e os cabeçalhos de segurança
(`X-Frame-Options`, `Content-Security-Policy: frame-ancestors`, `Referrer-Policy`, `Permissions-Policy` liberando câmera,
microfone e localização só para o próprio site).

## Problemas comuns
- **Página em branco/404**: conferir o rewrite em `vercel.json`.
- **Loja não responde / aviso de bloqueio (402)**: o Supabase passou do limite do plano Free; ver uso no painel.
- **Horário errado**: `src/lib/store-hours.ts` (novo horário vale a partir de 01/01/2027).
