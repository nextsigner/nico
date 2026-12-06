# Nico · Carrera de caballos

Juego QML (Qt 6) para [Runik](https://github.com/nextsigner/runik):
de 10 caballos, en cada carrera corren 5 elegidos al azar (en carriles mezclados) en una pista recta de 1700 m, con largada y llegada.
Gana uno al azar.

En Runik abrí `https://github.com/nextsigner/Nico`.

## Cómo se juega

1. En el celular, abajo aparece la dirección para apostar (ej. `192.168.1.40:8080`).
2. Cada jugador la abre en su navegador, pone su nombre, toca **Entrar** y apuesta
   (10, 20, 50, 100 o **Todo**) a uno de los 5 caballos que corren.
3. Cuando apostaron todos los conectados, la carrera larga sola (cuenta 3, 2, 1 y disparo).
   Si no hay nadie conectado, se larga con **▶ Largar**.
4. Durante la carrera, un cuadro abajo muestra las apuestas y en qué puesto va cada caballo.
   La carrera dura 25 segundos: los últimos 2 segundos van en cámara lenta (0,4x) y la
   cámara se pone horizontal sobre la línea de llegada.
5. Al terminar aparece el orden de llegada y cuánto ganó o perdió cada uno.
   La cámara enfoca al caballo ganador y el cuadro de resultados queda a la derecha.
   **Otra carrera (10)** arranca sola a los 10 segundos si nadie la toca.

Necesita Runik con servidor HTTP (`import runik.ServidorHttp`, ver HTTP.md en el repo de Runik).
Los jugadores tienen que estar en la misma red Wi-Fi que el celular.

### Torneo

- Cada jugador empieza con 100 fichas. Si su caballo gana, cobra 5 veces lo apostado.
- Con 0 fichas aparece **"FULANO" PERDIÓ** y queda afuera: ya no hace falta su apuesta para largar.
- Si queda un solo jugador con fichas, ese gana sin llegar a 1000.
- El primero que llega a 1000 fichas: **"FULANO" GANÓ** y se muestra la tabla de posiciones
  con todos los jugadores en línea y sus fichas. La carrera siguiente empieza un torneo nuevo.

### Caballos

1 Alazán, 2 Zaino, 3 Tordillo, 4 Moro, 5 Bayo, 6 Tobiano, 7 Rosillo, 8 Palomino, 9 Lobuno, 10 Overo.

Hay gradas con público del lado de enfrente y música de fondo (botón **♪ Música**):
4 temas originales, uno distinto en cada carrera. La música sale por el Bluetooth o los
auriculares si están conectados.

Si Runik tiene Qt Text to Speech, la cuenta, la largada, el ganador, quién perdió y
quién ganó el torneo se dicen en voz alta. Texto grande, en negrita, blanco sobre fondo negro.
Los botones funcionan con TalkBack.

## Cómo está hecho

- `Caballo.qml`: un caballo en 6 partes (cuerpo, cabeza y 4 patas) que galopa
  según su velocidad. Los modelos están en `caballo/*.mesh` (formato nativo de
  Qt Quick 3D, unos 34 mil triángulos por caballo).
- `caballo/textura1..10.jpg`: la foto del caballo proyectada de costado, con 10
  pelajes y el número de cada uno en el paño (generadas con `herramientas/pelajes.py`).
- `Carrera.qml`: la pista, la cámara (una sola vista en perspectiva que sigue al
  grupo y se aleja si se estiran) y la lógica: cada caballo cambia de velocidad
  al azar cada medio segundo a segundo y medio, y tiene un remate propio en el
  último 30 %. En 2000 carreras simuladas cada caballo ganó cerca del 20 %.
- `web/index.html`: la página de apuestas. La sirve la propia app con
  `ServidorHttp` en el puerto 8080; la API es `GET /api/estado?nombre=…` y
  `POST /api/apostar` con `{nombre, caballo, monto}`.
- `musica/*.ogg`: 4 temas originales (Galope, Cabalgata, Persecución y Fanfarria),
  compuestos y sintetizados con `herramientas/musica_galope.py` y `herramientas/canciones.py`,
  sin derechos de terceros. Más bajos con las apuestas abiertas y más fuertes en la carrera.
- `herramientas/stl_a_mesh.py`: el script que convierte un STL en los `.mesh`
  (`python3 stl_a_mesh.py caballo.stl carpeta_salida 0.85`).
