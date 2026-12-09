/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  // Páginas del modelo anterior: se redirigen (301) para no perder enlaces ni posicionamiento.
  async redirects() {
    return [
      { source: '/servicios/:path+', destination: '/servicios', permanent: true },
      { source: '/que-hacemos', destination: '/servicios', permanent: true },
      { source: '/sectores', destination: '/servicios#sectores', permanent: true },
      { source: '/reservar', destination: '/contacto#visita', permanent: true },
      { source: '/faq', destination: '/preguntas', permanent: true },
      { source: '/marketplace/software-inmobiliaria', destination: '/marketplace/visax-erp', permanent: true },
    ];
  },
};

export default nextConfig;
