# Léo di House — Site (Vite + React + Supabase)

Site institucional e painel administrativo da Léo di House Negócios Imobiliários.

## Stack
- Vite + React 18
- Supabase (banco, auth, storage)
- Deploy: Vercel

## Rodar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:5173`.

## Variáveis de ambiente

Crie um arquivo `.env` na raiz (já existe um `.env.example` de referência):

```
VITE_SUPABASE_URL=https://uejgkfotdcsyuiugphbe.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon_jwt_aqui
```

No deploy da Vercel, adicione essas duas variáveis em **Settings → Environment Variables**.

## Build

```bash
npm run build
```

Gera a pasta `dist/` pronta para deploy.

## Imagens

Coloque `logo.jpeg` e `leonardo.jpeg` na pasta `public/`.

## Rotas (hash routing)
- `#home` — site público
- `#imovel/:id` — detalhes de um imóvel
- `#admin` — painel administrativo (requer login)
