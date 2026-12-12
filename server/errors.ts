/**
 * Erro cujo texto foi escrito deliberadamente para ser mostrado ao utilizador final.
 * Qualquer outro erro é tratado como interno e a sua mensagem não chega ao browser.
 */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

/** Devolve a mensagem só quando o erro foi pensado para o utilizador; caso contrário, o fallback. */
export function userMessageFrom(error: unknown, fallback: string) {
  return error instanceof UserFacingError ? error.message : fallback;
}
