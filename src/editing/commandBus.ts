export interface EditCommand<Context> {
  /** «Cambiar traste»: se lee en Deshacer y Rehacer. */
  readonly label: string;
  /** Devuelve si cambió algo. La segunda vez rehace. */
  execute(context: Context): boolean;
  undo(context: Context): void;
}

/** Pasos que se recuerdan. */
const LIMIT = 500;

/** Todo cambio al documento pasa por aquí. Un paso puede juntar varios comandos. */
export class CommandBus<Context> {
  #done: EditCommand<Context>[][] = [];
  #undone: EditCommand<Context>[][] = [];

  get undoLabel(): string | null {
    return this.#done.at(-1)?.[0]?.label ?? null;
  }

  get redoLabel(): string | null {
    return this.#undone.at(-1)?.[0]?.label ?? null;
  }

  /** `join` lo suma al último paso: 1 y 2 seguidos son un solo traste 12. */
  run(command: EditCommand<Context>, context: Context, join = false): boolean {
    if (!command.execute(context)) return false;
    this.#undone = [];
    const last = this.#done.at(-1);
    if (join && last) last.push(command);
    else this.#done.push([command]);
    if (this.#done.length > LIMIT) this.#done.shift();
    return true;
  }

  undo(context: Context): boolean {
    const step = this.#done.pop();
    if (!step) return false;
    for (const command of step.toReversed()) command.undo(context);
    this.#undone.push(step);
    return true;
  }

  redo(context: Context): boolean {
    const step = this.#undone.pop();
    if (!step) return false;
    for (const command of step) command.execute(context);
    this.#done.push(step);
    return true;
  }
}
