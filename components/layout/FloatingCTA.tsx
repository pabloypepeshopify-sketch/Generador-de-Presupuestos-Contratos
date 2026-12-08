'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardCheck, MessageCircle } from 'lucide-react';
import { mensajes } from '@/content/home';
import { site, whatsappHref } from '@/lib/site.config';

/**
 * Accesos flotantes (abajo a la derecha):
 *  - WhatsApp con el mensaje ya escrito: siempre a mano.
 *  - Diagnóstico: aparece al bajar y se esconde al llegar al formulario.
 */
export function FloatingCTA() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const form = document.getElementById('diagnostico');
      const nearForm = form ? form.getBoundingClientRect().top < window.innerHeight * 0.9 : false;
      setShow(window.scrollY > 700 && !nearForm);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="fixed bottom-5 right-4 z-[9995] flex flex-col items-end gap-3">
      <AnimatePresence>
        {show && (
          <motion.div
            key="diagnostico"
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Link
              href="/contacto"
              aria-label={mensajes.cta}
              className="flex items-center gap-2 rounded-full bg-white px-5 py-3.5 text-sm font-semibold text-[#06060B] shadow-glow transition-transform hover:scale-[1.03]"
            >
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
              <span className="hidden sm:inline">{mensajes.ctaCorto}</span>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
      {site.whatsapp && (
        <a
          href={whatsappHref()}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Escríbenos por WhatsApp al ${site.phone}`}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105"
        >
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
