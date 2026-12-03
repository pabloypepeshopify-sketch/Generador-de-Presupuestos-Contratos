/**
 * Consentimiento de cookies (solo navegador). Se guarda en localStorage y se
 * avisa al resto de la web con eventos para no recargar la página.
 */
const CLAVE = 'visax-cookies';
export type Consentimiento = 'aceptadas' | 'rechazadas';

export const EVENTO_CONSENTIMIENTO = 'visax:consentimiento';
export const EVENTO_ABRIR_COOKIES = 'visax:cookies-abrir';

/** Consentimiento guardado (null si aún no ha elegido) */
export function leerConsentimiento(): Consentimiento | null {
  try {
    const v = localStorage.getItem(CLAVE);
    return v === 'aceptadas' || v === 'rechazadas' ? v : null;
  } catch {
    return null;
  }
}

export function guardarConsentimiento(v: Consentimiento) {
  try {
    localStorage.setItem(CLAVE, v);
  } catch {
    /* sin almacenamiento: se volverá a preguntar en la próxima visita */
  }
  window.dispatchEvent(new CustomEvent<Consentimiento>(EVENTO_CONSENTIMIENTO, { detail: v }));
}

/** Vuelve a mostrar el aviso para cambiar la elección */
export function abrirPreferenciasCookies() {
  window.dispatchEvent(new Event(EVENTO_ABRIR_COOKIES));
}
