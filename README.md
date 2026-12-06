# Nico · Carrera de caballos

Juego QML (Qt 6) para [Runik](https://github.com/nextsigner/runik):
5 caballos corren en una pista recta de 1000 m (carriles anchos), con largada y llegada.
Gana uno al azar.

En Runik abrí `https://github.com/nextsigner/Nico`.

## Cómo se juega

1. Elegí tu caballo (opcional): 1 Alazán, 2 Zaino, 3 Tordillo, 4 Moro, 5 Bayo.
2. Tocá **▶ Largar**: cuenta 3, 2, 1 y largan.
3. Arriba se ven los metros que faltan y las posiciones en vivo.
4. Al terminar aparece el orden de llegada y si ganaste o perdiste.
   **Otra carrera** vuelve a empezar.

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
- `herramientas/stl_a_mesh.py`: el script que convierte un STL en los `.mesh`
  (`python3 stl_a_mesh.py caballo.stl carpeta_salida 0.85`).
