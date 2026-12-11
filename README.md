# Fight Card

```
npm install
npm run dev
```
Открой http://localhost:3000. Ключи Supabase лежат в `.env.local`
(на Vercel добавь те же две переменные в Project Settings → Environment Variables).

## Настройки в Supabase Dashboard (один раз)

1. Authentication → Sign In / Providers → Email: выключи «Confirm email», иначе регистрация зрителей потребует письма.
2. Edge Functions → Secrets: добавь `ANTHROPIC_API_KEY` (нужен только для ИИ-сводок боёв).
3. Vercel: в Project Settings → Environment Variables добавь две переменные из `.env.local`.
