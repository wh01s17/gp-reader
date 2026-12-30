/**
 * Un teléfono, de pie o acostado. El CSS no puede leerla: la repite cada `@media` con el comentario
 * "Teléfono". Si cambia aquí, cambia en todos.
 */
export const PHONE = '(max-width: 760px), (max-height: 430px)';

export const onPhone = () => matchMedia(PHONE).matches;
