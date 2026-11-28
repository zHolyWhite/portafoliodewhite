# portafoliodewhite

Mi portafolio personal, hecho con Astro + Svelte + Tailwind.

## Correrlo en local

```bash
npm install
cp .env.example .env
npm run dev
```

## Variables de entorno

| Variable | Pa' qué |
| --- | --- |
| `PUBLIC_GITHUB_USERNAME` | Widget de GitHub |
| `PUBLIC_DISCORD_USER_ID` | Avatar, presencia de Discord y Spotify (via [Lanyard](https://github.com/Phineas/lanyard), tienes que estar en su server) |
| `PUBLIC_SUPABASE_URL` | Contador de visitas y libro de visitas |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Lo mismo, la key publica |

Sin las de Supabase el sitio funciona igual, solo que esos dos widgets dicen que no estan configurados.

## Scripts

- `npm run dev` levanta el server
- `npm run build` genera el sitio en `dist/`
- `npx astro check` revisa los tipos
