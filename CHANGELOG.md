# Cambios

Qué trajo cada versión, la más reciente arriba. El número del medio sube con cada función nueva y el último, con las correcciones. La versión instalada se ve en «Acerca de».

De la 1.10 a la 1.15 el número se asignó después, el 2026-12-31: `package.json` pasó directo de 1.9.2 a 1.15.0.

## 1.46.0 (2027-01-01)

- Al practicar, arrastra desde la primera nota que quieras repetir hasta la última. El bucle incluye ambas, aunque estén en el mismo compás. Con `L` puedes apagarlo y volver al mismo tramo. Los campos numéricos siguen eligiendo compases completos.

## 1.45.2 (2027-01-01)

**Corrige**
- En Firefox, recargar la página mientras sonaba una canción podía dejarla congelada, con «Reproducir» desactivado.
- En Firefox, la letra y los textos escritos en la edición podían perderse al cerrar el panel con Escape.
- El acento del metrónomo vuelve a distinguirse del resto de los pulsos, y el primer golpe suena completo. La 1.45.1 los había emparejado al subir el volumen.

## 1.45.1 (2026-12-31)

**Corrige**
- Las canciones suenan bastante más fuerte, a un nivel parecido al de la música de otras aplicaciones. Un limitador evita que las que tienen muchos instrumentos saturen. El audio que exportas sale también más fuerte. Con una grabación, los instrumentos y el metrónomo suben menos, para no taparla.

## 1.45.0 (2026-12-31)

**Nuevo**
- Se pueden quitar los signos de repetir compases y ver en su lugar las notas que repiten, en Ajustes › Hoja › Signos de repetir compases. Suena igual, el cursor avanza nota por nota y esos compases se pueden editar por separado. El `.gp` que descargues conserva los signos donde nada cambió. Si la canción abierta ya tiene cambios que se pueden deshacer, se ve al volver a abrirla.

## 1.44.2 (2026-12-31)

**Corrige**
- En el teléfono, las secciones de la canción se leen: en vez de la fila de nombres cortados hay una lista con la sección actual, y flechas para ir a la anterior o a la siguiente.

## 1.44.1 (2026-12-31)

**Corrige**
- El mástil y el teclado muestran las notas también en los compases con el signo de repetir los anteriores (la barra con dos puntos). Antes sonaban, pero no se marcaba nada.

## 1.44.0 (2026-12-31)

**Nuevo**
- La velocidad también se puede escribir en BPM: un clic en los BPM, sobre el porcentaje, y se pone el número. Funciona mientras suena, y el porcentaje se ajusta solo. Si la canción cambia de tempo, los BPM son los del compás donde estás.

## 1.43.1 (2026-12-31)

**Corrige**
- La barra de reproducción queda centrada: play y detener justo al medio, con dos botones a cada lado, y el bucle y la velocidad ocupan lo mismo que el entrenador. También en ventanas medianas, donde va en dos filas.

## 1.43.0 (2026-12-31)

**Nuevo**
- Barra de menús clásica, en Ajustes › Disposición › Barra de arriba: suma Edición, Ver, Reproducción, Herramientas y Ayuda, con sus atajos y lo que está encendido marcado. Con un menú abierto, basta pasar el mouse por otro o usar las flechas. La barra simple sigue siendo la de siempre.

## 1.42.2 (2026-12-31)

**Cambia**
- Barra de arriba más ordenada: Archivo y Ajustes juntos a la izquierda, con los avisos de la canción al lado, y a la derecha todo lo de la hoja, los instrumentos y Editar.

## 1.42.1 (2026-12-31)

**Cambia**
- El nombre de la canción va siempre en su pestaña, junto al autor y el disco, también si hay una sola abierta. Antes estaba además en la barra de arriba, repetido y descuadrado.

**Corrige**
- En el teléfono, una pestaña recién abierta ya no queda cortada en el borde.

## 1.42.0 (2026-12-31)

**Nuevo**
- Drop 2, Drop 3 y Drop 2/4 en el botón Acordes, para los de cuatro notas (7, m7, maj7, 6, dim7…). Ves todas sus formas de una vez: cada columna con un bajo distinto y cada fila en otro grupo de cuerdas. Las novenas van sin la quinta.
- También en el piano y otros sin cuerdas, con cada nota del acorde en el bajo.

**Cambia**
- El panel de acordes va en dos columnas: el acorde a un lado y sus formas al otro. En el teléfono ya no se corta por la derecha.

## 1.41.0 (2026-12-31)

**Nuevo**
- Abre archivos MIDI (`.mid`, `.midi` y `.kar`), con sus pistas, compases, tonalidad y tempo. Un MIDI no dice en qué cuerda va cada nota: en las guitarras y los bajos se busca la forma más cómoda de tocarlo, y el piano sale en dos pentagramas.
- El ritmo se ajusta a la figura más cercana, hasta la fusa, y reconoce tresillos aunque el MIDI venga de alguien tocando.

**Corrige**
- Una canción sin título muestra arriba el nombre de su archivo, y se descarga con él, en vez de «Sin título».

## 1.40.0 (2026-12-31)

**Nuevo**
- Escribe con un teclado MIDI: actívalo en Ajustes › Teclado. Al editar, lo que tocas se escribe con la figura elegida; las teclas juntas forman un acorde, y al soltarlas pasas al tiempo siguiente.
- En guitarra y bajo elige la cuerda y el traste más cerca de donde viene la mano. En la batería, cada tecla o almohadilla es su golpe.

## 1.39.0 (2026-12-31)

**Nuevo**
- Toca con la grabación original: en Archivo, «Tocar con una grabación» pone un MP3, OGG, WAV u otro audio que tengas. Marcas dónde empieza cada compás mientras la escuchas, y desde ahí la hoja, el mástil, el bucle y la velocidad la siguen.
- Con tempo parejo basta marcar el primer compás y unos pocos más. Después puedes mover todas las marcas juntas, si la hoja va tarde o adelantada.
- Tiene su propio volumen en el panel de sonido, junto al de la canción: baja la canción para oír solo la grabación, o al revés.
- La grabación se guarda en tu navegador con la canción, y no va en los `.gp` que descargas. Los archivos de Guitar Pro 8 que ya traen una la usan sola.

## 1.38.0 (2026-12-31)

**Nuevo**
- Digitación automática, en el botón Transponer: pasa las mismas notas a las cuerdas donde la mano se mueve menos, o cerca del traste que pidas. Vale para los tiempos elegidos, los compases, el instrumento o toda la canción. Los ligados, los slides y los armónicos quedan como están.

## 1.37.0 (2026-12-31)

**Nuevo**
- Buscador de escalas, en el botón Escala: dice en qué escalas calza lo que se toca, en toda la pista o solo en los compases del bucle, y cuántas de las notas entran. Un clic la marca en el mástil y el teclado.

## 1.36.0 (2026-12-31)

**Nuevo**
- Botón Acordes, al editar: elige la nota y el tipo, mira hasta ocho formas de tocarlo con la afinación y la cejilla de tu instrumento, y escribe la que quieras con un clic. En el piano y otros sin cuerdas ofrece las inversiones.
- El nombre del acorde queda sobre la nota y su dibujo al inicio de la hoja. También puedes poner solo el nombre, o quitarlo.

**Corrige**
- Al transponer, los dibujos de acordes que ya no corresponden desaparecen de inmediato de la hoja.

## 1.35.0 (2026-12-31)

**Nuevo**
- Botón Texto, al editar: nombra las secciones de la canción, escribe un texto sobre una nota y pon la letra, con varias estrofas.
- Las secciones aparecen de inmediato en la barra de posición, para saltar entre ellas.

**Corrige**
- Al agregar, quitar, copiar o pegar compases, cada sílaba de la letra se queda en su nota. Antes se corría.
- En los paneles de la barra de edición se puede hacer clic en los campos para escribir.
- Un ligado que el archivo lleva más allá de la nota siguiente ya no se pierde al editar otra cosa.
- El nombre del instrumento ya no se borra si la hoja se redibuja mientras lo escribes.

## 1.34.0 (2026-12-31)

**Nuevo**
- Elige varios tiempos: arrastra dentro de un compás, usa Mayús con las flechas, Mayús y clic, o el botón Elegir. Ctrl + A elige todo el instrumento.
- Con tiempos elegidos, la figura, el puntillo, los efectos, la dinámica, el silencio y el borrado valen para todos.
- Copia, corta y pega solo esos tiempos. Al pegar reemplazan lo que dura lo mismo, y lo que no cabe sigue en el compás siguiente.
- Botón Transponer: sube o baja semitonos u octavas de lo elegido, unos compases, un instrumento o toda la canción, con su tonalidad. Queda en la canción y se puede deshacer.

**Cambia**
- Un clic en la hoja lleva el cursor a la nota más cercana.
- Escape suelta primero lo elegido y después sale de la edición.

## 1.33.0 (2026-12-31)

**Nuevo**
- Hasta cuatro voces por pentagrama: melodías con ritmos distintos que suenan a la vez, como un bajo bajo un arpegio. Elige la voz en la barra de edición o con la tecla Q.
- Un clic sobre una nota de otra voz pasa a esa voz.

**Cambia**
- El aviso en rojo revisa todas las voces de cada compás, no solo la primera.
- Una nota nueva ya no escribe de nuevo la dinámica que venía sonando.

## 1.32.0 (2026-12-31)

**Nuevo**
- Botón Ajustar en la pista elegida, al editar: cambia el nombre, el instrumento, la afinación y la cejilla de la canción, y queda guardado en el archivo.
- Al cambiar las cuerdas o la cejilla eliges qué se mantiene: los trastes, y suena distinto, o el sonido, en otros trastes.
- Se pueden poner más o menos cuerdas: guitarras de 7 y 8, bajos de 5 y 6, ukelele, charango, mandolina y banjo.
- Un instrumento sin cuerdas que pasa a ser guitarra o bajo recibe su tablatura.

**Cambia**
- Al pegar una guitarra en un bajo, las notas caen en la cuerda más parecida.
- Ctrl + S guarda también mientras escribes en un campo.

## 1.31.0 (2026-12-31)

**Nuevo**
- Batería: agrégala desde «Agregar instrumento» o márcala al crear una canción, y escribe en ella.
- Donde iban el mástil y el teclado, ahora la batería muestra sus golpes: se encienden al sonar y, al editar, un clic los escribe o los quita.
- Con los números: 1 bombo, 2 caja, 3 y 4 charles cerrado y abierto, 5 ride, 6 crash, 7, 8 y 9 toms, y 0 aro. También con un clic en su línea de la partitura.
- Acentos, notas fantasma, apoyaturas y dinámica en la batería.

**Cambia**
- Los compases de batería que quedan cortos o largos también se marcan en rojo.

## 1.30.0 (2026-12-31)

**Nuevo**
- Copiar y pegar compases: arrastra sobre la hoja para marcarlos, haz clic derecho y elige Copiar. Van con sus notas, silencios, efectos y dinámica.
- Se pegan encima de lo que haya o en compases nuevos, en otra parte, en otro instrumento o en otra canción abierta. En otro instrumento se conserva cómo suenan, cambiando de octava si no caben.
- También puedes copiar todos los instrumentos a la vez, y cortar.
- Atajos al editar: Ctrl + C, Ctrl + X y Ctrl + V. Las mismas opciones están en el botón Compás.

**Cambia**
- El menú de clic derecho lleva iconos.
- Al editar, el clic derecho también mueve el cursor.

## 1.29.0 (2026-12-31)

**Nuevo**
- Botón Compás al editar: cambia el compás, la tonalidad, el tempo y el swing desde donde estás hasta el próximo cambio. Vale para todos los instrumentos.
- Repeticiones: marca dónde empiezan, dónde terminan y cuántas veces suenan, con finales distintos para cada vuelta.
- Atajos: [ y ] para empezar y terminar una repetición.

**Corregido**
- Borrar el primer o el último compás de una repetición ya no la rompe.

## 1.28.0 (2026-12-31)

**Nuevo**
- Bends: subir, subir y soltar, y los dos con la cuerda ya estirada. Se elige cuánto sube, de ¼ de tono a 2 tonos, o se dibuja la curva arrastrando sus puntos.
- Apoyaturas, antes del tiempo o en el pulso. El cursor queda en la apoyatura para que escribas su traste.
- Trinos de medio tono y de un tono, que siguen a la nota si la cambias.
- Atajos: B para el bend y G para la apoyatura.

**Cambia**
- El panel de efectos va en dos columnas y todo se ve de una vez en un portátil.
- Las apoyaturas ya no se cuentan al decir en qué tiempo del compás estás.

**Corregido**
- Al practicar con otra afinación, los trinos seguían sonando en la del archivo.

## 1.27.1 (2026-12-31)

**Corregido**
- En el inicio, la estela de una nota larga se cortaba de golpe al llegar al mástil. Ahora sigue entrando hasta consumirse.

## 1.27.0 (2026-12-31)

**Nuevo**
- Botón «Efectos» al editar: ligados, slides, vibrato, dejar sonar, palm mute, notas muertas y fantasma, staccato, acentos, armónicos, tapping, slap, pop y rasgueos. Se aplican a la nota del cursor o, si ahí no hay, a todo el acorde.
- Dinámica, de *ppp* a *fff*: vale desde el cursor hasta el próximo cambio.
- Atajos como los de Guitar Pro: H ligado, S slide, V vibrato, I dejar sonar, P palm mute, X nota muerta y O nota fantasma.
- La línea de estado dice qué efectos tiene la nota.

**Cambia**
- `I` ya no inserta un tiempo: ahora es dejar sonar. Para insertar está la tecla Insert o su botón.
- El inicio y «Acerca de» cuentan que también puedes escribir, y avisan que borrar los datos del sitio borra tus canciones.

**Corregido**
- Con un menú abierto, Escape lo cerraba y además salía de la edición.

Los bends, las apoyaturas y los trinos todavía no se pueden escribir.

## 1.26.0 (2026-12-31)

**Nuevo**
- «Agregar instrumento», al final de la lista de pistas: elige entre los 128 y se suma vacío, en su clave y en el lugar que le toca en la partitura.
- Al editar, el instrumento elegido se puede subir, bajar o quitar. Todo se deshace, y su volumen y su paneo lo acompañan.
- Una canción nueva puede partir con un cuarteto de cuerdas, una orquesta de cuerdas, un quinteto de vientos o de metales, un coro o una orquesta completa.

La batería todavía no se puede agregar.

## 1.25.0 (2026-12-31)

**Más ordenada**
- La barra de arriba junta los botones por tema: qué se ve en la hoja, qué instrumento la acompaña y Editar. El título y el autor van en dos líneas.
- Menú «Archivo», a la izquierda: nueva, elegir archivo, recientes, guardar, imprimir y exportar, cada uno con su icono y su atajo.
- Todos los ajustes en un solo panel, con las secciones al costado. Ahora incluye el metrónomo, y al pie están el afinador, los atajos y «Acerca de».

El botón «…» ya no está: todo lo que tenía quedó en esos dos menús.

## 1.24.1 (2026-12-31)

**Corregido**
- Un piano, una flauta o un violín guardados en `.gp` se reabrían como si fueran una guitarra, con cuerdas y afinación. También pasaba al recargar una canción a medio escribir. Los archivos que ya guardaste se abren bien ahora.

## 1.24.0 (2026-12-31)

**Nuevo**
- Botón «Orquesta»: todos los instrumentos a la vez, uno bajo otro, con su nombre en el margen y agrupados por familia, como en una partitura de orquesta. En el teléfono está sobre la lista de instrumentos. También con `Mayús` + `O`.
- Al editar se escribe en cualquiera de ellos: con un clic, o bajando con las flechas de un instrumento al siguiente.
- Se imprime tal como se ve.

La vista recuerda su propio tamaño y si muestra partitura o tablatura. Al salir, tu hoja queda como estaba.

## 1.23.1 (2026-12-31)

**Más liviana**
- La animación del inicio usa menos de la mitad del procesador, también en el teléfono. En un equipo modesto llegaba a trabarse.
- El péndulo del metrónomo casi no gasta. Antes trabajaba tanto como el resto de la página, incluso en pausa.
- Escribir una nota en una canción larga responde más rápido.

## 1.23.0 (2026-12-31)

**Nuevo**
- Un compás que no calza con su cifra se marca en rojo y dice qué le pasa: «falta 1 negra» o «sobra 1 corchea». Antes solo se veía al editar, y en azul.
- La marca sigue ahí al salir de la edición. Junto al título aparece cuántos compases faltan por corregir, y un clic te lleva al lugar donde falta la música.

Los archivos que abres solo para practicar no se marcan hasta que los editas.

**Correcciones**
- Los acentos del metrónomo responden a cada clic. Antes no se podía volver a los habituales: el último cambio no hacía efecto.
- Cambiar acentos o subdivisión en una canción larga ya no congela la página.

## 1.22.0 (2026-12-31)

**Nuevo**
- El péndulo del botón Metrónomo se mueve mientras está activo: sigue el pulso de la canción a la velocidad elegida. Con el movimiento reducido del sistema, queda quieto.

## 1.21.0 (2026-12-31)

**Nuevo**
- Editar en la partitura, no solo en la tablatura:
  - Un clic en una línea o un espacio muestra la nota que quedaría ahí, y otro clic o `Enter` la escribe. Repítelo en otras líneas para armar un acorde.
  - Con las letras `A` a `G` (La a Sol) se escribe la nota más cercana. `↑` y `↓` mueven el cursor por las líneas.
  - Sostenido, bemol y natural con botones. `Alt+↑` y `Alt+↓` suben o bajan la nota medio tono.
  - Se respetan la clave, la armadura y las alteraciones del compás. En guitarra y bajo, la cuerda y el traste se eligen solos, cerca de donde venía la mano.
- El piano se escribe en sus dos pentagramas, también con ligaduras.

**Mejoras**
- Al editar con solo la partitura a la vista ya no aparece la tablatura.
- Metrónomo y Cuenta tienen icono.

## 1.20.0 (2026-12-31)

**Nuevo**
- Canción nueva: el botón Nueva en el inicio y en el menú de abrir, con una guía de tres pasos. Puedes empezar a escribir desde cualquiera de ellos.
  - Eliges el estilo de música, y ese estilo propone el tempo, el compás, el swing y lo demás. Con jazz o blues, las corcheas van con swing. Todo se puede cambiar, y lo que cambies se queda aunque elijas otro estilo.
  - Compás, tempo, cantidad de compases, swing y la figura con que partes escribiendo.
  - Tonalidad, y guitarra, bajo o piano, con la afinación de cada uno.
- Al editar se pueden agregar, insertar (`Ctrl+Insert`) y borrar compases, en todas las pistas a la vez. Con `→` al final del último compás se agrega otro.

**Mejoras**
- Las canciones recientes del inicio se ven en cuadrícula, sin barra de desplazamiento: las seis últimas, y las demás con «Ver todas».
- Los botones del inicio tienen iconos.

## 1.19.0 (2026-12-31)

**Nuevo**
- Modo edición: el botón Editar o `Mayús+E`. Sirve para corregir una tablatura o escribir encima.
  - Los trastes se escriben con los números, o con un clic en el mástil o el teclado. Las flechas mueven el cursor y un clic en la hoja lo lleva ahí.
  - Figuras, puntillo, tresillo, silencios y ligaduras. Insertar y borrar tiempos, borrar notas y pasarlas a otra cuerda sin cambiar cómo suenan.
  - Deshacer y rehacer, y dos salidas: guardar los cambios o descartarlos.
  - Un compás con música de más o de menos se marca en la hoja y dice cuánto tiene.
- Tus cambios quedan guardados en el navegador y el archivo original no se toca: siempre puedes volver a él.
- Descargar la canción como `.gp` con `Ctrl+S`, editada o no. Se abre en Guitar Pro 7 y 8.

Por ahora se edita la primera voz de cada compás, y la batería todavía no.

## 1.18.0 (2026-12-31)

**Nuevo**
- Estilos para la hoja en Ajustes › Hoja, que también valen al imprimir:
  - Símbolos con cuatro tipografías: Bravura, Leland (la de MuseScore) y las manuscritas Petaluma y MuseJazz.
  - Números de la tablatura normales, gruesos, con serifa o a mano.
  - Ritmo bajo la tablatura con las notas unidas, sueltas u oculto.
  - Notas más juntas o más separadas.

## 1.17.1 (2026-12-31)

**Correcciones**
- Al abrir un menú con su tecla, `Tab` sigue por su contenido en vez de recorrer antes el resto de la pantalla.
- El ejercicio empieza a la velocidad que muestra el inicio, no a la de la última vez.
- Si quitas de recientes la canción que tienes abierta, sus ajustes ya no reaparecen al cambiar la velocidad.

## 1.17.0 (2026-12-31)

**Nuevo**
- SoundFonts propios, `.sf2` o `.sf3`, en Ajustes › Sonidos. Lo que tu banco no traiga suena con el incluido, y el audio exportado también lo usa.

## 1.16.0 (2026-12-31)

**Nuevo**
- El metrónomo puede marcar corcheas, tresillos o semicorcheas, además del pulso. Se elige en el botón ⋮ junto a Metrónomo.
- Acentos del metrónomo a elección, con un juego propio para cada compás (4/4, 6/8…).

**Cambios**
- En 6/8, 9/8 y 12/8 el metrónomo acentúa un pulso de cada tres. Antes solo acentuaba el primero.
- Los pulsos sin acento suenan un poco más fuertes, para distinguirlos de las subdivisiones.

## 1.15.0 (2026-12-31)

**Nuevo**
- Escalas en el mástil y el teclado: tónica, 15 escalas o solo la tónica. Se recuerdan por canción. Tecla `E`.
- Intervalos en vez de nombres de notas.
- Nombre del acorde que suena, con su bajo si está invertido, otros nombres posibles si es ambiguo y su digitación. Tecla `A`.

## 1.14.0 (2026-12-30)

**Nuevo**
- Afinador con micrófono, con la afinación de la pista elegida. Tecla `T`.

## 1.13.0 (2026-12-30)

**Nuevo**
- Tono de la canción o de una pista, hasta 12 semitonos arriba o abajo.
- Afinaciones alternativas por pista, predefinidas o cuerda por cuerda.

**Cambios**
- El panel de pistas usa una línea por pista. Sonido, afinación y paneo se abren en la pista elegida.

## 1.12.0 (2026-12-30)

**Nuevo**
- Pantalla completa con toda la interfaz. Teclas `Mayús+F`.
- Lupas para acercar o alejar la hoja, junto a la línea de tiempo.
- Tamaño de toda la interfaz, de 80 a 150 %, en Ajustes › Disposición.

**Correcciones**
- Al cambiar el ancho de la hoja en pausa, el cursor sigue a la vista.
- Los fragmentos cortos llevan el crédito de alphaTab.

## 1.11.0 (2026-12-30)

**Nuevo**
- Varias tablaturas abiertas en pestañas. Teclas `,` y `.` para cambiar y `Mayús+W` para cerrar.
- Menú de compases, con clic derecho o el botón junto a Bucle.
- Compases elegidos en una pestaña propia.

## 1.10.0 (2026-12-30)

**Nuevo**
- Botones para detener, cambiar de compás, ir a los extremos y volver al 100 % de velocidad.
- Salto a un compás escribiendo su número.
- Panel de pistas y sonido ocultable en escritorio.

**Cambios**
- Los controles de reproducción van centrados, con la velocidad al lado.
- Iconos para tablatura, partitura, mástil y teclado.

**Correcciones**
- `Mayús+Espacio` mientras suena vuelve al inicio sin quedar en pausa.

## 1.9.2 (2026-12-30)

**Cambios**
- Inicio, logo e iconos en un solo color. El inicio muestra el mástil elegido.

## 1.9.1 (2026-12-30)

**Cambios**
- Icono legible en la pestaña del navegador, datos para buscadores y vista previa al compartir.

## 1.9.0 (2026-12-30)

**Cambios**
- Inicio y práctica rehechos para el teléfono, de pie y acostado.

## 1.8.0 (2026-12-30)

**Nuevo**
- Abre MusicXML, TablEdit y Capella.

**Cambios**
- El nombre visible pasa a ser GP Reader.

## 1.7.0 (2026-12-30)

**Nuevo**
- Volumen de la canción aparte del metrónomo.

**Cambios**
- Interfaz de escritorio un 10 % más pequeña.

## 1.6.0 (2026-12-30)

**Nuevo**
- Instrumento de cada pista a elección entre 128, sin modificar el archivo.

## 1.5.0 (2026-12-30)

**Nuevo**
- Seis disposiciones, dos con el mástil y el teclado en la misma fila.

## 1.4.0 (2026-12-30)

**Nuevo**
- Doce teclados y teclas que se hunden.

## 1.3.0 (2026-12-30)

**Nuevo**
- Doce temas, trece mástiles y cuerdas que vibran.

**Cambios**
- Los ajustes se reúnen en un solo menú.

## 1.2.0 (2026-12-30)

**Cambios**
- El mástil va sobre la hoja y el teclado, debajo.

## 1.1.0 (2026-12-30)

**Nuevo**
- Inicio animado, logo y «Acerca de».
- Licencia MIT.

## 1.0.0 (2026-12-30)

**Nuevo**
- Metrónomo, cuenta previa, volumen y paneo por pista.
- Partitura, varias pistas en la hoja, zoom y vista en una línea.
- Mástil y teclado con las notas que suenan, también para zurdos.
- Secciones, mapa de la canción, biblioteca local y ayuda de atajos.
- Impresión y exportación a MIDI y WAV.
- Uso sin conexión e instalación como aplicación.

## 0.1.0 (2026-12-29)

**Nuevo**
- Abre archivos de Guitar Pro 3 a 8 y muestra la tablatura de cada pista.
- Velocidad en vivo, bucle y entrenador.
- Solo y silencio por pista, y ajustes guardados por canción.
