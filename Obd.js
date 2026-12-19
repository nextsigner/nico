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
    "1F": dato("Tiempo desde el arranque", "min", 2, function (a, b) { return dos(a, b) / 60 }),
    "21": dato("Recorrido con la luz de motor prendida", "km", 2, dos),
    "31": dato("Recorrido desde el último borrado", "km", 2, dos)
}
// En el orden en que se muestran
var ORDEN = ["05", "0C", "0D", "5C", "42", "0B", "0F", "46", "04", "43", "10", "11", "45", "4C", "49", "4A", "06", "07", "08",
             "09", "44", "24", "34", "14", "15", "0E", "0A", "23", "59", "33", "3C", "2F", "5E", "2C", "2E", "62", "1F", "21", "31"]
var RAPIDOS = ["05", "0C", "0D"]

function valor(pid, d) {
    var p = DATOS[pid]
    if (d.length < p.bytes) return null
    return p.f(d[0], d[1]).toFixed(p.dec).replace(/^-(0(\.0+)?)$/, "$1").replace(".", ",")
}

// ---------- Módulos ----------

// Cómo se llega a cada módulo en autos del grupo Volkswagen (VW, Audi, Seat, Škoda). Contestan en la dirección + 6A.
var MODULOS_VW = [
    ["710", "Gateway"], ["713", "ABS"], ["714", "Tablero"], ["715", "Airbag"], ["712", "Dirección asistida"],
    ["70E", "Electrónica central"], ["70C", "Volante"], ["746", "Climatizador"], ["74A", "Puerta del conductor"],
    ["74B", "Puerta del acompañante"], ["70A", "Ayuda para estacionar"], ["754", "Faros"], ["773", "Radio y navegación"],
    ["757", "Control de distancia"], ["74F", "Cámara delantera"], ["767", "Telemática"]
]
function esVw(vin) { return /^(WVW|WV1|WV2|WV3|WVG|1VW|1V2|3VW|3VV|9BW|8AW|LSV|LFV|AAV|XW8|MEX|WAU|WUA|TRU|WA1|VSS|TMB)/.test(vin) }

var COMBUSTIBLES = { 1: "Nafta", 2: "Metanol", 3: "Etanol", 4: "Diésel", 5: "GLP", 6: "GNC", 7: "Propano", 8: "Eléctrico",
                     9: "Nafta y otro", 13: "Nafta y GNC", 14: "Nafta y eléctrico" }

// ---------- Sesión con el ELM327 ----------

// enviar(texto) -> bool. avisos: { estado(texto), fallo(texto), registro(texto) }, todos opcionales.
// Las tareas son generadores: cada yield manda una orden y sigue cuando llega la respuesta (todo hasta ">").
function Sesion(enviar, avisos) {
    this.enviar = enviar
    this.avisos = avisos || {}
    this.tarea = null
    this.protocolo = 6
    this.vin = ""
    this.version = ""
    this.hayAuto = false
    this.cortar = false
}
Sesion.prototype.avisar = function (cual, texto) { if (this.avisos[cual]) this.avisos[cual](texto) }
Sesion.prototype.ocupada = function () { return this.tarea !== null }

// Arranca una tarea. al terminar llama a listo(resultado)
Sesion.prototype.correr = function (generador, listo) {
    if (this.tarea) return false
    this.cortar = false
    this.tarea = generador
    this.listo = listo
    this.seguir(undefined)
    return true
}
Sesion.prototype.seguir = function (respuesta) {
    var paso = this.tarea.next(respuesta)
    if (paso.done) {
        var listo = this.listo
        this.tarea = null
        this.espera = null
        if (listo) listo(paso.value)
        return
    }
    var o = typeof paso.value === "string" ? { t: paso.value } : paso.value
    this.espera = { quiere: o.quiere || null, opcional: !!o.opcional, vence: Date.now() + (o.ms || 10000) }
    this.avisar("registro", "> " + o.t)
    if (!this.enviar(o.t + "\r")) this.caer("No se pudo enviar al adaptador")
}
Sesion.prototype.caer = function (motivo) {
    this.tarea = null
    this.espera = null
    this.avisar("fallo", motivo)
}
// Lo que llegó hasta un ">"
Sesion.prototype.llego = function (texto) {
    texto = texto.replace(/\0/g, "").trim()
    if (texto !== "") this.avisar("registro", texto.replace(/[\r\n]+/g, "\n"))
    if (!this.tarea || !this.espera || texto === "") return
    if (this.espera.quiere && !this.espera.quiere.test(texto)) return   // resto de algo anterior
    this.seguir(texto)
}
// Hay que llamarla varias veces por segundo
Sesion.prototype.reloj = function () {
    if (!this.tarea || !this.espera || Date.now() < this.espera.vence) return
    if (this.espera.opcional) this.seguir("")
    else this.caer("El adaptador dejó de contestar")
}

Sesion.prototype.pedir = function* (pedido) {
    return respuestas(yield pedido, this.protocolo, pedido)
}

// Prepara el adaptador y busca el auto. Devuelve si el auto contestó
Sesion.prototype.iniciar = function* () {
    this.avisar("estado", "Preparando el adaptador...")
    var v = yield { t: "ATZ", quiere: /ELM|OBD|V\s*\d/i, opcional: true, ms: 5000 }
    var m = v.match(/(ELM|OBD)[^\r\n]*/i)
    this.version = m ? m[0].trim() : "Desconocida"
    // Sin eco, sin renglones de más, con encabezados, espera automática y protocolo automático
    yield { t: "ATE0", quiere: /OK/ }
    var ajustes = ["ATL0", "ATS0", "ATH1", "ATAT1"]
    for (var i = 0; i < ajustes.length; i++) yield ajustes[i]
    return yield* this.buscarAuto()
}
Sesion.prototype.buscarAuto = function* () {
    this.avisar("estado", "Buscando el auto...")
    yield "ATSP0"
    var r = yield { t: "0100", ms: 40000 }
    var n = yield "ATDPN"                            // "A6": automático, protocolo 6
    this.protocolo = parseInt(n.replace(/[^0-9A-F]/gi, "").slice(-1), 16) || 6
    this.hayAuto = respuestas(r, this.protocolo, "0100").length > 0
    if (this.hayAuto && this.vin === "") this.vin = yield* this.leerVin()
    return this.hayAuto
}
Sesion.prototype.leerVin = function* () {
    var r = yield* this.pedir("0902")
    if (!r.length) return ""
    var d = []
    if (this.protocolo >= 6) d = r[0].datos.slice(1)                        // cantidad y 17 letras
    else r.forEach(function (m) { if (m.id === r[0].id) d = d.concat(m.datos.slice(1)) })   // 4 letras por renglón
    return aTexto(d).slice(-17)
}

// [{modulo, luz, guardados, pendientes, permanentes}]. Las listas traen {codigo, texto}
Sesion.prototype.leerCodigos = function* () {
    var self = this, porId = {}, orden = []
    function de(id) {
        if (!porId[id]) {
            porId[id] = { modulo: nombreModulo(id), luz: false, guardados: [], pendientes: [], permanentes: [] }
            orden.push(id)
        }
        return porId[id]
    }
    this.avisar("estado", "Leyendo códigos...")
    var estado = yield* this.pedir("0101")
    estado.forEach(function (m) { de(m.id).luz = (m.datos[0] & 0x80) !== 0 })
    var modos = [["03", "guardados"], ["07", "pendientes"], ["0A", "permanentes"]]
    for (var i = 0; i < modos.length; i++) {
        var r = yield* this.pedir(modos[i][0])
        r.forEach(function (m) {
            var lista = de(m.id)[modos[i][1]]
            codigosDe(m, self.protocolo).forEach(function (c) {
                if (!lista.some(function (x) { return x.codigo === c })) lista.push({ codigo: c, texto: describir(c) })
            })
        })
    }
    return orden.map(function (id) { return porId[id] })
}

// Los datos que ofrece el auto: ["05", "0C", ...]
Sesion.prototype.datosDisponibles = function* () {
    var hay = {}
    for (var base = 0; base < 0x80; base += 0x20) {
        var r = yield* this.pedir("01" + hex(base, 2)), sigue = false
        r.forEach(function (m) {
            for (var i = 0; i < 32 && (i >> 3) < m.datos.length; i++)
                if (m.datos[i >> 3] & (0x80 >> (i & 7))) {
                    hay[hex(base + i + 1, 2)] = true
                    if (i === 31) sigue = true
                }
        })
        if (!sigue) break
    }
    return ORDEN.filter(function (p) { return hay[p] })
}
// Lee los datos una y otra vez hasta que cortar sea verdadero. llego(pid, texto)
Sesion.prototype.enVivo = function* (pids, llego) {
    var rapidos = pids.filter(function (p) { return RAPIDOS.indexOf(p) >= 0 })
    var lentos = pids.filter(function (p) { return RAPIDOS.indexOf(p) < 0 })
    var l = 0, sinNada = 0
    while (!this.cortar && pids.length) {
        // Los importantes en cada vuelta y 3 de los demás
        var vuelta = rapidos.slice()
        for (var k = 0; k < 3 && k < lentos.length; k++) vuelta.push(lentos[l++ % lentos.length])
        for (var i = 0; i < vuelta.length && !this.cortar; i++) {
            var r = yield* this.pedir("01" + vuelta[i])
            var v = r.length ? valor(vuelta[i], r[0].datos) : null
            sinNada = v === null ? sinNada + 1 : 0
            llego(vuelta[i], v === null ? "sin dato" : v)
            if (sinNada >= 12) return false          // se apagó el contacto
        }
    }
    return true
}

// [{nombre, valor}]
Sesion.prototype.leerInformacion = function* () {
    this.avisar("estado", "Leyendo información...")
    var r = [], x
    function poner(nombre, v) { if (v) r.push({ nombre: nombre, valor: v }) }
    if (this.hayAuto) {
        if (this.vin === "") this.vin = yield* this.leerVin()
        poner("Número de chasis (VIN)", this.vin || "El auto no lo informa")
        if (this.protocolo >= 6) {
            x = yield* this.pedir("090A")
            x.forEach(function (m) { poner("Nombre de la computadora", aTexto(m.datos.slice(1))) })
            x = yield* this.pedir("0904")
            x.forEach(function (m) {
                for (var i = 1; i + 15 < m.datos.length; i += 16)
                    poner("Programa de " + nombreModulo(m.id).toLowerCase(), aTexto(m.datos.slice(i, i + 16)))
            })
        }
        x = yield* this.pedir("0151")
        if (x.length) poner("Combustible", COMBUSTIBLES[x[0].datos[0]])
        x = yield* this.pedir("0131")
        if (x.length) poner("Desde el último borrado de códigos", valor("31", x[0].datos) + " km")
        x = yield* this.pedir("0121")
        if (x.length) poner("Con la luz de motor prendida", valor("21", x[0].datos) + " km")
    }
    x = yield "ATRV"
    poner("Batería", x.replace(/[^0-9.]/g, "").replace(".", ",") + " V")
    if (this.hayAuto) {
        x = yield "ATDP"
        poner("Protocolo", x.replace(/^AUTO,\s*/i, ""))
    }
    poner("Adaptador", this.version)
    return r
}

// Pide un dato a un módulo. null: no contestó. []: contestó que no lo tiene
Sesion.prototype.pedirModulo = function* (pedido, responde) {
    for (var intento = 0; intento < 2; intento++) {
        var t = yield pedido, contesto = false, esperando = false
        var ok = respuestas(t, this.protocolo, pedido).filter(function (m) { return m.id === responde })
        if (ok.length) return ok[0].datos
        mensajes(t, this.protocolo).forEach(function (m) {
            if (m.id !== responde || m.datos[0] !== 0x7F) return
            contesto = true
            if (m.datos[2] === 0x78) esperando = true          // "ya te contesto"
        })
        if (!esperando) return contesto ? [] : null
        yield "ATSTFF"                                         // darle más tiempo y preguntar de nuevo
    }
    return []
}
// Recorre los módulos. encontrado({nombre, direccion, datos: [texto], codigos, leyoCodigos}) por cada uno que contesta
Sesion.prototype.buscarModulos = function* (encontrado) {
    if (this.protocolo !== 6 && this.protocolo !== 8) return -1     // solo CAN de 11 bits
    var lista = [], i, hallados = 0
    for (i = 0; i < 8; i++) lista.push([hex(0x7E0 + i, 3), 8, nombreModulo(hex(0x7E8 + i, 3))])
    if (this.vin === "" || esVw(this.vin))
        MODULOS_VW.forEach(function (m) { lista.push([m[0], 0x6A, m[1]]) })

    for (i = 0; i < lista.length && !this.cortar; i++) {
        var dir = lista[i][0], responde = hex(parseInt(dir, 16) + lista[i][1], 3)
        this.avisar("estado", "Buscando módulos: " + (i + 1) + " de " + lista.length)
        yield "ATST64"                 // hasta 0,4 segundos por módulo
        yield "ATSH" + dir
        yield "ATCRA" + responde
        yield "ATFCSH" + dir           // a quién pedirle que siga cuando la respuesta es larga
        yield "ATFCSD300000"
        yield "ATFCSM1"
        var m = { nombre: lista[i][2], direccion: dir, datos: [], codigos: [], leyoCodigos: false }
        var d = yield* this.pedirModulo("22F187", responde)        // número de pieza
        if (d === null) {
            // Los que no conocen ese servicio pueden ser computadoras comunes de OBD
            if (i >= 8) continue
            d = yield* this.pedirModulo("0100", responde)
            if (d === null) continue
        } else {
            if (aTexto(d)) m.datos.push("Pieza " + aTexto(d))
            d = yield* this.pedirModulo("22F197", responde)        // nombre que se da el módulo
            if (d && aTexto(d)) m.datos.push(aTexto(d))
            d = yield* this.pedirModulo("22F189", responde)        // versión del programa
            if (d && aTexto(d)) m.datos.push("Programa " + aTexto(d))
            // Códigos presentes, pendientes o guardados
            var t = yield* this.pedirModulo("19020D", responde)
            if (t && t.length) {
                m.leyoCodigos = true
                m.codigos = codigosUds(t).map(function (c) {
                    return { codigo: c.codigo, texto: describir(c.codigo) + " (" + c.estado + ", detalle " + c.detalle + ")" }
                })
            }
        }
        hallados++
        encontrado(m)
    }
    // Dejar todo como estaba para las lecturas comunes
    var volver = ["ATFCSM0", "ATAR", "ATSH7DF", "ATST32"]
    for (i = 0; i < volver.length; i++) yield volver[i]
    return hallados
}
