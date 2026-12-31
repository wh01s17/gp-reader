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
export class CommandBus<Context, Command extends EditCommand<Context> = EditCommand<Context>> {
  #done: Command[][] = [];
  #undone: Command[][] = [];

  /** Cómo estaba el historial al empezar a editar. */
  #mark: Command[][] = [];
  /** Cuántos pasos se olvidaron por antiguos. */
  #forgotten = 0;

  /** El comando que da nombre al próximo paso a deshacer o rehacer. */
  get nextUndo(): Command | undefined {
    return this.#done.at(-1)?.[0];
  }

  get nextRedo(): Command | undefined {
    return this.#undone.at(-1)?.[0];
  }

  /** El documento está como al principio. */
  get pristine(): boolean {
    return !this.#done.length && !this.#forgotten;
  }

  /** Hasta aquí vuelve `rollback`. */
  mark(): void {
    this.#mark = [...this.#done];
  }

  /** Los pasos que siguen iguales desde la marca. */
  get #common(): number {
    const first = this.#done.findIndex((step, i) => step !== this.#mark[i]);
    return first < 0 ? this.#done.length : first;
  }

  get changedSinceMark(): boolean {
    return this.#common !== this.#done.length || this.#done.length !== this.#mark.length;
  }

  /** Deja el documento como en la marca, también si después se deshizo algo de antes. */
  rollback(context: Context): void {
    const common = this.#common;
    while (this.#done.length > common) this.undo(context);
    for (const step of this.#mark.slice(common)) {
      for (const command of step) command.execute(context);
      this.#done.push(step);
    }
    this.#undone = [];
  }

  /** `join` lo suma al último paso: 1 y 2 seguidos son un solo traste 12. */
  run(command: Command, context: Context, join = false): boolean {
    if (!command.execute(context)) return false;
    this.#undone = [];
    const last = this.#done.at(-1);
    if (join && last) last.push(command);
    else this.#done.push([command]);
    // Lo hecho desde la marca no se olvida: hay que poder descartarlo entero.
    if (this.#done.length > LIMIT && this.#mark[0] === this.#done[0]) {
      this.#mark.shift();
      this.#done.shift();
      this.#forgotten++;
    }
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
