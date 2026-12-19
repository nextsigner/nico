.pragma library

// Todo lo que sabe la app del ELM327 y de los códigos del auto. No tiene nada de pantalla:
// Sesion recibe una función para enviar texto y avisa lo que pasa. Se prueba con node
// (pruebas/prueba.js), sin auto ni teléfono.
// Solo LEE: nunca manda órdenes para borrar códigos ni para modificar el auto.

// ---------- Respuestas del ELM327 ----------

function hexABytes(h) {
    var r = []
    for (var i = 0; i + 1 < h.length; i += 2) r.push(parseInt(h.substr(i, 2), 16))
    return r
}
function hex(n, largo) {
    var s = n.toString(16).toUpperCase()
    while (s.length < largo) s = "0" + s
    return s
}
function aTexto(bytes) {
    var s = ""
    for (var i = 0; i < bytes.length; i++)
        if (bytes[i] >= 32 && bytes[i] < 127) s += String.fromCharCode(bytes[i])
    return s.trim()
}

// Texto del ELM327 (con encabezados, ATH1) -> [{id, datos: [bytes]}], un mensaje completo por elemento.
// protocolo: el número que da ATDPN. 6 y 8: CAN de 11 bits; 7 y 9: CAN de 29 bits; 1 a 5: anteriores al CAN.
function mensajes(texto, protocolo) {
    var can = protocolo >= 6
    var largoId = can ? (protocolo === 7 || protocolo === 9 ? 8 : 3) : 6
    var r = [], abiertos = {}
    var lineas = texto.replace(/SEARCHING\.*/g, "\n").split(/[\r\n]+/)
    for (var i = 0; i < lineas.length; i++) {
        var l = lineas[i].replace(/\s/g, "").toUpperCase()
        if (!/^[0-9A-F]+$/.test(l) || l.length < largoId + 2 || (l.length - largoId) % 2) continue
        var id = l.substr(0, largoId)
        var b = hexABytes(l.substr(largoId))
        if (!can) {                         // 3 bytes de encabezado, datos y suma de control
            b.pop()
            if (b.length) r.push({ id: id.substr(4, 2), datos: b })
            continue
        }
        var tipo = b[0] >> 4
        if (tipo === 0) {                   // entra en una sola trama
            var n = b[0] & 15
            if (n > 0 && b.length > n) r.push({ id: id, datos: b.slice(1, 1 + n) })
        } else if (tipo === 1) {            // primera de varias
            abiertos[id] = { total: ((b[0] & 15) << 8) | b[1], datos: b.slice(2), sigue: 1 }
        } else if (tipo === 2 && abiertos[id]) {
            var a = abiertos[id]
            if ((b[0] & 15) !== a.sigue) { delete abiertos[id]; continue }   // se perdió una trama
            a.sigue = (a.sigue + 1) & 15
            a.datos = a.datos.concat(b.slice(1))
            if (a.datos.length >= a.total) {
                r.push({ id: id, datos: a.datos.slice(0, a.total) })
                delete abiertos[id]
            }
        }
    }
    return r
}

// Solo los mensajes que contestan a ese pedido, sin los bytes repetidos del pedido
function respuestas(texto, protocolo, pedido) {
    var p = hexABytes(pedido), r = []
    if (p[0] === 0x19) p.length = 2          // la máscara del pedido no se repite en la respuesta
    p[0] += 0x40
    mensajes(texto, protocolo).forEach(function (m) {
        for (var i = 0; i < p.length; i++) if (m.datos[i] !== p[i]) return
        r.push({ id: m.id, datos: m.datos.slice(p.length) })
    })
    return r
}

function nombreModulo(id) {
    if (id === "7E8" || id === "18DAF110" || id === "10" || id === "11") return "Motor"
    if (id === "7E9" || id === "18DAF118" || id === "18") return "Caja automática"
    return "Módulo " + id
}

// ---------- Códigos de falla ----------

function codigo(a, b) {
    return "PCBU".charAt(a >> 6) + ((a >> 4) & 3) + hex(a & 15, 1) + hex(b, 2)
}
// Modos 03, 07 y 0A
function codigosDe(mensaje, protocolo) {
    var d = mensaje.datos, r = []
    for (var i = protocolo >= 6 ? 1 : 0; i + 1 < d.length; i += 2)     // en CAN el primero es la cantidad
        if (d[i] || d[i + 1]) r.push(codigo(d[i], d[i + 1]))
    return r
}
// Servicio 19 02 (UDS): máscara y después 3 bytes de código y 1 de estado
function codigosUds(d) {
    var r = []
    for (var i = 1; i + 3 < d.length; i += 4) {
        var e = d[i + 3]
        if (!(e & 0x0D) || !(d[i] || d[i + 1] || d[i + 2])) continue
        r.push({ codigo: codigo(d[i], d[i + 1]), detalle: hex(d[i + 2], 2),
                 estado: e & 1 ? "presente ahora" : e & 8 ? "guardado" : "pendiente" })
    }
    return r
}

var FALLAS = {
    P0010: "Válvula de distribución variable, admisión: circuito", P0011: "Árbol de levas de admisión: muy adelantado",
    P0012: "Árbol de levas de admisión: muy atrasado", P0016: "Cigüeñal y árbol de levas no coinciden (cadena o correa)",
    P0030: "Calefactor de sonda lambda 1: circuito", P0036: "Calefactor de sonda lambda 2: circuito",
    P0087: "Presión de combustible en la rampa: muy baja", P0088: "Presión de combustible en la rampa: muy alta",
    P0089: "Regulador de presión de combustible: rendimiento", P0100: "Caudalímetro (MAF): circuito",
    P0101: "Caudalímetro (MAF): valor fuera de rango", P0102: "Caudalímetro (MAF): señal baja", P0103: "Caudalímetro (MAF): señal alta",
    P0106: "Sensor de presión de admisión (MAP): valor fuera de rango", P0107: "Sensor de presión de admisión (MAP): señal baja",
    P0108: "Sensor de presión de admisión (MAP): señal alta", P0111: "Temperatura de aire de admisión: valor fuera de rango",
    P0112: "Temperatura de aire de admisión: señal baja", P0113: "Temperatura de aire de admisión: señal alta",
    P0116: "Temperatura del refrigerante: valor fuera de rango", P0117: "Temperatura del refrigerante: señal baja",
    P0118: "Temperatura del refrigerante: señal alta", P0121: "Sensor de la mariposa: valor fuera de rango",
    P0122: "Sensor de la mariposa: señal baja", P0123: "Sensor de la mariposa: señal alta",
    P0125: "El refrigerante no llega a la temperatura para regular la mezcla", P0128: "Termostato: el refrigerante no llega a temperatura",
    P0130: "Sonda lambda 1: circuito", P0131: "Sonda lambda 1: señal baja", P0132: "Sonda lambda 1: señal alta",
    P0133: "Sonda lambda 1: respuesta lenta", P0134: "Sonda lambda 1: sin actividad", P0135: "Sonda lambda 1: calefactor",
    P0136: "Sonda lambda 2: circuito", P0137: "Sonda lambda 2: señal baja", P0138: "Sonda lambda 2: señal alta",
    P0140: "Sonda lambda 2: sin actividad", P0141: "Sonda lambda 2: calefactor",
    P0171: "Mezcla pobre (banco 1)", P0172: "Mezcla rica (banco 1)", P0174: "Mezcla pobre (banco 2)", P0175: "Mezcla rica (banco 2)",
    P0190: "Sensor de presión de combustible: circuito", P0191: "Sensor de presión de combustible: valor fuera de rango",
    P0201: "Inyector 1: circuito", P0202: "Inyector 2: circuito", P0203: "Inyector 3: circuito", P0204: "Inyector 4: circuito",
    P0217: "Motor recalentado", P0218: "Caja recalentada", P0221: "Sensor 2 de la mariposa o acelerador: valor fuera de rango",
    P0234: "Turbo: sobrepresión", P0236: "Sensor de presión del turbo: valor fuera de rango", P0237: "Sensor de presión del turbo: señal baja",
    P0238: "Sensor de presión del turbo: señal alta", P0243: "Válvula de descarga del turbo: circuito",
    P0299: "Turbo: presión menor a la pedida",
    P0300: "Fallas de encendido en varios cilindros", P0301: "Falla de encendido en el cilindro 1", P0302: "Falla de encendido en el cilindro 2",
    P0303: "Falla de encendido en el cilindro 3", P0304: "Falla de encendido en el cilindro 4", P0305: "Falla de encendido en el cilindro 5",
    P0306: "Falla de encendido en el cilindro 6", P0321: "Sensor de vueltas: valor fuera de rango", P0322: "Sensor de vueltas: sin señal",
    P0324: "Control de detonación: error", P0325: "Sensor de detonación 1: circuito", P0327: "Sensor de detonación 1: señal baja",
    P0328: "Sensor de detonación 1: señal alta", P0335: "Sensor del cigüeñal: circuito", P0336: "Sensor del cigüeñal: valor fuera de rango",
    P0340: "Sensor del árbol de levas: circuito", P0341: "Sensor del árbol de levas: valor fuera de rango",
    P0351: "Bobina 1: circuito", P0352: "Bobina 2: circuito", P0353: "Bobina 3: circuito", P0354: "Bobina 4: circuito",
    P0401: "Recirculación de gases (EGR): caudal insuficiente", P0402: "Recirculación de gases (EGR): caudal excesivo",
    P0411: "Aire secundario: caudal incorrecto", P0420: "Catalizador: eficiencia baja (banco 1)", P0430: "Catalizador: eficiencia baja (banco 2)",
    P0441: "Vapores de combustible: flujo de purga incorrecto", P0442: "Vapores de combustible: pérdida chica",
    P0443: "Válvula de purga del canister: circuito", P0455: "Vapores de combustible: pérdida grande", P0456: "Vapores de combustible: pérdida muy chica",
    P0480: "Ventilador del radiador 1: circuito", P0481: "Ventilador del radiador 2: circuito",
    P0500: "Sensor de velocidad del vehículo", P0501: "Sensor de velocidad: valor fuera de rango",
    P0505: "Control de ralentí", P0506: "Ralentí más bajo de lo esperado", P0507: "Ralentí más alto de lo esperado",
    P0521: "Presión de aceite: valor fuera de rango", P0522: "Presión de aceite: señal baja", P0523: "Presión de aceite: señal alta",
    P0560: "Tensión del sistema", P0562: "Tensión del sistema: baja", P0563: "Tensión del sistema: alta",
    P0571: "Interruptor de freno: circuito", P0600: "Comunicación en serie", P0601: "Computadora del motor: error de memoria",
    P0606: "Computadora del motor: procesador", P0638: "Mariposa: no llega a la posición pedida",
    P0700: "La caja automática tiene una falla guardada", P0705: "Sensor de posición de la palanca", P0715: "Sensor de vueltas de entrada de la caja",
    P0720: "Sensor de vueltas de salida de la caja", P0730: "Caja: relación de marcha incorrecta",
    P2015: "Posición de mariposas del múltiple de admisión: valor fuera de rango", P2096: "Mezcla después del catalizador: muy pobre",
    P2097: "Mezcla después del catalizador: muy rica", P2177: "Mezcla pobre fuera de ralentí", P2178: "Mezcla rica fuera de ralentí",
    P2187: "Mezcla pobre en ralentí", P2188: "Mezcla rica en ralentí", P2195: "Sonda lambda 1: señal trabada en pobre",
    P2196: "Sonda lambda 1: señal trabada en rica",
    U0001: "Red CAN de alta velocidad", U0100: "Sin comunicación con la computadora del motor", U0101: "Sin comunicación con la caja",
    U0121: "Sin comunicación con el ABS", U0140: "Sin comunicación con la computadora de carrocería",
    U0151: "Sin comunicación con el airbag", U0155: "Sin comunicación con el tablero"
}
function describir(c) {
    if (FALLAS[c]) return FALLAS[c]
    var zona = { P: "motor o caja", C: "chasis (frenos, dirección)", B: "carrocería", U: "comunicación entre módulos" }[c.charAt(0)]
    var propio = c.charAt(1) === "1" || (c.charAt(0) !== "P" && c.charAt(1) === "2") || /^P3[0-3]/.test(c)
    return (propio ? "Código propio del fabricante: " : "Sin descripción en la app: ") + zona
}

// ---------- Datos en vivo ----------

function dato(nombre, unidad, bytes, f, decimales) {
    return { nombre: nombre, unidad: unidad, bytes: bytes, f: f, dec: decimales || 0 }
}
function porc(a) { return a * 100 / 255 }
function ajuste(a) { return a * 100 / 128 - 100 }
function dos(a, b) { return a * 256 + b }
function lambda(a, b) { return dos(a, b) * 2 / 65536 }

var DATOS = {
    "05": dato("Temperatura del refrigerante", "°C", 1, function (a) { return a - 40 }),
    "0C": dato("Vueltas del motor", "rpm", 2, function (a, b) { return dos(a, b) / 4 }),
    "0D": dato("Velocidad", "km/h", 1, function (a) { return a }),
    "5C": dato("Temperatura del aceite", "°C", 1, function (a) { return a - 40 }),
    "42": dato("Tensión de la computadora", "V", 2, function (a, b) { return dos(a, b) / 1000 }, 1),
    "0B": dato("Presión en la admisión", "kPa", 1, function (a) { return a }),
    "0F": dato("Temperatura del aire de admisión", "°C", 1, function (a) { return a - 40 }),
    "46": dato("Temperatura exterior", "°C", 1, function (a) { return a - 40 }),
    "04": dato("Carga del motor", "%", 1, porc),
    "43": dato("Carga absoluta", "%", 2, function (a, b) { return dos(a, b) * 100 / 255 }),
    "10": dato("Caudal de aire", "g/s", 2, function (a, b) { return dos(a, b) / 100 }, 1),
    "11": dato("Mariposa", "%", 1, porc),
    "45": dato("Mariposa, posición relativa", "%", 1, porc),
    "4C": dato("Mariposa, posición pedida", "%", 1, porc),
    "49": dato("Pedal acelerador, sensor D", "%", 1, porc),
    "4A": dato("Pedal acelerador, sensor E", "%", 1, porc),
    "06": dato("Ajuste de mezcla corto", "%", 1, ajuste, 1),
    "07": dato("Ajuste de mezcla largo", "%", 1, ajuste, 1),
    "08": dato("Ajuste de mezcla corto, banco 2", "%", 1, ajuste, 1),
    "09": dato("Ajuste de mezcla largo, banco 2", "%", 1, ajuste, 1),
    "44": dato("Lambda pedida", "", 2, lambda, 2),
    "24": dato("Lambda, sonda 1", "", 2, lambda, 2),
    "34": dato("Lambda, sonda 1", "", 2, lambda, 2),
    "14": dato("Sonda lambda 1", "V", 1, function (a) { return a / 200 }, 2),
    "15": dato("Sonda lambda 2", "V", 1, function (a) { return a / 200 }, 2),
    "0E": dato("Avance de encendido", "°", 1, function (a) { return a / 2 - 64 }, 1),
    "0A": dato("Presión de combustible", "kPa", 1, function (a) { return a * 3 }),
    "23": dato("Presión en la rampa de combustible", "bar", 2, function (a, b) { return dos(a, b) / 10 }, 1),
    "59": dato("Presión absoluta en la rampa", "bar", 2, function (a, b) { return dos(a, b) / 10 }, 1),
    "33": dato("Presión atmosférica", "kPa", 1, function (a) { return a }),
    "3C": dato("Temperatura del catalizador", "°C", 2, function (a, b) { return dos(a, b) / 10 - 40 }),
    "2F": dato("Nivel de combustible", "%", 1, porc),
    "5E": dato("Consumo", "l/h", 2, function (a, b) { return dos(a, b) / 20 }, 1),
    "2C": dato("EGR pedida", "%", 1, porc),
    "2E": dato("Purga de vapores", "%", 1, porc),
    "62": dato("Par del motor", "%", 1, function (a) { return a - 125 }),
    "70": dato("Presión del turbo, sensor", "kPa", 5, function (a, b, c, d, e) { return dos(d, e) / 32 }),
    "87": dato("Presión en el múltiple, sensor", "kPa", 3, function (a, b, c) { return dos(b, c) / 32 }),
    "03": dato("Control de mezcla", "", 1, function (a) {
        return { 0: "apagado", 1: "abierto, frío", 2: "cerrado", 4: "abierto, por carga", 8: "abierto, por falla", 16: "cerrado, con falla" }[a] || hex(a, 2)
    }),
    "01": dato("Códigos guardados", "", 1, function (a) { return a & 127 }),
    "16": dato("Sonda lambda 3", "V", 1, function (a) { return a / 200 }, 2),
    "25": dato("Lambda, sonda 2", "", 2, lambda, 2),
    "35": dato("Lambda, sonda 2", "", 2, lambda, 2),
    "3D": dato("Temperatura del catalizador, banco 2", "°C", 2, function (a, b) { return dos(a, b) / 10 - 40 }),
    "3E": dato("Temperatura del catalizador, sensor 2", "°C", 2, function (a, b) { return dos(a, b) / 10 - 40 }),
    "47": dato("Mariposa, sensor B", "%", 1, porc),
    "48": dato("Mariposa, sensor C", "%", 1, porc),
    "4B": dato("Pedal acelerador, sensor F", "%", 1, porc),
    "5A": dato("Pedal acelerador, posición relativa", "%", 1, porc),
    "55": dato("Ajuste corto, segunda sonda", "%", 1, ajuste, 1),
    "56": dato("Ajuste largo, segunda sonda", "%", 1, ajuste, 1),
    "32": dato("Presión de vapores", "Pa", 2, function (a, b) { return (a > 127 ? dos(a, b) - 65536 : dos(a, b)) / 4 }),
    "52": dato("Etanol en el combustible", "%", 1, porc),
    "61": dato("Par pedido", "%", 1, function (a) { return a - 125 }),
    "63": dato("Par de referencia", "Nm", 2, dos),
    "4D": dato("Tiempo con la luz de motor prendida", "min", 2, dos),
    "4E": dato("Tiempo desde el último borrado", "min", 2, dos),
    "30": dato("Calentamientos desde el último borrado", "", 1, function (a) { return a }),
    "1F": dato("Tiempo desde el arranque", "min", 2, function (a, b) { return dos(a, b) / 60 }),
    "21": dato("Recorrido con la luz de motor prendida", "km", 2, dos),
    "31": dato("Recorrido desde el último borrado", "km", 2, dos)
}
// En el orden en que se muestran
var ORDEN = ["05", "0C", "0D", "5C", "42", "0B", "87", "70", "0F", "46", "04", "43", "10", "11", "45", "47", "48", "4C", "49", "4A", "4B", "5A", "06", "07", "08",
             "09", "44", "24", "34", "25", "35", "14", "15", "16", "55", "56", "03", "0E", "0A", "23", "59", "33", "3C", "3D", "3E", "2F", "52", "5E", "2C", "2E", "32", "61", "62", "63",
             "1F", "01", "21", "4D", "31", "4E", "30"]
// Los que no son mediciones: listas de datos disponibles, sensores instalados, controles hechos y norma
var OMITIR = ["00", "20", "40", "60", "80", "02", "13", "1C", "1D", "41", "4F", "50", "51"]
function datoDe(pid) { return DATOS[pid] || { nombre: "Dato " + pid + " (sin traducir)", unidad: "", bytes: 1, f: null, dec: 0 } }
var RAPIDOS = ["05", "0C", "0D", "0B", "43", "34"]
// Algunas computadoras contestan datos que no ponen en su lista: estos se prueban igual
var PROBAR = ["0B", "87", "70", "33", "24", "34", "44", "5C", "23", "59", "0A", "5E", "61", "62", "63"]

// Lo que no viene del auto sino de una cuenta. usa: los datos que necesita. f recibe sus valores en ese orden.
// Se toma el primero de cada id que se pueda calcular
var CALCULADOS = [
    { id: "AFR", nombre: "AFR medido (aire y combustible)", unidad: "a 1", dec: 1, usa: ["34"], f: afr },
    { id: "AFR", nombre: "AFR medido (aire y combustible)", unidad: "a 1", dec: 1, usa: ["24"], f: afr },
    { id: "AFRP", nombre: "AFR pedido", unidad: "a 1", dec: 1, usa: ["44"], f: afr },
    { id: "TURBO", nombre: "Presión del turbo", unidad: "bar", dec: 2, usa: ["0B", "33"], f: function (p, atm) { return (p - atm) / 100 } },
    { id: "TURBO", nombre: "Presión del turbo", unidad: "bar", dec: 2, usa: ["0B"], f: function (p) { return (p - 101) / 100 } },
    { id: "PADM", nombre: "Presión de admisión (estimada)", unidad: "kPa", dec: 0, sin: "0B", usa: ["43", "0F"], f: admision },
    { id: "TURBO", nombre: "Presión del turbo (estimada)", unidad: "bar", dec: 2, usa: ["43", "0F", "33"],
      f: function (c, t, atm) { return (admision(c, t) - atm) / 100 } },
    { id: "TURBO", nombre: "Presión del turbo (estimada)", unidad: "bar", dec: 2, usa: ["43", "0F"],
      f: function (c, t) { return (admision(c, t) - 101) / 100 } }
]
function afr(l) { return l * 14.7 }                    // nafta
// La carga absoluta es el aire que entra por carrera comparado con un cilindro lleno a 25 °C y 1 atmósfera. Con la
// temperatura del aire y un llenado típico del 85 % da la presión en el múltiple. Es aproximada
function admision(carga, temperatura) { return 101.3 * carga / 100 * (temperatura + 273) / 298 / 0.85 }
function calculadosDe(pids) {
    var vistos = {}
    return CALCULADOS.filter(function (c) {
        if (vistos[c.id] || (c.sin && pids.indexOf(c.sin) >= 0)
            || !c.usa.every(function (p) { return pids.indexOf(p) >= 0 })) return false
        vistos[c.id] = true
        return true
    })
}

function numero(n, decimales) { return n.toFixed(decimales).replace(/^-(0(\.0+)?)$/, "$1").replace(".", ",") }
function aHex(d) { return d.map(function (b) { return hex(b, 2) }).join(" ") }
function valor(pid, d) {
    var p = datoDe(pid)
    if (d.length < p.bytes) return null
    if (!p.f) return aHex(d)
    var v = p.f.apply(null, d)
    return typeof v === "string" ? v : numero(v, p.dec)
}

// ---------- Módulos ----------

// Cómo se llega a cada módulo en autos del grupo Volkswagen (VW, Audi, Seat, Škoda). Contestan en la dirección + 6A.
// Dirección, número de VCDS y nombre
var MODULOS_VW = [
    ["710", "19", "Gateway"], ["713", "03", "ABS"], ["714", "17", "Tablero"], ["715", "15", "Airbag"], ["712", "44", "Dirección asistida"],
    ["70E", "09", "Electrónica central"], ["70C", "16", "Volante"], ["746", "08", "Climatizador"], ["74A", "42", "Puerta del conductor"],
    ["74B", "52", "Puerta del acompañante"], ["70A", "10", "Ayuda para estacionar"], ["754", "55", "Faros"], ["773", "56", "Radio"],
    ["757", "13", "Control de distancia"], ["74F", "20", "Cámara delantera"], ["767", "75", "Telemática"]
]
// Los demás nombres, por número de VCDS
var NUMEROS_VW = {
    "01": "Motor", "02": "Caja automática", "05": "Acceso y arranque", "06": "Asiento del acompañante", "07": "Pantalla delantera",
    "11": "Motor 2", "14": "Suspensión", "18": "Calefacción adicional", "22": "Tracción integral", "25": "Inmovilizador",
    "29": "Faro izquierdo", "2B": "Traba de la dirección", "35": "Cierre centralizado", "36": "Asiento del conductor", "37": "Navegación", "39": "Faro derecho",
    "46": "Confort", "47": "Equipo de sonido", "53": "Freno de estacionamiento", "5F": "Radio y navegación", "61": "Batería",
    "62": "Puerta trasera izquierda", "65": "Presión de neumáticos", "69": "Acoplado", "72": "Puerta trasera derecha", "76": "Ayuda para estacionar 2", "77": "Teléfono"
}
MODULOS_VW.forEach(function (m) { NUMEROS_VW[m[1]] = m[2] })
function esVw(vin) { return /^(WVW|WV1|WV2|WV3|WVG|1VW|1V2|3VW|3VV|9BW|8AW|LSV|LFV|AAV|XW8|MEX|WAU|WUA|TRU|WA1|VSS|TMB)/.test(vin) }

var COMBUSTIBLES = { 1: "Nafta", 2: "Metanol", 3: "Etanol", 4: "Diésel", 5: "GLP", 6: "GNC", 7: "Propano", 8: "Eléctrico",
                     9: "Nafta y otro", 13: "Nafta y GNC", 14: "Nafta y eléctrico" }

// ---------- Sesión con el ELM327 ----------

// enviar(texto) -> bool. avisos: { estado(texto), fallo(texto), registro(texto) }, todos opcionales.
// Cada orden se manda con mandar() y sigue en una función cuando llega la respuesta (todo hasta ">").
// A propósito no usa funciones generadoras (yield): con lecturas largas Runik se cerraba.
function Sesion(enviar, avisos) {
    this.enviar = enviar
    this.avisos = avisos || {}
    this.ocupada = false
    this.espera = null
    this.protocolo = 6
    this.vin = ""
    this.version = ""
    this.hayAuto = false
    this.cortar = false
}
Sesion.prototype.avisar = function (cual, texto) { if (this.avisos[cual]) this.avisos[cual](texto) }

// Arranca una tarea: una función de Sesion que recibe como único parámetro a quién avisarle al terminar
Sesion.prototype.correr = function (tarea, listo) {
    if (this.ocupada) return false
    var self = this
    this.ocupada = true
    this.cortar = false
    tarea.call(this, function (resultado) {
        self.ocupada = false
        listo(resultado)
    })
    return true
}
// op: { quiere: expresión que tiene que cumplir la respuesta, opcional: si no contesta se sigue, ms }
Sesion.prototype.mandar = function (texto, sigue, op) {
    op = op || {}
    this.espera = { sigue: sigue, quiere: op.quiere || null, opcional: !!op.opcional, vence: Date.now() + (op.ms || 10000), interrumpida: false }
    this.avisar("registro", "> " + texto)
    if (!this.enviar(texto + "\r")) this.caer("No se pudo enviar al adaptador")
}
Sesion.prototype.contestar = function (texto) {
    var sigue = this.espera.sigue
    this.espera = null
    sigue.call(this, texto)
}
Sesion.prototype.caer = function (motivo) {
    this.ocupada = false
    this.espera = null
    this.avisar("fallo", motivo)
}
// Lo que llegó hasta un ">"
Sesion.prototype.llego = function (texto) {
    texto = texto.replace(/\0/g, "").trim()
    if (texto !== "") this.avisar("registro", texto.replace(/[\r\n]+/g, "\n"))
    if (!this.espera || texto === "") return
    if (this.espera.quiere && !this.espera.quiere.test(texto)) return   // resto de algo anterior
    this.contestar(texto)
}
// Hay que llamarla varias veces por segundo
Sesion.prototype.reloj = function () {
    if (!this.espera || Date.now() < this.espera.vence) return
    if (this.espera.opcional) this.contestar("")
    else if (!this.espera.interrumpida) {
        // Puede estar escuchando sin parar: cualquier tecla lo interrumpe y contesta STOPPED
        this.espera.interrumpida = true
        this.espera.vence = Date.now() + 4000
        this.avisar("registro", "(tarda demasiado, se interrumpe)")
        if (!this.enviar("\r")) this.caer("No se pudo enviar al adaptador")
    } else this.caer("El adaptador dejó de contestar")
}

// paso(elemento, seguir) para cada elemento, uno después del otro
Sesion.prototype.deAUno = function (lista, paso, fin) {
    var self = this, i = 0
    function seguir() {
        if (i < lista.length) paso.call(self, lista[i++], seguir)
        else fin.call(self)
    }
    seguir()
}
Sesion.prototype.mandarTodas = function (ordenes, fin) {
    this.deAUno(ordenes, function (o, seguir) { this.mandar(o, seguir) }, fin)
}
Sesion.prototype.pedir = function (pedido, sigue) {
    this.mandar(pedido, function (t) { sigue.call(this, respuestas(t, this.protocolo, pedido)) })
}

// Deja el adaptador como recién enchufado y con los ajustes de la app
Sesion.prototype.prepararAdaptador = function (sigue) {
    this.mandar("ATZ", function (v) {
        var m = v.match(/(ELM|OBD)[^\r\n]*/i)
        this.version = m ? m[0].trim() : this.version || "Desconocida"
        // Sin eco, sin renglones de más, con encabezados y espera automática
        this.mandar("ATE0", function () {
            this.mandarTodas(["ATL0", "ATS0", "ATH1", "ATAT1"], sigue)
        }, { quiere: /OK/ })
    }, { quiere: /ELM|OBD|V\s*\d/i, opcional: true, ms: 5000 })
}
// Prepara el adaptador y busca el auto. Da si el auto contestó
Sesion.prototype.iniciar = function (fin) {
    this.avisar("estado", "Preparando el adaptador...")
    this.prepararAdaptador(function () { this.buscarAuto(fin) })
}
// Volver a las lecturas comunes después de hablar con un módulo. Se reinicia el adaptador porque algunos
// clones no sacan el filtro con ATAR y después todo da NO DATA
Sesion.prototype.restaurar = function (fin) {
    this.avisar("estado", "Volviendo a la lectura común...")
    this.prepararAdaptador(function () {
        this.mandar("ATSP" + hex(this.protocolo, 1), function () {
            this.pedir("0100", function (r) { this.hayAuto = r.length > 0; fin(this.hayAuto) })
        })
    })
}
Sesion.prototype.buscarAuto = function (fin) {
    this.avisar("estado", "Buscando el auto...")
    this.mandar("ATSP0", function () {
        this.mandar("0100", function (r) {
            this.mandar("ATDPN", function (n) {                 // "A6": automático, protocolo 6
                this.protocolo = parseInt(n.replace(/[^0-9A-F]/gi, "").slice(-1), 16) || 6
                this.hayAuto = respuestas(r, this.protocolo, "0100").length > 0
                if (!this.hayAuto || this.vin !== "") { fin(this.hayAuto); return }
                this.leerVin(function () { fin(true) })
            })
        }, { ms: 40000 })
    })
}
Sesion.prototype.leerVin = function (fin) {
    this.pedir("0902", function (r) {
        var d = []
        if (r.length && this.protocolo >= 6) d = r[0].datos.slice(1)                        // cantidad y 17 letras
        else r.forEach(function (m) { if (m.id === r[0].id) d = d.concat(m.datos.slice(1)) })   // 4 letras por renglón
        this.vin = aTexto(d).slice(-17)
        fin.call(this)
    })
}

// [{modulo, luz, guardados, pendientes, permanentes}]. Las listas traen {codigo, texto}
Sesion.prototype.leerCodigos = function (fin) {
    var porId = {}, orden = []
    function de(id) {
        if (!porId[id]) {
            porId[id] = { modulo: nombreModulo(id), luz: false, guardados: [], pendientes: [], permanentes: [] }
            orden.push(id)
        }
        return porId[id]
    }
    this.avisar("estado", "Leyendo códigos...")
    this.pedir("0101", function (estado) {
        estado.forEach(function (m) { de(m.id).luz = (m.datos[0] & 0x80) !== 0 })
        this.deAUno([["03", "guardados"], ["07", "pendientes"], ["0A", "permanentes"]], function (modo, seguir) {
            this.pedir(modo[0], function (r) {
                var protocolo = this.protocolo
                r.forEach(function (m) {
                    var lista = de(m.id)[modo[1]]
                    codigosDe(m, protocolo).forEach(function (c) {
                        if (!lista.some(function (x) { return x.codigo === c })) lista.push({ codigo: c, texto: describir(c) })
                    })
                })
                seguir()
            })
        }, function () { fin(orden.map(function (id) { return porId[id] })) })
    })
}

// Los datos que ofrece el auto: ["05", "0C", ...]
Sesion.prototype.datosDisponibles = function (fin) {
    var hay = {}
    function leer(base) {
        this.pedir("01" + hex(base, 2), function (r) {
            var sigue = false
            r.forEach(function (m) {
                for (var i = 0; i < 32 && (i >> 3) < m.datos.length; i++)
                    if (m.datos[i >> 3] & (0x80 >> (i & 7))) {
                        hay[hex(base + i + 1, 2)] = true
                        if (i === 31) sigue = true
                    }
            })
            if (sigue && base < 0x60) leer.call(this, base + 0x20)
            else probar.call(this)
        })
    }
    function probar() {
        if (!Object.keys(hay).length) { fin([]); return }
        this.deAUno(PROBAR.filter(function (p) { return !hay[p] }), function (p, seguir) {
            if (this.cortar) { seguir(); return }
            this.pedir("01" + p, function (r) {
                if (r.length && valor(p, r[0].datos) !== null) hay[p] = true
                seguir()
            })
        }, function () {
            fin(ORDEN.filter(function (p) { return hay[p] })
                .concat(Object.keys(hay).filter(function (p) { return !DATOS[p] && OMITIR.indexOf(p) < 0 }).sort()))
        })
    }
    leer.call(this, 0)
}
// Lee los datos una y otra vez hasta que cortar sea verdadero. llego(pid, texto)
Sesion.prototype.enVivo = function (pids, llego, fin) {
    // Los importantes en cada vuelta y 3 de los demás
    var rapidos = pids.filter(function (p) { return RAPIDOS.indexOf(p) >= 0 })
    var lentos = pids.filter(function (p) { return RAPIDOS.indexOf(p) < 0 })
    var porVuelta = rapidos.length + Math.min(3, lentos.length)
    var i = 0, l = 0, sinNada = 0
    var cuentas = calculadosDe(pids), numeros = {}
    function calcular(pid) {
        cuentas.forEach(function (c) {
            if (c.usa.indexOf(pid) < 0 || !c.usa.every(function (p) { return numeros[p] !== undefined })) return
            llego(c.id, numero(c.f.apply(null, c.usa.map(function (p) { return numeros[p] })), c.dec))
        })
    }
    function otro() {
        if (this.cortar || !pids.length) { fin(true); return }
        if (sinNada >= 12) { fin(false); return }               // se apagó el contacto
        var pid = i < rapidos.length ? rapidos[i] : lentos[l++ % lentos.length]
        i = (i + 1) % porVuelta
        this.pedir("01" + pid, function (r) {
            var v = r.length ? valor(pid, r[0].datos) : null
            sinNada = v === null ? sinNada + 1 : 0
            llego(pid, v === null ? "sin dato" : v)
            if (v !== null && DATOS[pid]) {
                numeros[pid] = DATOS[pid].f.apply(null, r[0].datos)
                calcular(pid)
            }
            otro.call(this)
        })
    }
    otro.call(this)
}

// [{nombre, valor}]
Sesion.prototype.leerInformacion = function (fin) {
    var r = []
    function poner(nombre, v) { if (v) r.push({ nombre: nombre, valor: v }) }
    function adaptador() {
        this.mandar("ATRV", function (v) {
            poner("Batería", v.replace(/[^0-9.]/g, "").replace(".", ",") + " V")
            this.mandar("ATDP", function (p) {
                if (this.hayAuto) poner("Protocolo", p.replace(/^AUTO,\s*/i, ""))
                poner("Adaptador", this.version)
                fin(r)
            })
        })
    }
    this.avisar("estado", "Leyendo información...")
    if (!this.hayAuto) { adaptador.call(this); return }
    poner("Número de chasis (VIN)", this.vin || "El auto no lo informa")
    var pedidos = [
        ["0151", function (x) { poner("Combustible", COMBUSTIBLES[x[0].datos[0]]) }],
        ["0131", function (x) { poner("Desde el último borrado de códigos", valor("31", x[0].datos) + " km") }],
        ["0121", function (x) { poner("Con la luz de motor prendida", valor("21", x[0].datos) + " km") }]
    ]
    if (this.protocolo >= 6) pedidos.unshift(
        ["090A", function (x) { x.forEach(function (m) { poner("Nombre de la computadora", aTexto(m.datos.slice(1))) }) }],
        ["0904", function (x) {
            x.forEach(function (m) {
                for (var i = 1; i + 15 < m.datos.length; i += 16)
                    poner("Programa de " + nombreModulo(m.id).toLowerCase(), aTexto(m.datos.slice(i, i + 16)))
            })
        }])
    this.deAUno(pedidos, function (p, seguir) {
        this.pedir(p[0], function (x) { if (x.length) p[1](x); seguir() })
    }, adaptador)
}

// Pide un dato a un módulo. Da null si no contestó y [] si contestó que no lo tiene
Sesion.prototype.pedirModulo = function (pedido, responde, sigue, repetido) {
    this.mandar(pedido, function (t) {
        var ok = respuestas(t, this.protocolo, pedido).filter(function (m) { return m.id === responde })
        if (ok.length) { sigue.call(this, ok[0].datos); return }
        var contesto = false, esperando = false
        mensajes(t, this.protocolo).forEach(function (m) {
            if (m.id !== responde || m.datos[0] !== 0x7F) return
            contesto = true
            if (m.datos[2] === 0x78) esperando = true          // "ya te contesto"
        })
        if (!esperando || repetido) { sigue.call(this, contesto ? [] : null); return }
        this.mandar("ATSTFF", function () { this.pedirModulo(pedido, responde, sigue, true) })   // darle más tiempo
    })
}
// Recorre los módulos. encontrado({nombre, direccion, datos: [texto], codigos, leyoCodigos}) por cada uno que
// contesta. Al terminar da cuántos son, o -1 si el auto no es CAN de 11 bits
Sesion.prototype.buscarModulos = function (encontrado, fin) {
    if (this.protocolo !== 6 && this.protocolo !== 8) { fin(-1); return }
    var lista = [], n = 0, hallados = 0
    for (var i = 0; i < 8; i++)
        lista.push({ dir: hex(0x7E0 + i, 3), responde: hex(0x7E8 + i, 3), nombre: nombreModulo(hex(0x7E8 + i, 3)), comun: true, numero: "" })
    if (this.vin === "" || esVw(this.vin))
        MODULOS_VW.forEach(function (m) {
            lista.push({ dir: m[0], responde: hex(parseInt(m[0], 16) + 0x6A, 3), nombre: m[2], comun: false, numero: m[1] })
        })

    this.deAUno(lista, function (q, seguir) {
        if (this.cortar) { seguir(); return }
        this.avisar("estado", "Buscando módulos: " + (++n) + " de " + lista.length)
        this.apuntar(q, function () {
            var m = { nombre: q.nombre, direccion: q.dir, responde: q.responde, pieza: "", datos: [], codigos: [], leyoCodigos: false }
            function listo() { hallados++; encontrado(m); seguir() }
            this.pedirModulo("22F187", q.responde, function (pieza) {                 // número de pieza
                if (pieza === null) {
                    // Los que no conocen ese servicio pueden ser computadoras comunes de OBD
                    if (!q.comun) { seguir(); return }
                    this.pedirModulo("0100", q.responde, function (d) { if (d === null) seguir(); else listo() })
                    return
                }
                m.numero = q.numero
                m.pieza = aTexto(pieza) || q.dir
                if (aTexto(pieza)) m.datos.push("Pieza " + aTexto(pieza))
                this.pedirModulo("22F197", q.responde, function (nombre) {            // nombre que se da el módulo
                    if (nombre && aTexto(nombre)) m.datos.push(aTexto(nombre))
                    this.pedirModulo("22F189", q.responde, function (programa) {      // versión del programa
                        if (programa && aTexto(programa)) m.datos.push("Programa " + aTexto(programa))
                        this.pedirModulo("19020D", q.responde, function (t) {         // códigos presentes, pendientes o guardados
                            if (t && t.length) {
                                m.leyoCodigos = true
                                m.codigos = codigosUds(t).map(function (c) {
                                    return { codigo: c.codigo, texto: describir(c.codigo) + " (" + c.estado + ", detalle " + c.detalle + ")" }
                                })
                            }
                            listo()
                        })
                    })
                })
            })
        })
    }, function () {
        this.restaurar(function () { fin(hallados) })
    })
}
// Los que no contestaron pueden hablar TP 2.0: el gateway sabe cuáles están instalados.
// vistos: {número de VCDS: true}. Da cuántos hay, o -1 si el gateway no contestó
Sesion.prototype.buscarAnteriores = function (vistos, encontrado, fin) {
    var hallados = -1
    this.avisar("estado", "Preguntando al gateway...")
    this.leerInstalados(function (instalados) {
        if (instalados) hallados = 0
        ;(instalados || []).forEach(function (x) {
            if (vistos[x.numero]) return
            hallados++
            encontrado({ nombre: NUMEROS_VW[x.numero] || "Módulo " + x.numero, direccion: "TP 2.0, " + x.numero, tp: x.tp,
                         numero: x.numero, pieza: "", datos: [], codigos: [], leyoCodigos: false })
        })
        this.restaurar(function () { fin(hallados) })
    })
}
// Que lo que se mande vaya a un módulo y solo se escuche a ese. Espera hasta 0,4 segundos.
// Los ATFC: a quién pedirle que siga cuando la respuesta es larga
Sesion.prototype.apuntar = function (q, sigue) {
    this.mandarTodas(["ATST64", "ATSH" + q.dir, "ATCRA" + q.responde, "ATFCSH" + q.dir, "ATFCSD300000", "ATFCSM1"], sigue)
}

// ---------- Datos de un módulo moderno (UDS, servicio 22) ----------

// VW no publica qué número tiene cada dato, así que se prueban todos. Primero los grupos donde suele haber mediciones
var GRUPOS = [0x22, 0x26, 0x02, 0x01, 0x10, 0x11, 0x20, 0x21, 0x23, 0x24, 0x25, 0x27, 0x28, 0x29, 0x2A, 0x2B, 0xF4]
for (var g = 0; g < 256; g++) if (GRUPOS.indexOf(g) < 0) GRUPOS.push(g)
var TOTAL_DATOS = 65536
function numeroDato(paso) { return hex(GRUPOS[paso >> 8], 2) + hex(paso & 255, 2) }

// Prueba desde paso hasta que cortar sea verdadero. encontrado(numero, bytes), avance(paso).
// Al terminar da el paso por el que iba, o -1 si el módulo dejó de contestar
Sesion.prototype.buscarDatos = function (q, paso, encontrado, avance, fin) {
    var deA = 1, mudo = 0
    function otro() {
        if (this.cortar || paso >= TOTAL_DATOS) { fin(paso); return }
        if (mudo >= 8) { fin(-1); return }
        var lista = []
        for (var i = 0; i < deA && paso + i < TOTAL_DATOS; i++) lista.push(numeroDato(paso + i))
        this.mandar("22" + lista.join(""), function (t) {
            var m = mensajes(t, this.protocolo).filter(function (x) { return x.id === q.responde })
            mudo = m.length ? 0 : mudo + 1
            paso += lista.length
            avance(paso)
            // Todo lo que no sea un "no" claro se pregunta de a uno
            var no = !m.length || (m.length === 1 && m[0].datos[0] === 0x7F && m[0].datos[2] !== 0x78)
            if (no) { otro.call(this); return }
            this.deAUno(lista, function (n, seguir) {
                this.pedirModulo("22" + n, q.responde, function (d) {
                    if (d && d.length) encontrado(n, d)
                    seguir()
                })
            }, otro)
        })
    }
    this.apuntar(q, function () {
        // Si acepta varios números en un pedido y contesta los que tiene, se prueban de a 3
        this.mandar("22F187FEFEFEFD", function (t) {
            if (mensajes(t, this.protocolo).some(function (x) { return x.id === q.responde && x.datos[0] === 0x62 })) deA = 3
            otro.call(this)
        })
    })
}
// Prueba una lista corta, la de los datos que ya se sabe qué son
Sesion.prototype.probarDatos = function (q, numeros, encontrado, fin) {
    this.apuntar(q, function () {
        this.deAUno(numeros, function (n, seguir) {
            if (this.cortar) { seguir(); return }
            this.pedirModulo("22" + n, q.responde, function (d) {
                if (d && d.length) encontrado(n, d)
                seguir()
            })
        }, function () { fin(true) })
    })
}
// Lee una y otra vez los datos que da cuales(), que puede cambiar en cualquier momento. llego(numero, bytes)
Sesion.prototype.verDatos = function (q, cuales, llego, fin) {
    var i = 0, mudo = 0
    function otro() {
        var numeros = cuales()
        if (this.cortar || !numeros.length) { fin(true); return }
        if (mudo >= 8) { fin(false); return }
        var n = numeros[i++ % numeros.length]
        this.pedirModulo("22" + n, q.responde, function (d) {
            mudo = d === null ? mudo + 1 : 0
            if (d && d.length) llego(n, d)
            otro.call(this)
        })
    }
    this.apuntar(q, otro)
}
function mostrarBytes(d) {
    var t = aTexto(d)
    if (d.length >= 4 && t.length >= d.length - 1) return t
    if (d.length > 8) return aHex(d.slice(0, 8)) + " ..."
    return aHex(d) + (d.length <= 2 ? " = " + (d.length === 1 ? d[0] : dos(d[0], d[1])) : "")
}

// ---------- TP 2.0: bloques de medición de los módulos VW anteriores ----------
// El ELM327 no conoce este protocolo: manda y recibe tramas sueltas y todo lo demás se hace acá.
//   200: pedir un canal al módulo. Contesta en 200 + su dirección, con el número por donde hablarle.
//   1n/0n: datos que esperan confirmación (1n es la última trama), 2n/3n: no la esperan, Bn: confirmación.
//   A0/A1: tiempos, A3: ¿seguís ahí?, A8: cerrar.

var TIEMPOS = "0F8AFF4AFF"

function tramas(texto, id) {
    var r = []
    texto.split(/[\r\n]+/).forEach(function (l) {
        l = l.replace(/\s/g, "").toUpperCase()
        if (/^[0-9A-F]+$/.test(l) && l.length >= 5 && l.length % 2 && l.substr(0, 3) === id) r.push(hexABytes(l.substr(3)))
    })
    return r
}
// Tramas sueltas de largo variable a 500 kbps. Se escucha solo de 200 a 3FF
Sesion.prototype.tpPreparar = function (sigue) {
    this.mandar("ATV1", function (t) {
        // Los adaptadores sin ATV1 necesitan un protocolo armado a mano
        this.mandarTodas(/OK/.test(t) ? ["ATSP6"] : ["ATPBC001", "ATSPB"], function () {
            this.mandarTodas(["ATCAF0", "ATAT0"], sigue)
        })
    })
}
Sesion.prototype.mandarTp = function (trama, sigue) { this.mandar(trama, sigue, { ms: 2500 }) }
Sesion.prototype.tpAbrir = function (tp, sigue, intento) {
    this.tp = null
    var responde = hex(0x200 + parseInt(tp, 16), 3)
    // La segunda vez se escucha solo lo justo: es más lento, pero no molesta el resto del tráfico
    var filtro = intento ? ["ATCRA" + responde] : ["ATCF200", "ATCM600"]
    this.mandarTodas(filtro.concat(["ATST19", "ATSH200"]), function () {
        this.mandarTp(tp + "C00010000301", function (t) {
            var r = tramas(t, responde).filter(function (b) { return b.length >= 7 && b[1] === 0xD0 })[0]
            if (!r) {
                if (intento) sigue.call(this, false)
                else this.tpAbrir(tp, sigue, true)
                return
            }
            this.tp = { escucha: hex((r[3] & 15) * 256 + r[2], 3), envio: 0, llega: 0 }
            var cambio = ["ATSH" + hex((r[5] & 15) * 256 + r[4], 3)]
            if (intento) cambio.push("ATCRA" + this.tp.escucha)
            this.mandarTodas(cambio, function () {
                this.mandarTp("A0" + TIEMPOS, function (a) {
                    var listo = tramas(a, this.tp.escucha).some(function (b) { return b[0] === 0xA1 })
                    if (!listo && !intento) { this.tpAbrir(tp, sigue, true); return }
                    if (!listo) { this.tp = null; sigue.call(this, false); return }
                    this.mandar("ATST0C", function () {
                        this.tpPedir("1089", function (d) { sigue.call(this, d !== null && d[0] === 0x50) })   // sesión de diagnóstico
                    })
                })
            })
        })
    })
}
// Pedido de hasta 5 bytes. Da la respuesta completa, o null si se perdió el canal
Sesion.prototype.tpPedir = function (pedido, sigue) {
    var tp = this.tp
    if (!tp) { sigue.call(this, null); return }
    var trama = hex(0x10 | tp.envio, 2) + hex(pedido.length / 2, 4) + pedido
    var datos = [], largo = -1, completo = null, confirmado = false, vueltas = 0
    tp.envio = (tp.envio + 1) & 15

    function perdido() { this.tp = null; sigue.call(this, null) }
    function recibir(t) {
        var confirmar = false, pregunta = false, cerrado = false
        tramas(t, tp.escucha).forEach(function (b) {
            var op = b[0] >> 4
            if (op === 0xB) { confirmado = true; return }
            if (b[0] === 0xA3) { pregunta = true; return }
            if (b[0] === 0xA8 || b[0] === 0xA4) { cerrado = true; return }
            if (op > 3) return
            confirmado = true
            if (!(op & 2)) confirmar = true
            if ((b[0] & 15) !== tp.llega) return            // repetida porque la confirmación llegó tarde
            tp.llega = (tp.llega + 1) & 15
            if (largo < 0) { largo = ((b[1] & 0x7F) << 8) | b[2]; datos = b.slice(3) }
            else datos = datos.concat(b.slice(1))
            if (op & 1) {
                datos = datos.slice(0, largo)
                // 7F xx 78: "ya te contesto", la respuesta viene en otro mensaje
                if (!(datos[0] === 0x7F && datos[2] === 0x78) && completo === null) completo = datos
                largo = -1
            }
        })
        if (cerrado || ++vueltas > 40) { perdido.call(this); return }
        if (confirmar) this.mandarTp(hex(0xB0 | tp.llega, 2), recibir)
        else if (pregunta) this.mandarTp("A1" + TIEMPOS, recibir)
        else if (completo !== null) sigue.call(this, completo)
        else if (!confirmado) { if (vueltas > 3) perdido.call(this); else this.mandarTp(trama, recibir) }
        else this.mandarTp("A3", recibir)                     // todavía no contestó: escuchar un poco más
    }
    this.mandarTp(trama, recibir)
}
Sesion.prototype.tpCerrar = function (sigue) {
    if (!this.tp) { sigue.call(this); return }
    this.tp = null
    this.mandarTp("A8", sigue)
}

// [{numero: de VCDS, tp: dirección}], o null si el gateway no contestó
Sesion.prototype.leerInstalados = function (sigue) {
    this.tpPreparar(function () {
        this.tpAbrir("1F", function (abierto) {
            if (!abierto) { this.tpCerrar(function () { sigue.call(this, null) }); return }
            this.tpPedir("1A9F", function (d) {
                var r = null
                if (d && d[0] === 0x5A) {
                    r = []
                    for (var i = 3; i + 3 < 2 + d[2]; i += 4)       // número, dirección, ?, estado
                        if ((d[i + 3] & 1) && d[i + 1] !== 0x13) r.push({ numero: hex(d[i], 2), tp: hex(d[i + 1], 2) })
                }
                this.tpCerrar(function () { sigue.call(this, r) })
            })
        })
    })
}

// Un valor de un bloque: tipo y dos bytes -> texto. Son las fórmulas comunes a todos los VW
function valorBloque(t, a, b) {
    var ab = a * b
    function n(v, d, u) { return numero(v, d) + (u ? " " + u : "") }
    switch (t) {
    case 0: return ""
    case 1: return n(ab / 5, 0, "rpm")
    case 2: return n(ab * 0.002, 1, "%")
    case 3: return n(ab * 0.002, 1, "°")
    case 4: return n(Math.abs(b - 127) * 0.01 * a, 1, b > 127 ? "° después del PMS" : "° antes del PMS")
    case 5: return n(a * (b - 100) * 0.1, 1, "°C")
    case 6: return n(ab * 0.001, 2, "V")
    case 7: return n(ab * 0.01, 0, "km/h")
    case 8: return n(ab * 0.1, 1)
    case 9: return n((b - 127) * 0.02 * a, 1, "°")
    case 11: return n(0.0001 * a * (b - 128) + 1, 3)
    case 12: return n(ab * 0.001, 2, "ohm")
    case 14: return n(ab * 0.005, 2, "bar")
    case 15: return n(ab * 0.01, 1, "ms")
    case 16: case 37: return ("0000000" + (t === 16 ? a & b : b).toString(2)).slice(-8)
    case 17: return String.fromCharCode(a, b).trim()
    case 18: return n(ab * 0.04, 0, "mbar")
    case 19: return n(ab * 0.01, 1, "l")
    case 20: return n(a * (b - 128) / 128, 1, "%")
    case 21: return n(ab * 0.001, 2, "V")
    case 22: return n(ab * 0.001, 2, "ms")
    case 23: return n(ab / 256, 1, "%")
    case 24: return n(ab * 0.001, 2, "A")
    case 25: return n(b * 1.421 + a / 182, 1, "g/s")
    case 26: return n(b - a, 0, "°C")
    case 33: return n(a ? 100 * b / a : 100 * b, 1, "%")
    case 34: return n((b - 128) * 0.01 * a, 1, "kW")
    case 35: return n(ab * 0.01, 1, "l/h")
    case 36: return n(a * 2560 + b * 10, 0, "km")
    case 39: return n(ab / 256, 1, "mg/carrera")
    case 49: return n(ab / 40, 1, "mg/carrera")
    case 54: return n(dos(a, b), 0)
    case 55: return n(ab / 200, 1, "s")
    case 94: return n(a * (b / 50 - 1), 1, "Nm")
    }
    return "tipo " + t + ": " + hex(a, 2) + " " + hex(b, 2)
}
// Lee una y otra vez 4 bloques desde vista.desde, que se puede cambiar en cualquier momento.
// llego(bloque, [textos]), vacío si el módulo no tiene ese bloque. Da si terminó bien
Sesion.prototype.verBloques = function (tp, vista, llego, fin) {
    var i = 0, perdidas = 0
    function cerrar(bien) { this.tpCerrar(function () { fin(bien) }) }
    function abrir() {
        this.tpAbrir(tp, function (abierto) {
            if (abierto) { otro.call(this); return }
            if (++perdidas >= 3 || this.cortar) cerrar.call(this, this.cortar)
            else abrir.call(this)
        })
    }
    function otro() {
        if (this.cortar) { cerrar.call(this, true); return }
        var n = vista.desde + i
        i = (i + 1) % 4
        if (n > 255) { i = 0; n = vista.desde }
        this.tpPedir("21" + hex(n, 2), function (d) {
            if (d === null) {
                if (++perdidas >= 3) cerrar.call(this, false)
                else abrir.call(this)
                return
            }
            perdidas = 0
            var r = []
            if (d[0] === 0x61 && d[1] === n)
                for (var k = 2; k + 2 < d.length; k += 3) {
                    var v = valorBloque(d[k], d[k + 1], d[k + 2])
                    if (v !== "") r.push(v)
                }
            llego(n, r)
            otro.call(this)
        })
    }
    this.avisar("estado", "Abriendo el módulo...")
    this.tpPreparar(abrir)
}
