# Nico · Manuales de alarmas

App QML (Qt 6) para correr en [Runik](https://github.com/nextsigner/runik).

- **Buscador**: busca a la vez en la biblioteca de paneles y en el texto
  completo de los manuales PDF (página por página). No distingue acentos ni
  mayúsculas; con varias palabras exige que estén todas.
- **Biblioteca**: un panel por tarjeta, con su programación separada por
  función (entrar a programación, claves, coacción, test diario, tipos de
  zona, fallas, inalámbricos…).
- **Funciones**: compara una misma función en todos los paneles.
- **Manuales**: visor del texto de cada PDF, página por página.

Paneles incluidos: Caddx NX-4/NX-8, Caddx NX-8E, Vista 48, Lynx, DSC,
DSC Neo HSM2064, CyK, Alonso, Climax HSGW-MAX8-PSG, RSI Videofied y números
de receptoras.

## Estructura

```
main.qml              interfaz
js/paneles.js         biblioteca (editable a mano)
js/buscador.js        lógica de búsqueda
js/manuales.js        texto de los PDFs (generado)
tools/generar_indice.py
```

## Agregar un manual PDF

1. Sumar el archivo a la tabla `MANUALES` de `tools/generar_indice.py`.
2. Correr `python3 tools/generar_indice.py *.pdf` con todos los PDFs
   (necesita `pdftotext`; para páginas escaneadas usa `tesseract` si está).
3. Opcional: agregar el panel en `js/paneles.js` con `manual: "<id>"` para
   enlazarlo desde la biblioteca.
