/**
 * Envoltorio de las páginas interiores (Planes, Marketplace, Sectores…):
 * deja sitio a la cabecera fija y pone un brillo suave arriba, como en la portada.
 */
export function Pagina({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative pt-12 sm:pt-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(63,125,251,0.16),transparent_70%)]"
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
