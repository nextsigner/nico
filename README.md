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
| **Datos en vivo** | Temperatura, vueltas, velocidad, presión, mezcla, tensión y los demás que ofrezca el auto (hasta 39). |
| **Módulos** | Busca las computadoras del auto y lee su número de pieza, programa y códigos. Usarla con el auto detenido. |
| **Información** | Número de chasis, programa del motor, combustible, batería, protocolo y adaptador. |
| **Registro** | Todo lo que se habló con el adaptador. Con **Copiar** se puede pegar en un mensaje para revisar un problema. Si la app se cerró de golpe, al volver a abrirla están los últimos renglones. |

## Límites

- Códigos, datos e información sirven para cualquier auto con OBD2.
- **Módulos** usa el protocolo UDS en autos con CAN de 11 bits. En el grupo Volkswagen (VW, Audi, Seat, Škoda)
  busca también ABS, airbag, tablero, climatizador y otros. Los autos de alrededor de 2013 y anteriores tienen
  módulos que hablan un protocolo propio de VW (TP 2.0): esos no aparecen acá, y para ellos hace falta VCDS.
- Algunos ELM327 clones no aceptan todas las órdenes que necesita la búsqueda de módulos.

## Archivos

- `main.qml`: lanzador. Si algo falla, muestra el error para copiarlo.
- `Elm.qml`: las pantallas.
- `Obd.js`: la conversación con el ELM327, los códigos y las fórmulas.
- `pruebas/prueba.js`: prueba `Obd.js` contra un ELM327 simulado, sin auto: `node pruebas/prueba.js`.
