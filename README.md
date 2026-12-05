# Nico · Tutorial de truco contra la CPU

App QML (Qt 6) para [Runik](https://github.com/nextsigner/runik) que enseña a
jugar al truco argentino y deja practicar contra la CPU, sin servidor ni internet.

Las reglas son las mismas del juego en red
[nextsigner/truco](https://github.com/nextsigner/truco): `Truco.js` y las cartas
de `imgs/` están copiados de ahí, sin cambios.

## Cómo usarlo

En Runik abrí `https://github.com/nextsigner/Nico`.

- **Aprender a jugar**: 11 lecciones cortas con ejemplos de cartas
  (qué carta le gana a cuál, bazas, envido, truco, flor, irse al mazo,
  tanteador con fósforos, cómo se usa la app y consejos para ganar).
  La app recuerda en qué lección quedaste.
- **Jugar contra la CPU**: partida a 15 o a 30, con flor o sin flor.
  - Tocá una carta con borde amarillo para jugarla.
  - Los botones muestran solo lo que se puede hacer en ese momento.
  - El cuadro **Consejo** dice qué conviene hacer y por qué.
  - Al terminar cada mano se ven las cartas que tenía la CPU.
  - "Lo que pasó" muestra los últimos cantos y jugadas.
  - Con Qt Text to Speech en Runik, los cantos se dicen en voz alta.
- **Opciones**: tu nombre, a cuántos puntos, con o sin flor, consejos sí/no,
  voz sí/no, cartas con dibujo o simples y grandes.

Texto grande, en negrita, blanco sobre fondo negro. Funciona con TalkBack.

## La CPU

`Cpu.js` mira el estado de `Truco.js` y decide:

- **Cartas**: si el rival ya tiró, le gana con la más baja que alcance (o tira
  la más baja si no puede ganar). En la primera tira la del medio.
- **Envido**: canta con 27 o más (real envido con 31+), quiere con 27+
  (25+ si es mano) y solo quiere la falta con 31+.
- **Truco**: calcula sus chances según las bazas ganadas y las cartas que le
  quedan; canta, quiere, sube o no quiere según eso.
- **Flor**: la canta siempre (es obligatoria); contraflor con 33.
- A veces miente (canta o quiere sin tener), como una persona.

Los consejos usan la misma lógica, pero sin mentir ni jugar al azar.

## Archivos

- `main.qml`: lanzador mínimo. Carga `Tutorial.qml` y, si falla, muestra el
  error en pantalla para copiarlo.
- `Tutorial.qml`: menú, lecciones y partida contra la CPU.
- `Lecciones.js`: el texto de las lecciones (editable a mano).
- `Cpu.js`: la CPU y los consejos.
- `Truco.js`: las reglas (copiado de nextsigner/truco).
- `imgs/`: las cartas españolas.
