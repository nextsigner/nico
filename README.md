# Nico · Lector del auto por ELM327

App para [Runik](https://github.com/nextsigner/runik) que se conecta por Bluetooth a un adaptador **ELM327**
enchufado en la toma OBD2 del auto y muestra lo que el auto informa. Está hecha en QML, con letra grande,
blanca sobre fondo negro.

**Solo lee.** No borra códigos ni modifica nada del auto.

## Probarla

1. **Instalar Runik** (v1.12.19.0 o más nuevo) desde
   [Runik Releases](https://github.com/nextsigner/runik/releases/latest):
   - `..._arm64-v8a.apk`: celulares de 64 bits, casi todos los actuales.
   - `..._armeabi-v7a.apk`: equipos de 32 bits, como algunas radios Android de auto.
2. Enchufar el ELM327 en el auto, poner el contacto y emparejarlo en los ajustes de Bluetooth de Android
   (clave `1234` o `0000`).
3. Cerrar cualquier otra app que use el adaptador (Torque, por ejemplo): atiende una sola a la vez.
4. Abrir en Runik `https://github.com/nextsigner/Nico` y tocar el adaptador en la lista. Si aparece como
   **OBDII** y **OBDBLE**, elegir **OBDII**.

La primera vez descarga [runik-conexion-plugin](https://github.com/nextsigner/runik-conexion-plugin), que
maneja el Bluetooth.

## Qué muestra

| Pantalla | Contenido |
|---|---|
| **Códigos de falla** | Guardados, pendientes y permanentes de motor y caja, con su descripción en español, y si está prendida la luz de motor. |
| **Datos en vivo** | Temperatura, vueltas, velocidad, presión, mezcla, tensión y todos los demás que ofrezca el auto. También AFR y presión del turbo; si el auto no informa la presión de admisión, se estiman con la carga absoluta y la temperatura del aire. |
| **Motor: bloques de medición** | Solo grupo VW: los mismos bloques que muestra VCDS (001, 003, 115...), con sus valores y unidades, de a 4. |
| **Módulos** | Busca las computadoras del auto y lee su número de pieza, programa y códigos. Cada una tiene un botón **Datos en vivo**. Los que usan el protocolo anterior de VW se buscan con un botón aparte, al final de la lista. Usarla con el auto detenido. |
| **Información** | Número de chasis, programa del motor, combustible, batería, protocolo y adaptador. |
| **Registro** | Todo lo que se habló con el adaptador. Con **Copiar** se puede pegar en un mensaje para revisar un problema. Si la app se cerró de golpe, al volver a abrirla están los últimos renglones. |

## Límites

- Códigos, datos e información sirven para cualquier auto con OBD2.
- **Módulos** necesita un auto con CAN de 11 bits. En el grupo Volkswagen (VW, Audi, Seat, Škoda) busca también ABS,
  airbag, tablero, climatizador y otros.
- De los módulos que hablan TP 2.0 (el protocolo anterior de VW) lee los bloques de medición, pero no los códigos.
- Algunos ELM327 clones no aceptan todas las órdenes que necesita la búsqueda de módulos.

## Datos en vivo de un módulo

- **Módulos modernos** (en un Vento 2013: tablero, volante, climatizador, puertas y otros). Del climatizador y el
  tablero ya aparecen con nombre los datos conocidos, como temperaturas, electroventilador, gas del aire, kilometraje y
  combustible. De los demás, VW no publica qué número
  tiene cada dato, así que la app los busca: prueba los 65.536 y guarda los que existen. Se puede cortar cuando se
  quiera y seguir otro día. Con **Ver en vivo** los lee una y otra vez, y los que cambian quedan resaltados: moviendo
  algo (una ventana, la temperatura del aire, el volante) se descubre cuál es. Con el airbag no se hace.
  Tocando un dato se le pone nombre. Con **Copiar** salen todos, con sus nombres.
- **Módulos anteriores** (motor, y en general ABS, caja y gateway): bloques de medición por TP 2.0. El ELM327 no conoce
  ese protocolo y la app lo arma trama por trama, así que depende de qué tan rápido sea el adaptador.

## Archivos

- `main.qml`: lanzador. Si algo falla, muestra el error para copiarlo.
- `Elm.qml`: las pantallas.
- `Obd.js`: la conversación con el ELM327, los códigos y las fórmulas.
- `Conocidos.js`: qué es cada dato de los módulos. Adaptado de [OBDb](https://github.com/OBDb), licencia
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- `pruebas/prueba.js`: prueba `Obd.js` contra un ELM327 simulado, sin auto: `node pruebas/prueba.js`.
