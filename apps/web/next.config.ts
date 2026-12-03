import type { NextConfig } from 'next';

/**
 * `NEXT_PUBLIC_API_URL` est inlinée dans le bundle au moment du build.
 * Sur Vercel, l'oublier produirait un site qui appelle `localhost` :
 * on préfère un build en échec avec un message explicite.
 */
const isVercelBuild = process.env.VERCEL === '1';

if (isVercelBuild && !process.env.NEXT_PUBLIC_API_URL?.trim()) {
  throw new Error(
    'NEXT_PUBLIC_API_URL est obligatoire sur Vercel (ex. https://kanban-api.onrender.com/api). ' +
      'Ajoutez-la dans Settings → Environment Variables puis relancez le déploiement.',
  );
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};

export default nextConfig;
