# Nico · Caballo 3D corriendo

Prueba de un reproductor 3D para [Runik](https://github.com/nextsigner/runik):
el caballo "Lucky Chestnut" (STL de Meshy AI) galopando sobre una pista.
Es el primer paso para un juego de carreras de caballos.

En Runik abrí `https://github.com/nextsigner/Nico`.

## Cómo se usa

- **Un dedo**: girar la vista alrededor del caballo.
- **Dos dedos** (o la rueda del mouse): zoom.
- **⏸ Pausa / ▶ Correr**: frena o arranca el galope.
- **− / +**: velocidad (Paso, Trote, Galope, A fondo).
- **Girar**: la cámara da vueltas sola.
- **Textura**: foto / volteada / sin textura (si la foto se ve patas arriba, tocá "volteada").
- **Centrar**: vuelve a la vista inicial.

Texto grande, en negrita, blanco sobre fondo negro. Los botones funcionan con TalkBack.

## Cómo está hecho

- El STL original (717 mil triángulos) se simplificó a unos 94 mil y se separó
  en 6 partes: cuerpo, cabeza y las 4 patas (`caballo/*.mesh`).
- Los `.mesh` son el formato nativo de Qt Quick 3D, así que no hace falta
  ningún módulo extra en Runik (solo `QtQuick3D`).
- Cada pata gira desde la cadera o el hombro con un desfase distinto
  (galope de 4 tiempos); el cuerpo sube y baja y la cabeza cabecea.
- La textura (`caballo/textura.jpg`) es la foto del caballo de costado, proyectada
  sobre los dos lados; en el lado izquierdo la zona del 7 está espejada para que se lea bien.
- `herramientas/stl_a_mesh.py` es el script que hizo la conversión
  (`python3 stl_a_mesh.py caballo.stl carpeta_salida 0.45`).

El tutorial de truco que estaba antes sigue en el historial del repo
(commit `2c331af`) y las reglas están en [nextsigner/truco](https://github.com/nextsigner/truco).
