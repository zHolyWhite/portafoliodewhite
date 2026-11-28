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
| `PUBLIC_SUPABASE_URL` | Contador de visitas, libro de visitas y proyectos |
| `PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Lo mismo, la key publica |

Sin las de Supabase el sitio funciona igual, solo que esos widgets dicen que no estan configurados.

Ojo: la key tiene que ser la **publishable / anon**, nunca la `service_role`.

## Panel de proyectos (`/admin`)

Los proyectos ya no van en el codigo, se suben desde `/admin`.

1. En Supabase abre el **SQL Editor** y corre `supabase/projects.sql` (crea la tabla, los permisos y el bucket de imagenes).
2. En **Authentication > Users** crea tu usuario con email y contraseña. Desactiva los registros publicos en **Authentication > Sign In / Providers** (que nadie mas pueda crearse cuenta).
3. Copia el UUID de tu usuario y hazte admin:

```sql
insert into public.admins (user_id) values ('tu-uuid-aqui');
```

4. Entra a `/admin`, logueate y listo: crear, editar, ordenar, ocultar y borrar proyectos, con imagen opcional (max 2 MB).

## Scripts

- `npm run dev` levanta el server
- `npm run build` genera el sitio en `dist/`
- `npx astro check` revisa los tipos
