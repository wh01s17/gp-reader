# Guitar Pro 5 como referencia de comportamiento

Resumen propio a partir del manual en inglés, los textos de la interfaz y los formularios declarados como recursos en `GP5.exe`. No se descompiló código. Sirve para decidir **qué hace** cada función; el diseño visual y los textos son nuestros.

El manual es el que trae el programa (`Help/GuitarPro_EN.pdf`).

## Pantalla

Barra de herramientas arriba, partitura al centro y tabla de mezcla abajo. A su lado, la vista global: una rejilla de pistas por compases con los marcadores. La barra de estado muestra título, posición, pista activa y si el compás está completo. El mástil y el teclado son paneles acoplables arriba o abajo, o flotantes.

## Mástil

- Sigue a la pista activa: número de cuerdas y cejilla salen de ella.
- Qué muestra: solo el tiempo; tiempo + compás; tiempo + último diagrama de acorde; tiempo + tiempo siguiente; tiempo + escala.
- Con escala, cada nota puede mostrar nombre, intervalo o grado.
- Nombres: ninguno, los del tiempo actual o todos.
- Aspecto: eléctrica, acústica, clásica o básica. Solo estético.
- Botón para invertir (zurdos). Muestra la nota bajo el puntero.
- Edición: clic añade una nota, clic sobre ella la quita, y clic derecho añade y avanza.
- Botones para retroceder y avanzar un tiempo.

## Teclado

Igual que el mástil, sin el modo de diagrama, sin aspectos y sin inversión.

## Reproducción

- Reproducir desde el cursor o desde el principio.
- Bucle simple o entrenador de velocidad, sobre la selección o el tema entero. El entrenador pide tempo inicial, final e incremento por vuelta, en porcentaje.
- Tempo relativo: x0,25 a x2 sin modificar el archivo.
- Metrónomo y cuenta previa, independientes.
- Paso a paso: nota anterior y siguiente en pausa; compás anterior y siguiente al reproducir.

## Tabla de mezcla

- Por pista: visible, solo, mute, instrumento, volumen, paneo, chorus, reverb, phaser y trémolo. Se puede cambiar mientras suena.
- Cada pista usa normalmente dos canales MIDI, uno para efectos. Si dos pistas comparten canal, sus ajustes quedan vinculados.
- La percusión va en el canal 10 (el 9 contando desde cero).
- Los cambios en mitad del tema son eventos con transición de 0 o más tiempos.

## Vista

Una pista, varias (se marcan en la mezcla) o todas. Modos de página, pergamino y pantalla horizontal o vertical. Zoom de 30 % a 200 %.

## Atajos

Los que dicen «editor» valen solo editando. La lista vigente es la de `src/app/shortcuts.ts` y `src/app/editShortcuts.ts`, y se ve en la aplicación con `?`.

Los nuestros siguen a GP5 salvo cuando el navegador o el sistema reservan la combinación.

| Acción | GP5 | GP Reader |
|---|---|---|
| Reproducir / detener | Espacio | Espacio |
| Desde el principio | Ctrl+Espacio | Ctrl+Espacio, con Mayús+Espacio como alternativa |
| Bajar / subir velocidad 5 % | Sin atajo directo identificado | `-` / `+` (también `=`). Editor: Alt+`-` / Alt+`+` |
| Velocidad a 100 % | Sin atajo directo identificado | `0`. Editor: Alt+0 |
| Bucle | F9 | L y F9 |
| Entrenador | F9 | Mayús+L |
| Metrónomo / cuenta previa | Sin atajo directo identificado | N / C |
| Nota anterior / siguiente | ← / → | Igual en pausa; sonando, por compás |
| Compás anterior / siguiente | Ctrl+← / → | Igual |
| Primer / último compás | Ctrl+Inicio / Fin | Igual, y sin Ctrl |
| Pista anterior / siguiente | Ctrl+↑ / ↓ | Igual |
| Marcador anterior / siguiente | Mayús+Tab / Ctrl+Tab | Alt+Mayús+← / → |
| Abrir | Ctrl+O | Igual, y O |
| Pestaña anterior / siguiente | No tiene | `,` / `.` (el navegador reserva Ctrl+Tab) |
| Cerrar la pestaña | No tiene | Mayús+W |
| Pantalla completa | Sin atajo directo identificado | Mayús+F. Salir: también Esc |
| Imprimir | Ctrl+P | Igual |
| Guardar | Ctrl+S | Igual, siempre: descarga un `.gp` |
| Partitura nueva | Ctrl+N | Sin atajo: botón Nueva, en el inicio y en el menú de abrir (el navegador reserva Ctrl+N) |
| Información | F5 | Sin atajo: está en la cabecera |
| Preferencias | F12 | Sin atajo: botón Ajustes |
| Cambiar de voz | Ctrl+1 a 4 | Editor: Alt+1 a 4 |
| Ayuda | F1 | ? |
| Deshacer / rehacer | Ctrl+Z / Ctrl+Mayús+Z | Editor: igual, y Ctrl+Y |

Los atajos leen `event.key`, no la posición física, para que `-` y `+` funcionen con teclado español y numérico. Se ignoran mientras se escribe en un campo.

Solo GP Reader: `S` solo, `M` mute, `P` partitura, `F` mástil, `K` teclado, `G` mapa, `T` afinador, `E` escala, `A` acorde que suena. Con el editor, solo en modo lectura.

Editor, igual que GP5. Hechos: 0 a 9, R, L, Ins (también I), Ctrl+Ins, Ctrl+Supr y Alt+↑/↓, más `-`/`+` para la figura, `.` puntillo, `/` tresillo y Supr. En la partitura, A a G escriben notas, así que ahí esas letras no son atajos de efectos. El resto llega con la fase 6; ahí `I` tendrá que dejar de insertar para ser let ring:

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| 0 a 9 | Traste | H | Hammer / pull |
| R | Silencio | S / Alt+S | Slide ligado / slide de cambio |
| L | Ligar nota | B | Bend |
| Ins | Insertar tiempo | V | Vibrato |
| Ctrl+Supr | Borrar tiempo | P | Palm mute |
| C | Copiar tiempo al final | I | Let ring |
| Ctrl+Ins | Insertar compás | X | Nota muerta |
| Alt+↑ / ↓ | Mover nota de cuerda | O | Nota fantasma |
| A | Acorde | G | Apoyatura |
| T | Texto | F | Fade in |

Las letras cambian de función entre lectura y edición, así que el modo debe verse siempre con claridad.
