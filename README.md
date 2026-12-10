# Mesa

Web mobile-first para guardar restaurantes (por ciudad y tipo de comida), marcarlos como visitados, valorarlos y compartirlos con tu pareja o amigos. El mapa es la pantalla de inicio.

## Stack
- **Front** (`web/`): Vite, React 19, TypeScript, React Router, TanStack Query, Tailwind 4, MapLibre GL (teselas OpenFreeMap), PWA.
- **Back** (`supabase/`): Supabase, esquema `mesa` (Postgres + RLS), Storage `mesa-photos`, Edge Function `mesa-resolve-maps`.

## Desarrollo
```bash
cd web
cp .env.example .env.local   # URL y clave pública (publishable) de Supabase
npm install
npm run dev
```

Otros comandos: `npx tsc -b`, `npx oxlint`, `npx vitest run`, `npm run build`.

## Base de datos
Las migraciones están en `supabase/migrations/` y se aplican en orden. El esquema `mesa` debe estar en *Settings → Data API → Exposed schemas*.
