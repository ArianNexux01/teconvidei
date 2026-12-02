# Te Convidei: Web

Frontend da plataforma de gestão de convidados para casamentos e eventos. Next.js 14 (App Router),
React 18, TypeScript, Tailwind e React Query. Precisa da API em `../backend`.

## Arrancar

```bash
cp .env.example .env.local   # NEXT_PUBLIC_API_URL, por omissão http://localhost:3001
npm install
npm run dev                  # http://localhost:3000
```

## Páginas

| Rota | Quem | O que é |
|---|---|---|
| `/` | todos | landing page (os preços vêm da API) |
| `/auth/login`, `/auth/register`, `/auth/register-vendor` | todos | autenticação |
| `/rsvp/<token>` | convidado, sem conta | resposta ao convite |
| `/validate-invite/<token>` | organizador | validação do QR Code à entrada (exige sessão) |
| `/dashboard/...` | organizador e fornecedor | gestão do evento, plano e pagamento |
| `/admin/...` | administrador | estatísticas da plataforma, utilizadores, eventos, modelos de convite |
| `/checkout/simulado/<id>` | desenvolvimento | pagamento simulado (só com `PAYMENTS_SIMULATE=true` na API) |

## Notas

- A sessão vem sempre do servidor (`/auth/me`). A proteção das páginas é só para a experiência: o que
  protege os dados é a API.
- Os tokens ficam em `localStorage`. Isto expõe-os a XSS: se a plataforma passar a mostrar conteúdo
  de terceiros, mudar para cookies `httpOnly` é o passo seguinte.
- As pré-visualizações dos modelos de convite estão em `public/templates/<nome>.png`.
- Cores e tipografia da marca estão em `tailwind.config.ts` (`paper`, `ink`, `brand`, `sand`).

## Produção

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.exemplo.ao -t teconvidei-web .
docker run -p 3000:3000 teconvidei-web
```

O endereço da API é incorporado no build.
