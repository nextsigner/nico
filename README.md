# Nico · Carrera de caballos

Juego QML (Qt 6) para [Runik](https://github.com/nextsigner/runik):
5 caballos corren en una pista recta de 1000 m (carriles anchos), con largada y llegada.
Gana uno al azar.

En Runik abrí `https://github.com/nextsigner/Nico`.

## Cómo se juega

1. En el celular, arriba aparece la dirección de apuestas (ej. `http://192.168.1.40:8080`).
2. Cada jugador la abre en su navegador y apuesta desde ahí (el celular ya no elige caballo).
3. Cuando apostaron todos los conectados, la carrera larga sola (cuenta 3, 2, 1).
   Si no hay nadie conectado, se larga con **▶ Largar**.
   Durante la carrera, un cuadro abajo muestra las apuestas y en qué puesto va cada caballo apostado.
4. En los últimos 2 segundos la cámara se pone horizontal sobre la línea de llegada,
   como una foto de llegada, para ver bien quién pasa primero.
5. Al terminar aparece el orden de llegada y cuánto ganó o perdió cada apostador.
   **Otra carrera** vuelve a empezar.

Hay gradas con público del lado de enfrente y música de fondo (botón **♪ Música**).
La música sale por el Bluetooth o los auriculares si están conectados; abajo dice por dónde suena.

## Apuestas desde el navegador

Mientras están abiertas las apuestas, arriba aparece la dirección, por ejemplo
`http://192.168.1.40:8080`. Cualquiera en la misma red Wi-Fi la abre en el navegador,
pone su nombre, elige caballo y fichas (10, 20, 50 o 100) y apuesta.
Cada uno empieza con 100 fichas; si su caballo gana cobra 5 veces lo apostado.
La página se actualiza sola: cuenta regresiva, posiciones y resultado.

**Largar** queda deshabilitado hasta que apuesten todos los que tienen la página
abierta con su nombre confirmado (botón Entrar). Si alguien cierra la página,
a los 4 segundos deja de contar. Si no hay nadie conectado, se puede largar igual.

Necesita Runik con servidor HTTP (`import runik.ServidorHttp`, ver HTTP.md en el repo de Runik).
Si el APK es anterior, la carrera funciona igual y avisa que falta actualizarlo.

Si Runik tiene Qt Text to Speech, la cuenta, la largada y el ganador se dicen en voz alta.
Texto grande, en negrita, blanco sobre fondo negro. Los botones funcionan con TalkBack.

## Cómo está hecho

- `Caballo.qml`: un caballo en 6 partes (cuerpo, cabeza y 4 patas) que galopa
  según su velocidad. Los modelos están en `caballo/*.mesh` (formato nativo de
  Qt Quick 3D, unos 34 mil triángulos por caballo).
- `caballo/textura1..5.jpg`: la foto del caballo proyectada de costado, con 5
  pelajes y el número de cada uno en el paño.
- `Carrera.qml`: la pista, la cámara (una sola vista en perspectiva que sigue al
  grupo y se aleja si se estiran) y la lógica: cada caballo cambia de velocidad
  al azar cada medio segundo a segundo y medio, y tiene un remate propio en el
  último 30 %. En 2000 carreras simuladas cada caballo ganó cerca del 20 %.
- `web/index.html`: la página de apuestas. La sirve la propia app con
  `ServidorHttp` en el puerto 8080; la API es `GET /api/estado?nombre=…` y
  `POST /api/apostar` con `{nombre, caballo, monto}`.
- `musica/galope.ogg`: galope original (compuesto y sintetizado con
  `herramientas/musica_galope.py`, sin derechos de terceros). Loop de 23 s, más
  bajo con las apuestas abiertas y más fuerte en la carrera.
- `herramientas/stl_a_mesh.py`: el script que convierte un STL en los `.mesh`
  (`python3 stl_a_mesh.py caballo.stl carpeta_salida 0.85`).
