/**
 * Botones que llevan al formulario de diagnóstico con algo ya marcado
 * (el plan que interesa o el mes de prueba). El botón emite el evento y
 * el formulario lo recoge; si el formulario no está en la página, no pasa nada.
 */
export type Intencion = { plan?: string; mesPrueba?: boolean };

export const EVENTO_DIAGNOSTICO = 'visax:diagnostico';

export function pedirDiagnostico(intencion: Intencion) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<Intencion>(EVENTO_DIAGNOSTICO, { detail: intencion }));
}
