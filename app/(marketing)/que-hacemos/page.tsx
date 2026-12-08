import type { Metadata } from 'next';
import { Pagina } from '@/components/layout/Pagina';
import { Areas } from '@/components/sections/Areas';
import { ComoTrabajamos } from '@/components/sections/ComoTrabajamos';
import { Adaptamos } from '@/components/sections/Adaptamos';
import { PortalPreview } from '@/components/sections/PortalPreview';

export const metadata: Metadata = {
  title: 'Qué hacemos y cómo trabajamos',
  description:
    'Automatización e IA, webs y software a medida, sistemas conectados y mejora continua. Un método en cuatro pasos que empieza con un diagnóstico gratuito.',
  alternates: { canonical: '/que-hacemos' },
};

export default function QueHacemosPage() {
  return (
    <Pagina>
      <Areas principal />
      <ComoTrabajamos />
      <Adaptamos />
      <PortalPreview />
    </Pagina>
  );
}
