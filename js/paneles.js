.pragma library
// Biblioteca de paneles de alarma.
// Fuentes: "Manual interactivo" (manualinteractivo.com.ar, Mario Pizarro),
// Manual NX-8E, Plantilla DSC Neo HSM2064, Guía RSI Videofied y
// Normativas Climax.
//
// Cada panel tiene secciones { f: función, t: título, l: líneas }.
// Una línea que empieza con "## " se muestra como subtítulo.
// Para agregar un panel nuevo, copiá un bloque y completalo.

var funciones = [
    { id: "programacion", nombre: "Entrar a programación" },
    { id: "usuario",      nombre: "Códigos de usuario" },
    { id: "coaccion",     nombre: "Coacción" },
    { id: "hora",         nombre: "Poner en hora" },
    { id: "test",         nombre: "Test diario" },
    { id: "anular",       nombre: "Anular zonas" },
    { id: "zonas",        nombre: "Tipos de zona" },
    { id: "fallas",       nombre: "Fallas" },
    { id: "apertura",     nombre: "Apertura y cierre" },
    { id: "letras",       nombre: "Letras y pausas" },
    { id: "comunicacion", nombre: "Comunicación / receptoras" },
    { id: "inalambricos", nombre: "Inalámbricos y controles" },
    { id: "teclado",      nombre: "Teclados" },
    { id: "blanqueo",     nombre: "Blanqueo de fábrica" },
    { id: "plantilla",    nombre: "Plantilla de programación" },
    { id: "otros",        nombre: "Otros" }
]

var paneles = [
// ─────────────────────────────────────────────────────────────── CADDX
{
    id: "caddx", nombre: "Caddx NX-4 / NX-8", marca: "Caddx · NetworX",
    fuente: "Manual interactivo",
    resumen: "Programación por pasos con teclado de LEDs. Instalador de fábrica 9713.",
    secciones: [
    { f: "programacion", t: "Entrar y salir de programación", l: [
        "Entrar: *8 + código de instalador (ej: *8 9713)",
        "Luego elegir el equipo: 0# para la central",
        "Salir: tecla Salida 2 veces"
    ]},
    { f: "plantilla", t: "Plantilla de pasos", l: [
        "0#) 15*0*8*1*0*4*4*4*0*2*3*5****  (teléfono 1)",
        "1#) N° de reporte (ej: ce4c)",
        "2#) 13*",
        "3#) 8*2*",
        "4#) Eventos a reportar teléfono 1 (ver sección)",
        "6#) 15*4*8*9*7*5*7*3*3****  (teléfono 2)",
        "7#) N° de reporte (ej: ce4c)",
        "8#) 13*",
        "9#) 8*2*",
        "20#) 8*",
        "21#) Segmento 1: encender LEDs 1 y 3",
        "22#) 15*4*7*0*9*8*0*9*5****",
        "23#) Opciones del área (ver sección)",
        "24#) Tiempos de entrada y salida",
        "25#) a 36#) Tipos de zona y particiones",
        "37#) Supervisión y características (ver sección)",
        "38#) en NX-8 = 200, en NX-4 = 0",
        "39#) Segmento 1: encender 6 y 8",
        "40#) 4*15*0*2*10*0*3*0*0*0*",
        "41#) Segmento 1: encender 2 y 3",
        "42#) Clave de instalador ****",
        "44#) Clave de coacción ****",
        "51#) 0*7*2*** abonado común · 0*1*2*** abonado VIP",
        "110#) 8*",
        "112#) 6*"
    ]},
    { f: "comunicacion", t: "Paso 4# · Eventos a reportar (teléfono 1)", l: [
        "## Segmento 1 (LED encendido = reporta)",
        "1 Alarmas y restauración de zonas",
        "2 Aperturas y cierres",
        "3 Anulación de zonas y restauraciones",
        "4 Zonas con problemas y restauraciones",
        "5 Fallas eléctricas",
        "6 Corte de línea telefónica y sirena",
        "7 Reportes de verificación",
        "8 Comienzo y finalización de programación",
        "## Segmento 2",
        "1 Tamper y restauraciones",
        "2 Sobretensión auxiliar y restauraciones",
        "3 Fuera de enlace y restauraciones",
        "4 Pila baja y restauraciones",
        "5 Falla en expansor y restauración",
        "6 Falla de comunicación",
        "7-8 Reservado"
    ]},
    { f: "otros", t: "Paso 23# · Opciones (LED encendido / apagado)", l: [
        "## Segmento 1",
        "1 Armado rápido habilitado / deshabilitado",
        "2 Salir nuevamente habilitado / deshabilitado",
        "3 Anulación automática habilitada / deshabilitada",
        "4 Tecla pánico silencioso habilitada / deshabilitada",
        "5 Tecla pánico audible habilitada / deshabilitada",
        "6 Tecla fuego habilitada / deshabilitada",
        "7 Tecla médico habilitada / deshabilitada",
        "8 Tamper por teclado habilitado / deshabilitado",
        "## Segmento 2",
        "1 Apaga LEDs del teclado / los enciende",
        "2 Pide contraseña al anular / no pide",
        "3 Suena buzzer al anular / no suena",
        "4 Buzzer con batería baja o falla de red / no",
        "5 Posibilita conmutación de la anulación / no",
        "6 Armado automático silencioso / no",
        "7 Armado instantáneo habilitado / deshabilitado",
        "8 Reservado",
        "## Segmento 3 (reportes)",
        "1 Apertura y cierre",
        "2 Anulación de zonas",
        "3 Restauración de zonas",
        "4 Falla de zonas",
        "5 Tamper de zonas",
        "6 Cancelación de alarmas",
        "7 Cerrado reciente",
        "8 Error de salida"
    ]},
    { f: "otros", t: "Paso 24# · Tiempos de entrada y salida", l: [
        "Seg 1 Tiempo de entrada 1 · Seg 2 Tiempo de salida 1",
        "Seg 3 Tiempo de entrada 2 · Seg 4 Tiempo de salida 2",
        "Ejemplo: 24#20*40*20*40*"
    ]},
    { f: "zonas", t: "Pasos 25# a 36# · Zonas y particiones", l: [
        "25# Tipos de zona 01-08 (ej: 25#3*5*6*6*6*6*2*6*)",
        "26# Partición de zonas 01-08 (con 0 queda anulada)",
        "27# Tipos 09-16 · 28# Partición 09-16",
        "29# Tipos 17-24 · 30# Partición 17-24",
        "31# Tipos 25-32 · 32# Partición 25-32",
        "33# Tipos 33-40 · 34# Partición 33-40",
        "35# Tipos 41-48 · 36# Partición 41-48"
    ]},
    { f: "zonas", t: "Tipos de zona", l: [
        "2 · 24 hs audible",
        "3 · Demorada",
        "4 · Seguidora",
        "5 · Interior",
        "6 · Instantánea",
        "7 · 24 hs silenciosa",
        "11 · Key switch (llave)"
    ]},
    { f: "otros", t: "Paso 37# · Supervisión y características", l: [
        "## Segmento 1",
        "1 Buzzer por corte de línea con sistema armado",
        "2 Buzzer por corte de línea con sistema desarmado",
        "3 Golpe de sirena al armado",
        "4 Golpe de sirena al finalizar tiempo de salida",
        "5 Golpe de sirena al finalizar reporte",
        "6 Activa sirena por tiempo de zona de cruce",
        "7 Activa sirena por sabotaje de zona o gabinete",
        "8 Golpe de sirena al armado con CR",
        "## Segmento 2",
        "1 Salida de tensión para sirena",
        "2 Sirena de fuego NO recomienza (apagado: recomienza)",
        "3 Restauración inmediata por zona",
        "4 Verificación dinámica de batería al armar",
        "5 Verificación de batería ausente cada 12 s",
        "6 Verificación manual de sirena con *4",
        "7 Reporte de prueba al presionar *4",
        "8 Tamper de gabinete habilitado",
        "## Segmento 3 (reportes)",
        "1 Tamper de gabinete",
        "2 Falla de alimentación de red",
        "3 Batería baja",
        "4 Sobreconsumo en salida auxiliar",
        "5 Supervisión de sirena",
        "6 Corte de línea telefónica",
        "7 Falta de tierra",
        "8 Expansor (o teclado) en falla",
        "## Segmento 4",
        "1 Falla en la comunicación",
        "2 Registro de eventos completo",
        "3 Auto test (habilitar para test diario)",
        "4 Principio y fin de programación",
        "5 Fin de programación por PC",
        "6 DT con pila baja",
        "7 DT fuera de enlace",
        "8 Reservado",
        "## Segmento 5",
        "1 Muestra fallo por fuera de hora",
        "2 Duplicación de zonas",
        "3 Encendido: DESHABILITA las 8 zonas cableadas del panel",
        "4 Permite que 2 zonas de cruce a la vez generen alarma",
        "5 Encendido: no reporta anulación de zonas de armado forzado",
        "6 Reservado",
        "7 Reloj por cristal interno (apagado: frecuencia de red)",
        "8 Reservado"
    ]},
    { f: "usuario", t: "Cambio de clave de usuario", l: [
        "*5 + clave maestra (1234) + 01 + clave nueva + #"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "Cambio: paso 44# + coacción ****",
        "Disparar: usarla como si fuese una clave de usuario normal"
    ]},
    { f: "anular", t: "Anulación de zonas", l: [
        "[Anulación] + clave + n° de zona + [Anulación] + [Anulación]",
        "Varias: [Anulación] + clave + zona + [Anulación] + zona + [Anulación] + [Anulación]",
        "Las zonas anuladas quedan encendidas fijas en el teclado"
    ]},
    { f: "test", t: "Test diario", l: [
        "Paso 51#",
        "0*7*2*** test semanal",
        "0*1*2*** test diario",
        "Además: paso 37# segmento 4, LED 3 (auto test)"
    ]},
    { f: "fallas", t: "Fallas (LED de servicio)", l: [
        "## Luz 1 + luz:",
        "1 Sobrecarga",
        "2 Sirena",
        "3 Tamper de caja",
        "4 Fuente de expansor",
        "5 Batería baja expansor",
        "6 Tamper caja expansor",
        "7 Problema de expansor",
        "8 Reservado",
        "## Luz sola:",
        "2 Sabotaje de zona",
        "3 Batería baja de zona",
        "4 Pérdida supervisión de zona",
        "5 Problema en zona",
        "6 Falta de tono telefónico (45 V)",
        "7 Fallo de comunicación",
        "8 Pérdida de hora"
    ]},
    { f: "apertura", t: "Apertura y cierre", l: [
        "Encender el LED 1 en el segmento 3 del paso 23#"
    ]},
    { f: "hora", t: "Poner en hora y fecha", l: [
        "Hora: *97 + código de usuario + HH + MM (ej: *97 1234 10 30)",
        "Fecha: *96 + código de usuario + D + MM + AA (ej: *96 1234 3 06 15)"
    ]},
    { f: "letras", t: "Letras y números", l: [
        "LEDs: 1=1 · 2=2 · 3=4 · 4=8 · 5=16 · 6=32 · 7=64 · 8=128",
        "b = 11* · c = 12* · d = 13* · e = 14* · f = 15*",
        "Pausa en teléfono: 13*"
    ]},
    { f: "blanqueo", t: "Blanqueo de placa", l: [
        "Dentro de programación: 910#"
    ]},
    { f: "teclado", t: "Direccionamiento de teclado", l: [
        "*94 + código de instalador + n° de teclado + n° de partición",
        "Ejemplo: *94 9713 2 * 1"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── NX-8E
{
    id: "nx8e", nombre: "Caddx NX-8E", marca: "Caddx · NetworX",
    fuente: "Manual NX-8E (PDF, 111 páginas)", manual: "nx8e",
    resumen: "Hasta 192 zonas, 8 áreas y 240 usuarios. SIA / Contact ID. Instalador de fábrica 9713.",
    secciones: [
    { f: "programacion", t: "Entrar a programación (teclado LED o LCD)", l: [
        "*8 + clave de programación (fábrica 9713, con 6 cifras 971300)",
        "Los 5 LEDs de función parpadean; con clave válida quedan fijos",
        "Elegir equipo: 0# = central NX-8E",
        "Posición + # → se muestra el segmento 1 en binario",
        "Cargar dato + * → avanza al siguiente segmento",
        "# sale de la posición sin guardar el segmento actual",
        "Policía = posición siguiente · Fuego = anterior · Médico = última",
        "Salir: Salida (a selección de equipo) y Salida otra vez",
        "No se puede entrar con un área armada. Tiempo máximo 15 min"
    ]},
    { f: "otros", t: "Segmentos numéricos y de funciones", l: [
        "Numérico: valor 0-15 ó 0-255. LEDs: Z1=1 Z2=2 Z3=4 Z4=8 Z5=16 Z6=32 Z7=64 Z8=128",
        "Ejemplo: 66 → LEDs 2 y 7 encendidos (2+64)",
        "Funciones: teclas 1-8 encienden/apagan cada opción, luego *",
        "En LCD los valores 10-15 se ven en hexadecimal: 11 (B), 14 (E)"
    ]},
    { f: "blanqueo", t: "Volver a programación de fábrica", l: [
        "Entrar a programación, elegir equipo (0#) y teclear 910#",
        "Pita 3 veces; tarda unos 6 segundos"
    ]},
    { f: "teclado", t: "Dar de alta equipos del bus", l: [
        "Todos conectados y con dirección no repetida",
        "Entrar y salir de programación: la central explora el bus (≈12 s)",
        "Si un equipo dado de alta no responde se enciende Servicio"
    ]},
    { f: "comunicacion", t: "Posiciones de comunicación", l: [
        "0 Teléfono 1 (20 seg.) · 1 Abonado tel. 1 · 2 Formato tel. 1",
        "3 Intentos tel. 1 · 4 Eventos tel. 1 · 5 Áreas tel. 1",
        "6-11 Ídem teléfono 2 · 12-17 Ídem teléfono 3",
        "18 Formato a medida · 19 Clave control remoto bidireccional",
        "20 Timbres para responder · 21 Control remoto bidireccional",
        "22 Número de retrollamada al ordenador",
        "En teléfonos: 13 = espera 4 s · 15 = marcación por pulsos"
    ]},
    { f: "otros", t: "Posiciones del área y del sistema", l: [
        "23 Funciones del área 1 (5 segmentos)",
        "24 Tiempos de entrada/salida área 1 (10-255 s)",
        "25-36 Tipos de zona y áreas de las zonas 1-48",
        "37 Varias funciones del sistema · 38 Contador auto-anulación",
        "39 Sonido del teclado · 40 Temporizadores del sistema",
        "41 Opciones de claves · 42 Clave de instalador",
        "43 Clave de programación · 44 Clave bajo presión (coacción)",
        "45-49 Salidas programables",
        "51 Auto-test · 52-55 Horarios de conexión/desconexión",
        "56-83 Códigos para formatos lentos",
        "88-109 Abonado, funciones y tiempos de áreas 1-8",
        "110-169 Configuración de los 30 tipos de zona",
        "170-205 Tipos y áreas de zonas 49-192"
    ]},
    { f: "otros", t: "Posición 23 · Funciones del área 1", l: [
        "## Segmento 1",
        "1 Conexión rápida · 2 Re-salida · 3 Anulación interior automática",
        "4 Tecla policía silenciosa · 5 Tecla policía audible",
        "6 Tecla fuego · 7 Tecla médico · 8 Tamper por 30 teclas erróneas",
        "## Segmento 2",
        "1 Auto apagado de LEDs · 2 Clave para anular zonas",
        "3 Aviso de zona anulada · 4 Aviso de fallo de red / batería baja",
        "5 Anulación manual de zona interior · 6 Auto-conexión silenciosa",
        "7 Modo instantáneo automático · 8 Puerta de fin de grupo",
        "## Segmento 3 (transmisión)",
        "1 Conexión/desconexión · 2 Anulación · 3 Reposición",
        "4 Avería de zonas · 5 Tamper de zonas · 6 Cancelación",
        "7 Conexión reciente · 8 Error de salida",
        "## Segmento 4",
        "1 Conexión tarde / desconexión temprana · 2 Auto-conexión perimetral"
    ]},
    { f: "zonas", t: "Tipos de zona (fábrica)", l: [
        "1 Diurna",
        "2 24 hs audible",
        "3 Retardada primaria",
        "4 Interior sin auto-anulación",
        "5 Interior con auto-anulación",
        "6 Instantánea",
        "7 24 hs silenciosa",
        "8 Fuego",
        "9 Retardada secundaria",
        "10 24 hs audible supervisada",
        "11 Zona de llave",
        "12-30 Ver manual (posiciones 110-169 los modifican)"
    ]},
    { f: "usuario", t: "Claves", l: [
        "Usuario 1 de fábrica: 1234 (o 123456 con 6 cifras)",
        "Hasta 240 claves de 4 cifras o 160 de 6",
        "Clave de programación también arma/desarma (usuario 255)"
    ]},
    { f: "coaccion", t: "Clave bajo presión", l: [
        "Posición 44. Al armar/desarmar con ella envía coacción (usuario 254)"
    ]},
    { f: "test", t: "Auto test", l: [
        "Posición 51: control de auto-test",
        "Posición 37 segmento 4: auto-test solo con sistema conectado"
    ]},
    { f: "teclado", t: "Prueba de andado (LCD)", l: [
        "* Chivato + clave maestra → disparar sensores (ding-dong)",
        "Clave maestra de nuevo para terminar. Ver memoria con *90"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── VISTA 48
{
    id: "vista48", nombre: "Vista 48", marca: "Honeywell · Ademco",
    fuente: "Manual interactivo",
    resumen: "Entrar con código de instalador + 800. Zonas inalámbricas desde la 09, llaveros desde la 49.",
    secciones: [
    { f: "programacion", t: "Entrar a programación", l: [
        "Código de instalador + 800 (ej: 4112800)",
        "Programar zonas: dentro de programación *56"
    ]},
    { f: "plantilla", t: "Plantilla de campos", l: [
        "20 Código de instalador",
        "23 0,0,0",
        "24 ID home 3 veces",
        "34 Tiempo de salida 30-30-30",
        "35 Tiempo de entrada 15-15-16",
        "37 1,1,3 sin controles · 1,1,1 con controles",
        "38 0-4,0-4,0-4",
        "41 Tel 1 08104440235",
        "42 Tel 2 48975733",
        "43 / 44 Código de reporte (ej: cec4)",
        "47 1 (tipo de tono)",
        "48 7-7 (formato)",
        "50 0 (retardo robo)",
        "60 1-0 informe avería",
        "62 1-0 informe C.A.",
        "63 1-0 informe B.B.",
        "64 1-0 informe prueba test",
        "65 1-1-1 con apertura y cierre · 0-0-0 sin",
        "66 1-1,1-1,1-1 con A/C parcial · 0-0,0-0,0-0 sin",
        "67 1-0 informe trans. B.B. RF",
        "68 1-0 informe cancelación",
        "70 1 informe restablec. alarma",
        "71 1-0 restab. avería · 73 1-0 restab. C.A.",
        "74 1-0 restab. B.B. · 75 1-0 restab. B.B. RF",
        "76 1-0 informe prueba test",
        "77 / 78 0-0 horario de verano",
        "94 47098095",
        "95 #15 (contador de rings)",
        "181 3 (frecuencia 50 Hz)",
        "197 1 (intervalo tiempo salida)"
    ]},
    { f: "inalambricos", t: "Zonas inalámbricas y llaveros", l: [
        "Desde la zona 09 están las inalámbricas; desde la 49 los llaveros",
        "Habilitar llaveros: clave maestra + 802 + #4 + n° de zona de CR",
        "Receptora 5883: poner el jumper 6 en ON",
        "## Tipos de lazo",
        "2 = EX (zona expansor cableado)",
        "3 = RF (transmisor RF supervisado)",
        "4 = SS (transmisor RF sin supervisión)",
        "5 = BR (transmisor tipo botón sin supervisión)",
        "7 = PIR (detector RF de movimiento)",
        "MGI: TZ 3 L2 · MGI precableado: TZ 3 L1",
        "Llavero: TZ 5, lazo 1-4",
        "## Tipos de zona de CR",
        "21 Armado total · 22 Desarmado · 20 Parcial · 06 Pánico"
    ]},
    { f: "zonas", t: "Tipos de zona", l: [
        "00 Anulada / inhabilitada",
        "01 Entrada/salida",
        "02 Entrada/salida 2",
        "03 Perimetral",
        "04 Interior",
        "06 24 hs silenciosa",
        "07 24 hs audible",
        "08 Policía",
        "09 Fuego",
        "11 Llave (key switch)"
    ]},
    { f: "usuario", t: "Cambio de clave de usuario", l: [
        "Clave actual + 802 + clave nueva + clave nueva",
        "Ejemplo: 1234 802 2345 2345"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "Clave maestra + 808 + clave nueva (ej: 1234 808 2580)",
        "Luego atributos: clave de usuario + 808 + #13",
        "Se usa como una clave normal"
    ]},
    { f: "hora", t: "Poner en hora", l: [
        "Código maestro + #63 y cargar la hora"
    ]},
    { f: "test", t: "Test diario", l: [
        "Código de instalador + #64: calendario 25, evento 11, horario 3 am",
        "Días 11111111111, repetir 1, aleatorio 1"
    ]},
    { f: "anular", t: "Anulación de zonas", l: [
        "Clave de usuario + 6 + n° de zona (ej: 1234 6 05)"
    ]},
    { f: "fallas", t: "Fallas", l: [
        "EA · Zona de salida o interior abierta en tiempo de entrada",
        "CA · Zona de salida o interior abierta en tiempo de salida",
        "94 · Fallo de línea telefónica",
        "dd · Test en curso"
    ]},
    { f: "apertura", t: "Apertura y cierre", l: [
        "65: 1-1-1 con apertura y cierre · 0-0-0 sin",
        "66: 1-1-1 con apertura y cierre parcial · 0-0-0 sin"
    ]},
    { f: "letras", t: "Letras y números", l: [
        "## Número telefónico",
        "* = #11 · # = #12 · Pausa = #13",
        "## Código de reporte",
        "b = #11 · c = #12 · d = #13 · e = #14 · f = #15"
    ]},
    { f: "teclado", t: "Teclados", l: [
        "Teclado cableado: dirección 16 (se entra presionando 1 y 3)",
        "Teclado inalámbrico: 1-22 · 2-1 · 3-2 · 4-0 · 5-2 · 6-0",
        "## Teclado 5828 (mantener 1 y 3 durante 5 s)",
        "01 ID house 1 al 31",
        "02 1 para V48, 2 para Lynx",
        "03 Tiempo de salida: 1 = 15 s, 2 = 30 s",
        "04 0 = sin voz, 1 = con voz",
        "05 Protocolo de voz: 1 = Lynx, 2 = V48",
        "06 0 = teclas de pánico, 1 = teclas de armado ABCD"
    ]},
    { f: "otros", t: "Tests y emergencias", l: [
        "Test de paseo: clave maestra + 50",
        "1 + * médico · 3 + # fuego · * + # pánico"
    ]},
    { f: "blanqueo", t: "Valores de fábrica", l: [
        "*97 – 1 todo de fábrica",
        "*97 – 3 solo claves"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── LYNX
{
    id: "lynx", nombre: "Lynx", marca: "Honeywell · Ademco",
    fuente: "Manual interactivo",
    resumen: "Entrar con 4112 + 800, salir con *99. Programación de zonas con *56.",
    secciones: [
    { f: "programacion", t: "Entrar a programación", l: [
        "Código de instalador (o 4112) + 800 → 4112800",
        "Salir: *99",
        "Zonas: dentro de programación *56"
    ]},
    { f: "plantilla", t: "Plantilla de campos", l: [
        "20 Código 4 dígitos: 4112 (4 últimos del contrato)",
        "21 Armado rápido: 1",
        "22 Luz de teclado: 1",
        "23 Anulación rápida: 0",
        "24 ID home: 01 a 31 (n° de teclado)",
        "26 Aviso por zona: 0",
        "27 Reloj: 1",
        "28 Alimentación: 1 (50 Hz)",
        "32 Sirena incendio: 0 (2 min) · 33 Sirena alarma: 0 (2 min)",
        "34 Salida · 35 Entrada 1 · 36 Entrada 2 (00-99 s)",
        "37 Aviso de salida: 0",
        "38 Campana de armado: 2 (al usar CR)",
        "39 Estado previo: 1 (al perder alimentación)",
        "40 Acceso PBX: máx. 6 dígitos",
        "41 Tel 1 · 42 Tel 2",
        "43 / 44 Código de reporte (para borrar *43 / *44)",
        "47 Pulsos o tono: 1 (tono)",
        "48 Formato: 7 (Contact ID)",
        "49 Reporte dividido/dual: 0",
        "50 Retardo al llamar: 0",
        "51 Test: 0 sin, 1 diario, 2 semanal",
        "52 1° reporte de prueba: 1 (6 hs tras salir)",
        "53 Sescoa/Radionics: 0",
        "58 Interferencia RF: 0",
        "59 / 60 Error de salida: 0 / 10",
        "61 Anulación: 0 · 62 Pérdida AC: 10 · 63 Bat. baja: 10",
        "64 Prueba: 10 · 65 Abierto: 1 · 66 Armado: 1",
        "67 Bat. baja RF: 10 · 68 Cancelación: 10",
        "70 Rest. alarma: 1 · 71 Rest. problema: 10 · 72 Anulación: 0",
        "73 Rest. C/A: 10 · 74 Rest. bat. baja: 10",
        "75 / 76 Restab. prueba: 0 / 10",
        "87 a 93: 0 / 92 = 1",
        "94 Callback: 4709 8095",
        "95 Rings para download: 15"
    ]},
    { f: "inalambricos", t: "Programar zonas (*56)", l: [
        "a01 N° de zona: 01 cableada · 02-25 DT · 26-41 CR · 95, 96, 99 emergencia",
        "b Tipo de zona (ver Tipos de zona)",
        "c Código de informe: 10",
        "d Tipo de entrada: 03 supervisada 5816 · 04 no supervisada · 05 CR · 07 PIR 5890",
        "e Lazo: 5890 lazo 1 · 5816 lazo 1 ampolla, lazo 2 bornera",
        "  CR: lazo 1 pánico, 2 off, 3 on, 4 parcial",
        "f Borrar ID: 00 en tipo borra todo · 0 ignora · 1 borra ID",
        "1a Grabar zona: 0 hasta 1c · 1 hasta 1b · 2 copia ID · 3 muestra ID · 9 hasta f",
        "1b Grabar ID: 7 dígitos y terminar con *",
        "1c Descriptor de voz: 0 siguiente zona · 1 descriptor"
    ]},
    { f: "zonas", t: "Tipos de zona", l: [
        "00 Anulada",
        "01 Entrada/salida",
        "02 Entrada/salida 2",
        "03 Perimetral",
        "04 Interior",
        "06 24 hs silenciosa",
        "07 24 hs audible",
        "11 Llave (key switch)",
        "20 Parcial · 21 Armado · 22 Desarmado (CR)"
    ]},
    { f: "usuario", t: "Cambio de clave de usuario", l: [
        "Clave actual + 802 + clave nueva + clave nueva",
        "Ejemplo: 1234 802 2345 2345"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "Clave maestra + 808 + clave nueva (ej: 1234 808 2580)",
        "Se usa como una clave normal"
    ]},
    { f: "hora", t: "Poner en hora", l: [
        "Sin dato en el manual interactivo"
    ]},
    { f: "test", t: "Test diario", l: [
        "En programación, campo 51 = 1"
    ]},
    { f: "anular", t: "Anulación de zonas", l: [
        "Clave de usuario + 6 + n° de zona (ej: 1234 6 05)"
    ]},
    { f: "fallas", t: "Fallas", l: [
        "EA · Zona de salida o interior abierta en tiempo de entrada",
        "CA · Zona de salida o interior abierta en tiempo de salida",
        "94 · Fallo de línea telefónica",
        "dd · Test en curso"
    ]},
    { f: "apertura", t: "Apertura y cierre", l: [
        "65: 1 con apertura y cierre · 0 sin",
        "66: 1 con apertura y cierre parcial · 0 sin"
    ]},
    { f: "letras", t: "Letras y números", l: [
        "## Número telefónico",
        "* = #11 · # = #12 · Pausa = #13",
        "## Código de reporte",
        "a = #10 · b = #11 · c = #12 · d = #13 · e = #14 · f = #15"
    ]},
    { f: "teclado", t: "Teclado 5828", l: [
        "Mantener 1 y 3 durante 5 segundos",
        "01 ID house 1 al 31",
        "02 1 para V48, 2 para Lynx",
        "03 Tiempo de salida: 1 = 15 s, 2 = 30 s",
        "04 0 = sin voz, 1 = con voz",
        "05 Protocolo de voz: 1 = Lynx, 2 = V48",
        "06 0 = teclas de pánico, 1 = teclas de armado ABCD"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── DSC
{
    id: "dsc", nombre: "DSC (Power / PC585-1616)", marca: "DSC",
    fuente: "Manual interactivo",
    resumen: "Entrar con *8 + instalador (5555). Secciones de 3 dígitos.",
    secciones: [
    { f: "programacion", t: "Entrar a programación", l: [
        "*8 + código de instalador (ej: *8 5555)",
        "Salir: # varias veces"
    ]},
    { f: "plantilla", t: "Secciones principales", l: [
        "001-004 Tipos de zona 1-8, 9-16, 17-24, 25-32",
        "005 Tiempos: 030 000 030 002 (entrada 1, entrada 2, salida, minutos de sirena)",
        "006 Clave de instalador (4 últimos del contrato)",
        "007 Clave maestra (1234)",
        "013-016 Opciones del sistema (ver sección)",
        "101-132 Atributos de zona 1-32",
        "202-205 Habilitar zonas 1-8, 9-16, 17-24, 25-32 (LED encendido = habilitada)",
        "301 Teléfono receptora 1: 08104440235",
        "303 Teléfono receptora 2: 48975733",
        "310 Código de reporte (ej: cce9)",
        "338 00 00 00",
        "360 Formato: 03 03",
        "365 Apertura y cierre / Links",
        "370 000 000 000 000 030 003 001 000 000 000",
        "371 Hora del test (siempre programarla)",
        "380 / 381 Opciones del comunicador",
        "701 / 702 Opciones internacionales",
        "804 Dispositivos inalámbricos",
        "904 Prueba de enlace RF"
    ]},
    { f: "otros", t: "013 · Opciones (encendido / apagado)", l: [
        "1 Normal cerrado / resistencia fin de línea",
        "2 Resistencias dobles / simples",
        "3 Muestra zonas abiertas / no",
        "4 Muestra tamper de zonas / no",
        "5 Duplicación habilitada / no",
        "6 Falla salida audible / no",
        "7 Memoriza eventos con corte de com. / no",
        "8 Señal de fuego temporal / pulsante"
    ]},
    { f: "otros", t: "014 · Sirenazos", l: [
        "1 Sirenazo al armar",
        "2 Sirenazo al autoarmado",
        "3 Sirenazo en demora de salida",
        "4 Sirenazo en demora de entrada",
        "5 Sirenazo en zona abierta",
        "6 Salida audible por buzzer",
        "7 Terminación de demora de salida",
        "8 Sirena de incendio continua / temporizada"
    ]},
    { f: "otros", t: "015 · Teclas y TLM", l: [
        "1 Tecla de incendio",
        "2 Pánico audible / silencioso",
        "3 Salida rápida",
        "4 Armado rápido",
        "5 Requiere código para anular",
        "6 Código maestro NO modificable / modificable",
        "7 TLM (supervisión de línea) habilitada",
        "8 TLM audible por sirena / por beeps"
    ]},
    { f: "otros", t: "016 · Teclado", l: [
        "1 Falla de C/A mostrada",
        "2 LED sistema indica falla C/A",
        "3 Apaga luz de teclado sin usar / siempre encendida",
        "4 Pide código para encender teclado",
        "5 Iluminación interna encendida",
        "6 Conservación de energía",
        "7 Terminación de demora de salida",
        "8 Sabotaje de teclado"
    ]},
    { f: "zonas", t: "Atributos de zona (101 a 132)", l: [
        "101 = zona 01, 102 = zona 02, etc. (encendido / apagado)",
        "1 Audible / silenciosa",
        "2 Continua / por pulsos",
        "3 Chime habilitado",
        "4 Permite ser anulada",
        "5 No se puede activar con zona en falla",
        "6 Corte del comunicador",
        "7 Demora de transmisión",
        "8 Inalámbrica / cableada"
    ]},
    { f: "zonas", t: "Tipos de zona", l: [
        "00 Anulada",
        "01 Demorada 1",
        "02 Demorada 2",
        "03 Instantánea",
        "04 Interior",
        "05 Interior presente/ausente",
        "06 Interior presente/ausente demorada",
        "07 Incendio 24 hs demorada",
        "08 Incendio 24 hs",
        "11 24 hs audible",
        "12 Atraco 24 hs",
        "16 Pánico 24 hs",
        "22 Armado/desarmado PB1"
    ]},
    { f: "comunicacion", t: "365 / 380 / 381 · Comunicador", l: [
        "## 365",
        "1 Apertura y cierre a receptora 1 · 2 a receptora 2",
        "3 Teléfono 1 vía Links · 4 Teléfono 2 vía Links",
        "## 380 (encendido / apagado)",
        "1 Comunicador habilitado",
        "2 Restauración en corte de sirena / siguen zonas",
        "3 Marcación por pulsos / multifrecuencia",
        "4 Pasa a multifrecuencia al 5° intento / siempre",
        "5 3er teléfono habilitado",
        "6 Marcación alterna tel. 1 y 3 / el 3 de ayuda",
        "7 Llama al GSM también como línea / GSM de ayuda",
        "8 Inactividad sigue zona (horas) / armado (días)",
        "## 381",
        "1 Timbre de regreso · 2 Timbre de regreso campana",
        "3 SIA envía código programado / automático",
        "4 Confirmación de cierre",
        "7 Contact ID envía código programado / automático"
    ]},
    { f: "otros", t: "701 / 702 · Opciones", l: [
        "## 701",
        "1 50 Hz / 60 Hz",
        "2 Reloj por cristal / por C/A",
        "3 Inhibir armado por AC/DC",
        "4 Sabotajes del sistema",
        "5 Códigos de 6 / 4 dígitos",
        "6 Detección de tono de ocupado",
        "7 Carga de batería alta corriente",
        "## 702",
        "1 Marcación 33/67 / 40/60",
        "2 Marcación forzada",
        "3 Test en minutos / días",
        "4 Reconocimiento 1600 Hz",
        "5 ID tono · 6 Tono 2100 / 1300 Hz",
        "7 DLS 1 por hora / 6 horas",
        "8 Campana / falla en FTC armado"
    ]},
    { f: "inalambricos", t: "Inalámbricos", l: [
        "804 + n° de zona + código (serie)",
        "Desde la zona 41 en adelante son los CR",
        "## Revisar siempre al programar una zona",
        "1° Número de serie: 804 (01 al 32)",
        "2° Tipo de zona: 001 (01 al 08)",
        "3° Atributo 8 (inalámbrica): 101 al 132",
        "4° Probar enlace RF: 904 (01 al 32)"
    ]},
    { f: "usuario", t: "Cambio de clave de usuario", l: [
        "*5 + clave actual + 40 + clave nueva + #"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "*5 + maestra + 33 + coacción + # (activa)",
        "*5 + maestra + 34 + coacción + # (desactiva)"
    ]},
    { f: "hora", t: "Poner en hora", l: [
        "*6 + código maestro + 1 + HH MM DD MM AA",
        "Ejemplo: *6 1234 1 1010 0101 01"
    ]},
    { f: "test", t: "Test diario", l: [
        "370: 000 000 000 000 030 003 001 000 000 000",
        "371: hora del test HHMM (ej: 1010)",
        "380: apagar el LED 8"
    ]},
    { f: "anular", t: "Anulación de zonas", l: [
        "*1 + código de usuario + n° de zona (ej: *1 1234 01 #)"
    ]},
    { f: "fallas", t: "Fallas (*2)", l: [
        "## Luz 1 + luz:",
        "1 Batería baja",
        "2 Falla de sirena",
        "3 Falla general del sistema",
        "4 Sabotaje",
        "5 Comunicación perdida con módulo",
        "## Luz sola:",
        "2 Falla de C/A",
        "3 Falta de tono (45 V)",
        "4 Fallo de comunicación",
        "5 Falla de zona (posible fin de línea)"
    ]},
    { f: "apertura", t: "Apertura y cierre", l: [
        "365: encender el LED 1"
    ]},
    { f: "letras", t: "Letras y números", l: [
        "## Número telefónico",
        "b = * · c = # · d = pide tono · e = pausa · f = fin de número",
        "## Código de reporte",
        "a = 1 · b = 2 · c = 3 · d = 4 · e = 5 · f = 6"
    ]},
    { f: "teclado", t: "Direccionamiento de teclados", l: [
        "Dentro de programación del teclado: 000",
        "Ejemplo: 000: 1 04 y salir con ##",
        "Ejemplo: 000: 3 03 y salir con ##"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── DSC NEO
{
    id: "dscneo", nombre: "DSC Neo HSM2064", marca: "DSC",
    fuente: "Plantilla de programación (oct. 2021)", manual: "dscneo",
    resumen: "*8 + 5555. Hasta 64 zonas inalámbricas en [804] con HSM2HOST o HS2LCDRF.",
    secciones: [
    { f: "programacion", t: "Entrar a programación", l: [
        "[*] + [8] + código de instalador (fábrica 5555)",
        "Idioma: 000 > 000 = 02 español. Salir con # dos veces para que tome el cambio"
    ]},
    { f: "zonas", t: "001 · Definición de zonas (001-064)", l: [
        "000 Zona nula",
        "001 Demora 1",
        "002 Demora 2",
        "003 Instantánea",
        "004 Seguidor",
        "005 Interior presente/ausente",
        "006 Retardo presente/ausente",
        "008 Fuego estándar",
        "017 Robo 24 hs",
        "042 Asalto 24 hs",
        "066 Armado para caja fuerte"
    ]},
    { f: "plantilla", t: "005 · Tiempos", l: [
        "## Sistema (000)",
        "002 Corte de sirena (minutos)",
        "000 Retardo de sirena (minutos)",
        "060 Tiempo de verificación de robo",
        "008 Tiempo de atraco expresado en horas",
        "025 Respuesta de lazo de zona (x10 ms)",
        "## Partición 1 a 4 (001-004)",
        "030 Retardo de entrada 1 · 030 Retardo de entrada 2",
        "030 Retardo de salida · 10 Retardo de reinicio (s)"
    ]},
    { f: "plantilla", t: "006 · Códigos", l: [
        "001 Código de instalador: 4 últimos del contrato",
        "002 Código maestro: clave del cliente"
    ]},
    { f: "plantilla", t: "013-024 · Opciones del sistema", l: [
        "013 Op. 3 SÍ fallas en arm/desarm · Op. 4 SÍ servicio en falla o sabotaje",
        "014 Op. 1 SÍ/NO disparo de sirena en armado",
        "015 Op. 1 SÍ tecla [F] · Op. 7 SÍ/NO línea telefónica",
        "016 Op. 1 falla 220 V visible · 2 luz de servicio titila · 5 luz siempre · 8 sabotaje de teclados",
        "017 Op. 8 SÍ/NO disparo de sirena en armado parcial",
        "019 Op. 6 SÍ permite habilitar coacción en *5",
        "022 Op. 4 SÍ testeo diario en horas · Op. 6 audio bidireccional",
        "023 Op. 4 SÍ menú *1 requiere código",
        "024 Op. 1 AC 50 Hz · Op. 2 cristal interno · Op. 5 reloj en tiempo real",
        "En todas: el resto de las opciones apagadas"
    ]},
    { f: "plantilla", t: "200 / 201-208 · Particiones", l: [
        "200 > 001-008: habilitar particiones a usar (1-4)",
        "201-208: asignar zonas a cada partición (S incluida, N excluida)"
    ]},
    { f: "comunicacion", t: "Comunicación (IP / celular)", l: [
        "300 Camino receptor 1 a 4 = 2 (autoruteo comunicador alterno)",
        "311-318 Apertura y cierre por partición: alarma/restaura, sabotaje, A/C → SÍ receptoras",
        "350 Formato receptores 1-4 = 4 (SIA automático)",
        "377 001 Auto apagado 000 000 000",
        "377 002 Retardo de comunicación 000 030 010 001 030 000",
        "377 003 Ciclo de prueba 024 (cada 24 hs)",
        "377 004 Horario de test HHMM",
        "380 Op. 1 SÍ habilita comunicaciones",
        "382 Op. 5 SÍ comunicador alterno",
        "383 Op. 2 SÍ código de reporte de 6 dígitos",
        "310 000 Código de cuenta 35XXXX (6 dígitos)",
        "384 Respaldo: 2 recep. 2 del 1 · 3 recep. 3 del 2 · 4 recep. 4 del 3",
        "401 Op. 7 SÍ solicitudes DLS 5",
        "804 810 Op. 1 SÍ no arma con inhibición RF",
        "850 Medir señal celular: N/A, GPRS, EDGE, HSDPA, HSUPA",
        "982 000 Op. 1 SÍ carga rápida de batería"
    ]},
    { f: "comunicacion", t: "Con línea telefónica / GSM / Nanocom de respaldo", l: [
        "015 Op. 1 tecla [F] · Op. 7 SÍ línea de teléfono",
        "300 Receptores 1-2 = 2 (alterno) · 3-4 = 1 (línea telefónica)",
        "301 003 08104440067 · 301 004 45131224",
        "350 Formato receptores 1-4 = 3 (Contact ID)",
        "383 Op. 2 NO → código de reporte de 4 dígitos",
        "310 000 Código de cuenta C00XXXX (4 dígitos)",
        "380 Op. 1 · 382 Op. 5 · 384 respaldos como en IP"
    ]},
    { f: "usuario", t: "Claves y tags del cliente", l: [
        "Clave maestra: [*][5] + maestro + [001] + [*] + clave",
        "Registrar tag: [*][5] + maestro + [002]-[500] + [*] + [>] opciones de usuario + Registrar tag + [*] + presentar tag",
        "Borrar tag: igual, eligiendo Borrar tag + [*]",
        "App Smart: [*][5] + maestro + [045] + [*] + 4 últimos del código de reporte",
        "  y en opciones de usuario habilitar Supervisor y Acceso remoto (S)"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "[*][5] + maestro + [033] + [*] + código de coacción",
        "Luego en opciones de usuario de esa clave habilitar Código coacción (S)",
        "Requiere 019 opción 6 en SÍ"
    ]},
    { f: "hora", t: "Fecha y hora", l: [
        "[*][6] + código maestro + [>] + [*] + HH MM MM DD AA"
    ]},
    { f: "test", t: "Test diario", l: [
        "377 003 = 024 (ciclo 24 hs) · 377 004 = horario HHMM",
        "022 opción 4 SÍ (testeo diario en horas)"
    ]},
    { f: "inalambricos", t: "Inalámbricos [804]", l: [
        "Requiere HSM2HOST o teclado HS2LCDRF en el bus",
        "Los ID quedan en el panel: un reseteo de fábrica los borra",
        "## Zonas (hasta 64)",
        "[*][8] + instalador + [804] + [000] + mantener botón ENROL hasta LED ámbar",
        "Confirmar con [*]: n° de zona (001-064), tipo, partición (# avanza) y nombre",
        "PG-9904 PIR · PG-9984 PIR doble · PG-9934 Pircam",
        "PG-9945 magnético · PG-9994 PIR exterior · PG-9944 Pircam exterior",
        "## Controles remotos (hasta 32)",
        "[804] + [000] + mantener pánico (*) 20 s; soltar al 2° encendido del LED",
        "[*] y asignar llavero 001-032, partición y usuario 0001-0500",
        "## Teclados inalámbricos (hasta 8)",
        "[804] + [000] + mantener [1] y [*] en el teclado",
        "[*] y asignar teclado 002-008, partición y etiqueta",
        "## Borrar",
        "[804] + 901 zonas · 902 llaveros · 903 sirenas · 904 repetidoras · 905 teclados",
        "990 ver todos. Elegir con [<] [>] y [*] para borrar"
    ]},
    { f: "teclado", t: "Módulos [900] [902] [903]", l: [
        "## [900] Información del sistema",
        "000 versión del panel · 001-016 teclados · 101-116 HSM2108",
        "460 comunicador alterno · 461 HSM2Host · 501-504 fuentes HSM2300",
        "## [902] Agregar/quitar módulos",
        "000 asociación automática · 001 asociación · 002 asignación de ranura",
        "003 editar ranura · 101 eliminar teclados · 102 eliminar HSM2108",
        "106 eliminar HSM2Host · 109 eliminar HSM2300 · 110 eliminar HSM2204",
        "## [903] Confirmar módulos",
        "000 ver todos · 001 teclados · 002 HSM2108 · 006 HSM2Host · 009 HSM2300",
        "101-109 confirmar cada tipo"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── CYK
{
    id: "cyk", nombre: "CyK", marca: "CyK",
    fuente: "Manual interactivo",
    resumen: "Instalador + *0#. Direcciones hexadecimales de 2 dígitos terminadas en #.",
    secciones: [
    { f: "programacion", t: "Entrar a programación", l: [
        "Código de instalador + *0#",
        "Salir: *#"
    ]},
    { f: "plantilla", t: "Direcciones", l: [
        "00 Código de instalador: 00012345#",
        "01 Usuarios 1 a 8: 0191234E#",
        "09 Opciones de armado: 090103#",
        "0A Formato de comunicación: 0A5555#",
        "0B Control de comunicaciones: 0B021108#",
        "0C Código de reporte receptora 1",
        "0D / 0E / 0F Teléfono receptora 1 (dígitos 1-6, 7-12, 13-18)",
        "10 Código de reporte receptora 2",
        "11 / 12 / 13 Teléfono receptora 2",
        "14 / 15 / 16 Teléfono bidireccional",
        "17-1E Códigos de transmisión zonas 1-8 (ej: 1710E100#)",
        "  Pos. 1-2 alarma · 3-4 restauración · 5-6 anulación",
        "1F-26 Control de zonas 1-8",
        "27 Tecla A médica: 271104#",
        "28 Tecla B fuego: 282201#",
        "29 Tecla C policía: 293304#",
        "2A Transmisión de eventos: 2A00A0D0#",
        "2B Test a receptora: 2B9905# (5 = 24 hs, 6 = 7 días, 7 = 14 días)",
        "2C Apertura y cierre: 2C0000# desactivado · 2CB0C0# activado",
        "2D Coacción y temporizaciones: 2D50231#",
        "2E Audibles: 2E11000# sin golpe de sirena · 2E11100# con golpe",
        "2F Control de la unidad: 2F0111#",
        "30-37 Opciones zonas 1-8 (300100# habilita anulación z1)",
        "  310110# armado parcial z2 con *4 · 320000# sin anulación z3",
        "  33 zona 4: activa chime (el manual muestra 301100#)",
        "A0 Retardo de test (solo escritura)"
    ]},
    { f: "otros", t: "A0 · Retardo de test", l: [
        "0 ¼ hora · 1 ½ hora · 2 1 h · 3 2 h · 4 3 h · 5 4 h",
        "6 6 h · 7 8 h · 8 10 h · 9 12 h · A 14 h · B 16 h",
        "C 18 h · D 20 h · E 22 h · F 24 h"
    ]},
    { f: "zonas", t: "Tipos de zona (control de zona)", l: [
        "000000# Anulada",
        "032322# Demorada, N/C",
        "032422# Demorada doble tiempo, N/C",
        "032222# Instantánea, N/C",
        "032221# Instantánea, N/A",
        "032123# Interior con R 2,2 k, N/C",
        "001942# Pánico 24 hs silencioso, N/C",
        "001922# Tamper 24 hs audible, N/C",
        "001912# 24 hs incendio pulsante, N/C",
        "Ej.: 1F032322# zona 1 demorada N/C"
    ]},
    { f: "usuario", t: "Usuarios y claves", l: [
        "Armar/desarmar: código + #",
        "Armado interior/parcial: código + * + 4 + #",
        "## Cambio por el cliente",
        "Código (que empieza con 1) + *0# → 'programando'",
        "Nuevo código que empiece con 1, confirmar → 'código aceptado'",
        "## Por el instalador: dirección 01 (ej: 0191234E#)",
        "1 arma · 2 solo desarma · 3 arma y desarma",
        "4 arma y reporta cierre · 5 desarma y reporta apertura",
        "6 arma y desarma con A/C · 7 arma y anula · 8 desarma y anula",
        "9 arma, desarma y anula",
        "*0 = A arma, anula y transmite cierre",
        "*1 = B desarma, anula y transmite",
        "*2 = C arma, desarma, anula y transmite A/C"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "Sumar o restar 1 al último dígito del código de usuario",
        "Se usa normalmente pero envía coacción"
    ]},
    { f: "hora", t: "Poner en hora", l: [
        "CyK no usa control horario"
    ]},
    { f: "test", t: "Test diario", l: [
        "2B9905# (5 = 24 hs, 6 = 7 días, 7 = 14 días)"
    ]},
    { f: "anular", t: "Anulación de zonas", l: [
        "Código + bypass (botón casita) + n° de zona + #",
        "Ejemplo: 1234 casita 7 #"
    ]},
    { f: "fallas", t: "Fallas", l: [
        "Se muestran escritas en el teclado"
    ]},
    { f: "apertura", t: "Apertura y cierre", l: [
        "2C0000# desactivado · 2CB0C0# activado",
        "Cada usuario debe empezar con 0C en vez de 09 (ej: 01C1234E#)"
    ]},
    { f: "letras", t: "Letras", l: [
        "A = *0 · B = *1 · C = *2 · D = *3 · E = *4 · F = *5"
    ]},
    { f: "otros", t: "Tests y funciones directas", l: [
        "Test de paseo: código + *60#, terminar con # (resetea)",
        "Test de sirena: código + *63#",
        "Test de comunicación: código + *61#",
        "Test de batería: código + *64#",
        "Reseteo del sistema: código + *68#",
        "Matar sistema: instalador + *69#",
        "*54# tonos de error · *51# sonido de teclas · *8# iluminación",
        "*53# chime · *52# sonido entrada/salida · *1# eliminar watchdog"
    ]},
    { f: "teclado", t: "Teclado Alfa II", l: [
        "Código de instalador + *01#",
        "Avanzar hasta 'teclado número' y colocar el número",
        "Salir con *#"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── ALONSO
{
    id: "alonso", nombre: "Alonso", marca: "Alonso Hnos.",
    fuente: "Manual interactivo",
    resumen: "Tecla herramienta + * + 5555. Zonas 01-08 cableadas, 09-32 inalámbricas.",
    secciones: [
    { f: "programacion", t: "Entrar a programación", l: [
        "Tecla herramienta + * + código de instalador (5555)"
    ]},
    { f: "plantilla", t: "Segmentos", l: [
        "001 Código maestro: 1234",
        "003 Código de instalador: 4 últimos del contrato",
        "004 Coacción partición 1: 2580 · 005 partición 2: 2581",
        "151 Demora de entrada 1: 030",
        "155 Demora de salida 1: 040",
        "159 Tiempo de sirena: 002",
        "165 Fallo/restauración de red: 015",
        "246 Fallo de batería: 01 · 253 Fallo de red: 01",
        "254 Contador de alarmas en zona: 16 · 259 en tamper: 16",
        "270 Opciones de panel: 1 0 0 1 1 1 0 0",
        "300 Opciones com. tel.: 1 1 1 1 0 0 0 0",
        "301 Opciones com. tel. 2: 0 0 0 0 0 0 0 0",
        "310 Código de reporte part. 1 (ej: cf09) · 311 part. 2 (ej: cf10)",
        "314 Código de sistema: 00 + código del 310 (ej: 00cf09)",
        "321 Teléfono 1: 08104440235$ · 323 Teléfono 2: 48975733$",
        "340 Hora de 1ª transmisión: 2300",
        "345 Reportes 1: 1 1 1 1 0 1 0 1 (pos. 6 = apertura y cierre)",
        "346 Reportes 2: 1 1 1 1 1 0 0 1",
        "347 Reportes 3: 1 0 0 0 0 1 1 0",
        "360 Informes de test: 2000 · 361 Periodo: 001",
        "370 Escenario de llamada: 0 1 5 0 0 0 0 0"
    ]},
    { f: "otros", t: "270 / 300 · Opciones", l: [
        "## 270 Opciones de panel",
        "1 Chequeo de línea · 2 Sirena por corte de línea · 3 Uso futuro",
        "4 Sirena de incendio · 5 Ocultar mensaje de emergencia policial",
        "6 Sirena por tamper DT inalámbricos · 7 Ahorro de energía",
        "8 Bloqueo de código de instalador",
        "## 300 Comunicación telefónica",
        "1 Discador · 2 Detectar tono · 3 Intentos 0 = 4, 1 = 8",
        "4 Alternar teléfonos 1 y 2 · 5 / 6 Formato tel. 1 / 2",
        "7 Contestador 0 = no, 1 = 4, 2 = 8 · 8 Abonado para SIA",
        "## 301",
        "1 Contestador de doble llamada (1 = sí)"
    ]},
    { f: "zonas", t: "Zonas (segmentos 070 a 101)", l: [
        "070 = zona 01 … 101 = zona 32 (dato = tipo de zona)",
        "01-08 cableadas · 09-32 inalámbricas",
        "Ejemplo: 070 = 01, 071 a 075 = 05, 076 = 08",
        "## Atributos (110 = zona 1 … 141 = zona 32)",
        "1 Autoanulación por reiteración",
        "2 Permite anulación",
        "3-6 Pertenece a partición 1, 2, 3, 4",
        "7 Sonido de la zona",
        "8 Respuesta 0 = 500 ms, 1 = 50 ms",
        "Ejemplo 110: 0 1 1 0 0 0 1 0"
    ]},
    { f: "zonas", t: "Tipos de zona", l: [
        "00 Anulada",
        "01 Demorada 1",
        "05 Instantánea",
        "07 24 hs audible",
        "08 Tamper 24 hs",
        "09 Asalto 24 hs silencioso",
        "10 Médica 24 hs",
        "13 Seguidora",
        "14 Interior y seguidora"
    ]},
    { f: "inalambricos", t: "Detectores inalámbricos", l: [
        "Segmentos 400 a 423: memoria 01-24 → zona 09-31 (400 = mem. 01 → zona 09)",
        "## Grabar",
        "1 Sacar la pila del detector",
        "2 Tecla herramienta → 7 Disp. RF → código de instalador",
        "3 Opción 1 Grabar detector, elegir memoria 01-24",
        "4 Poner la pila, esperar que lo encuentre y OK",
        "5 Repetir desde la memoria o # para salir",
        "## Borrar",
        "Herramienta → 7 → instalador → 3 Borrar sensor → memoria → 1 → OK",
        "## Probar",
        "Herramienta → 7 → instalador → 5 Test (muestra zona, memoria y señal)",
        "## Ver asignación",
        "Herramienta → 7 → instalador → 6 Asignación de zonas"
    ]},
    { f: "usuario", t: "Cambio de código de usuario", l: [
        "Segmento 001 o usuario 32",
        "Fuera de programación: herramienta → Códigos (usuarios 01 a 32)"
    ]},
    { f: "coaccion", t: "Coacción", l: [
        "Partición 1: segmento 004 o usuario 37",
        "Partición 2: segmento 005 o usuario 38",
        "Las claves de coacción solo desactivan"
    ]},
    { f: "hora", t: "Poner en hora", l: [
        "Tecla herramienta → [2] Reloj/Fecha → elegir dato con las flechas"
    ]},
    { f: "test", t: "Test diario", l: [
        "340 Hora de 1ª transmisión: 2300",
        "360 Informes de test: 2000",
        "361 Periodo de test: 001"
    ]},
    { f: "anular", t: "Anulación de zonas", l: [
        "1 Tecla Bypass · 2 Clave de usuario · 3 N° de zona",
        "Muestra Anulado/Normal. Repetir el paso 3 para más zonas",
        "Salir con #"
    ]},
    { f: "fallas", t: "Fallas", l: [
        "Se muestra leyenda en el teclado"
    ]},
    { f: "apertura", t: "Apertura y cierre", l: [
        "345 posición 6: 1 con apertura y cierre · 0 sin"
    ]},
    { f: "letras", t: "Letras y números", l: [
        "Para letras o números presionar *",
        "0-9 dígitos · * = * · # = #",
        ", (coma) = pausa de 2,5 s · $ = fin de número"
    ]},
    { f: "blanqueo", t: "Blanqueo de placa", l: [
        "Dentro de programación, segmento 600 y confirmar con 1"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── CLIMAX
{
    id: "climax", nombre: "Climax HSGW-MAX8-PSG", marca: "Climax",
    fuente: "Normativas y procedimientos (jul. 2022)", manual: "climax",
    resumen: "Panel IP + 2G/3G con sirena en teclado. Conversor cableado-inalámbrico HWC-1B.",
    secciones: [
    { f: "otros", t: "Ubicación del panel", l: [
        "Cerca del módem/router; cable de red patch cord de 2 m del kit",
        "Si el módem está en zona demorada: magnético en la puerta y sensor en el ambiente del panel como SEGUIDOR INTERIOR",
        "Sin internet: panel oculto o inaccesible por escalera, protegido por detector instantáneo",
        "Fuente 12 VDC 1 A fijada con precinto al tomacorriente, no a la vista"
    ]},
    { f: "otros", t: "Conversor HWC-1B", l: [
        "Para instalaciones cableadas y/o caja de seguridad",
        "Bornera 1 reservada para fallas del elemento (BB, ausencia AC, tamper)",
        "Lugar oculto, protegido por detector instantáneo"
    ]},
    { f: "otros", t: "Montaje de detectores", l: [
        "Pircam antimasking 892 F1: 1,8 a 2,3 m; antimasking 5 cm a 0 cm",
        "PIR IR 29 F1 / IR 31 F1: 1,8 a 2,3 m; en 90° usar soportes plásticos",
        "No apuntar a vidrios, espejos ni entradas de aire",
        "Magnéticos DC-23: habilitar el jumper para usar la bornera",
        "Precableados para persianas, ventanas, postigones; transmisor del lado interior",
        "Nunca elementos pegados. Tarugos y tornillos de 6 mm",
        "Teclado cerca del ingreso, protegido por demorado, tamper habilitado",
        "Sirena del teclado siempre habilitada (2 minutos)"
    ]},
    { f: "comunicacion", t: "Vías de comunicación", l: [
        "2G/3G con chip Movistar/Personal M2M (microSIM)",
        "Señal mínima 2 de 3; si no, reubicar el panel",
        "Sin cobertura: requiere autorización del supervisor",
        "Con Pircams y sin internet del cliente: conexión obligatoria; dejar 2G/3G y ETH",
        "Comercios: al menos dos vías (2G/3G + WiFi o ETH)",
        "Comercios/oficinas a la calle hasta 150 m²: doble vía y todos Pircams",
        "Excepción solo GPRS no aplica a: >150 m², alto riesgo, galpones, naves",
        "WiFi: dongle USB (en desarrollo), señal mínima 2 de 3"
    ]},
    { f: "otros", t: "Cableado", l: [
        "Solo conductores homologados de Prosegur; no reutilizar cables viejos",
        "Uniones soldadas y con cinta vulcanizada; sin empalmes a la intemperie",
        "Exterior: pegado con silicona transparente siguiendo el perfil",
        "Pitón cada 4 m con precinto si el tendido es exterior"
    ]},
    { f: "test", t: "Pruebas en el domicilio", l: [
        "Sabotaje y restauración de todas las zonas",
        "Disparo y restauración de todos los elementos",
        "Cobertura RF de cada elemento y estado de baterías",
        "Corte de red eléctrica",
        "Armado, desarmado y armados parciales",
        "Pánico de CR, emergencias de teclado, cancelación",
        "Códigos secundarios y clave de coacción",
        "Señal GPRS/ETH/WiFi y test de línea",
        "Antimasking (892 F1) y test de imagen (Pircams)"
    ]},
    { f: "otros", t: "Certificado de validación (opción 7 Smartiot)", l: [
        "Todos los ítems con check verde:",
        "Resultado de validación · Nivel de señal · Test de sistema",
        "Dispositivos con nombre · Cobertura RF · Cantidad de problemas",
        "Receptora: ETH principal y backup, GPRS principal y backup",
        "Eventos Master Mind: sabotajes, disparos y restauraciones",
        "Emergencias (fuego, médica, atraco), coacción, video verificación",
        "Corte y restauración de ETH"
    ]},
    { f: "usuario", t: "Explicación al cliente", l: [
        "Activar/desactivar, parcial, coacción, cambio y alta de claves",
        "Teclas de emergencia y palabra clave",
        "App Smart: sesión, activar, imágenes, historial, claves, facturas, visitas",
        "Tiempos de entrada y salida, cancelar, anular zonas",
        "Teléfono Prosegur Activa: 011-4709-8080"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── RSI
{
    id: "rsi", nombre: "RSI Videofied", marca: "RSI",
    fuente: "Guía RSI para service (v07.00, 07.07, 8.13)", manual: "rsi",
    resumen: "Niveles de acceso: 3 cliente, 4 instalador (4 últimos del contrato).",
    secciones: [
    { f: "programacion", t: "Ingresar a programación", l: [
        "Nivel 3 (cliente): clave nivel 3",
        "Nivel 4 (instalador): 4 últimos del contrato",
        "Solo en v07.07: antes clave nivel 3 de validación (5 últimos del contrato)",
        "v07.00 y 8.16 no piden el nivel 3"
    ]},
    { f: "fallas", t: "Errores", l: [
        "Error de radio de dispositivo: no enlaza; test de detectores o disparar/restaurar tamper",
        "101, 102, 243, 244: señal 2G/3G (SIM no habilitada para video o mala cobertura)",
        "Error WiFi / 'Unreachable net': revisar red y contraseña",
        "Teclado muestra -----XX-----: sin enlace, central apagada o teclado sin pilas"
    ]},
    { f: "blanqueo", t: "Reset de fábrica", l: [
        "Mantener botón INIT 10 s: destella el LED rojo y al apagarse queda reseteado",
        "Blanquear también los periféricos: sin pila, puentear + y − unos minutos"
    ]},
    { f: "usuario", t: "Claves y tags", l: [
        "Las claves generadas son nivel 3; se pueden bajar a nivel 2 (solo arma/desarma)",
        "Tag de proximidad: mismo proceso que una clave, acercando el llavero al lector",
        "Coacción: clave + 1 en el último dígito (1234 → 1235)"
    ]},
    { f: "inalambricos", t: "Dispositivos", l: [
        "En RSI 'zona' = grupo/atributo y cada elemento es un dispositivo",
        "Zona 1 demoradas · 2 interiores · 3 instantáneas · 4 exteriores",
        "El panel ocupa siempre la primera posición libre",
        "Reemplazar: eliminar el dispositivo y agregar el nuevo",
        "Cambio de sirena (tamper 31): suprimir la anterior en Configuración > Zonas y dispositivos > Dispositivos y luego Agregar dispositivo"
    ]},
    { f: "otros", t: "Armados parciales SP1 / SP2", l: [
        "Definir qué zonas quedan activas en cada armado",
        "Ej.: SP1 desactiva interiores; SP2 desactiva interiores e instantáneas",
        "Se puede silenciar el conteo de salida en parciales",
        "No se recomienda silenciar sirena/teclado en el disparo"
    ]},
    { f: "comunicacion", t: "2G/3G, WiFi y app Smart", l: [
        "Cambio de SIM: actualizar APN, usuario y contraseña (en minúsculas)",
        "## App no activa el equipo",
        "Tarj. código de acceso > Configurar > Promobile > 654321",
        "Tarj. código de acceso > Configurar > Promobile > Uso de código SMS",
        "## App no levanta imágenes",
        "Config. estación monitoreo > Parámetros de monitoreo > servidores:",
        "RSI1.PROSEGUR.COM.AR : 888 · RSI2.PROSEGUR.COM.AR : 889",
        "Parámetros TMT > RSIBIDI.PROSEGUR.COM.AR : 890",
        "## CST no ve imágenes de Pircam",
        "Videocompatibilidad Frontel > Frontel monitoreo 1 y 2 ACTIVADO",
        "## App no enlaza",
        "Config. estación monitoreo > PCM > PCM APP ACTIVADO"
    ]},
    { f: "otros", t: "Árbol de programación (nivel 4)", l: [
        "A Configuración · B Mantenimiento · C Diario de eventos",
        "D Tarjeta/código de acceso · E Parámetros de alarma",
        "Configuración: modos de alarma, estación de monitoreo, parámetros generales, dispositivos, particiones",
        "Fábrica: sirena intrusión 90 s, tamper 90 s, entrada 15 s, salida 45 s",
        "Detalle completo en las páginas 16 a 24 del manual (buscador)"
    ]}
    ]
},
// ─────────────────────────────────────────────────────────────── DATOS
{
    id: "datos", nombre: "Datos varios", marca: "Receptoras",
    fuente: "Manual interactivo",
    resumen: "Números de receptoras.",
    secciones: [
    { f: "comunicacion", t: "Números de receptoras", l: [
        "## Receptoras viejas o 00",
        "0810-888-7763",
        "4513-1201 · 4513-1205 · 4513-1209 · 4513-1213 · 4513-1214",
        "4513-1220 · 4513-1224 · 4513-1225 · 4513-1226 · 4513-1229",
        "4513-1237 · 4513-1240 · 4513-1246 · 4513-1249",
        "## Receptoras A",
        "0810-444-0235 · 4897-5733",
        "## Receptoras B",
        "0810-444-0036 · 4513-1605 · 4513-1615"
    ]}
    ]
}
]
