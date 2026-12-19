.pragma library

// Qué es cada dato de los módulos modernos (UDS) del grupo VW: nombre, unidad y cuenta.
// Traducido y adaptado de OBDb (https://github.com/OBDb, Volkswagen-Jetta, -Golf, -Passat y -Tiguan),
// licencia CC BY-SA 4.0, la misma de este archivo. La hora del tablero se descubrió en un Vento 2013.
// Son para autos hasta 2020: en los posteriores algunas cuentas cambian.

function u8(d) { return d[0] }
function s8(d) { return d[0] > 127 ? d[0] - 256 : d[0] }
function u16(d) { return d[0] * 256 + d[1] }
function s16(d) { return d[0] > 127 ? u16(d) - 65536 : u16(d) }
function dato(nombre, unidad, largo, decimales, f) {
    return { nombre: nombre, unidad: unidad, largo: largo, dec: decimales, f: f }
}
function tercio(d) { return d[0] / 3 }
function porCiento(d) { return d[0] * 0.4 }

// Por dirección del módulo, en el orden en que se muestran. Si la respuesta no mide lo que dice "largo",
// el auto usa otra versión del dato y se muestran los bytes
var MODULOS = {
    "746": [        // climatizador
        ["2613", dato("Temperatura interior", "°C", 2, 1, function (d) { return s16(d) / 10 })],
        ["2609", dato("Temperatura exterior", "°C", 1, 1, function (d) { return s8(d) / 2 })],
        ["260A", dato("Temperatura exterior calculada", "°C", 1, 1, function (d) { return s8(d) / 2 })],
        ["2607", dato("Electroventilador, pedido", "%", 1, 0, porCiento)],
        ["2606", dato("Electroventilador, real", "%", 1, 0, porCiento)],
        ["2605", dato("Presión del gas del aire", "bar", 1, 1, function (d) { return d[0] / 5 })],
        ["2612", dato("Temperatura después del evaporador", "°C", 1, 1, function (d) { return s8(d) / 3 })],
        ["260C", dato("Salida de aire delantera izquierda", "°C", 1, 1, tercio)],
        ["260D", dato("Salida de aire delantera derecha", "°C", 1, 1, tercio)],
        ["2611", dato("Salida de aire a los pies", "°C", 1, 1, tercio)],
        ["263D", dato("Salida de aire trasera", "°C", 1, 1, tercio)],
        ["2603", dato("Compresor, velocidad", "rpm", 1, 0, function (d) { return d[0] * 100 })],
        ["2604", dato("Compresor, carga", "Nm", 1, 1, function (d) { return d[0] / 10 })],
        ["482B", dato("Compresor, embrague", "", 1, 0, u8)],
        ["2622", dato("Compuerta de temperatura izquierda", "%", 3, 0, function (d) { return d[2] / 2 })],
        ["2626", dato("Compuerta de temperatura derecha", "%", 3, 0, function (d) { return d[2] / 2 })],
        ["26ED", dato("Contaminación del aire", "", 1, 1, function (d) { return s8(d) / 10 })]
    ],
    "714": [        // tablero
        ["2216", dato("Hora", "", 2, 0, function (d) { return d[0] + ":" + ("0" + d[1]).slice(-2) })],
        ["2203", dato("Kilometraje", "km", 2, 0, function (d) { return u16(d) * 10 })],
        ["202F", dato("Temperatura del aceite", "°C", 1, 0, function (d) { return d[0] - 58 })],
        ["220C", dato("Temperatura exterior", "°C", 1, 1, function (d) { return d[0] / 2 - 50 })],
        ["1014", dato("Temperatura ambiente", "°C", 1, 1, function (d) { return d[0] / 2 - 50 })],
        ["2206", dato("Combustible", "l", 1, 0, u8)],
        ["229A", dato("Combustible, medición del sensor", "l", 2, 1, function (d) { return u16(d) / 8 })],
        ["2294", dato("Autonomía", "km", 2, 0, u16)],
        ["2299", dato("Consumo promedio", "l/100 km", 2, 1, function (d) { return u16(d) / 10 })],
        ["22A0", dato("Service de aceite, cada", "km", 2, 0, function (d) { return u16(d) * 100 })],
        ["22A1", dato("Service de aceite, cada", "días", 2, 0, u16)],
        ["2244", dato("Días desde el service de aceite", "", 2, 0, u16)],
        ["224B", dato("Desgaste térmico del aceite", "", 2, 0, u16)]
    ],
    "712": [        // dirección asistida
        ["1812", dato("Ángulo del volante", "°", 2, 1, function (d) { return s16(d) / 8 })]
    ],
    "710": [        // gateway con control de batería
        ["2A07", dato("Batería, tensión", "V", 2, 2, function (d) { return u16(d) / 1000 + 4 })],
        ["2A0B", dato("Batería, temperatura", "°C", 1, 0, function (d) { return d[0] - 40 })],
        ["2A0C", dato("Batería, carga", "%", 1, 0, u8)],
        ["2A10", dato("Batería, tensión en reposo", "V", 1, 1, function (d) { return d[0] / 10 + 9 })]
    ]
}

// Es una lista y no un objeto porque JavaScript reordena solo las claves que parecen números
function buscar(dir, n) {
    var l = MODULOS[dir] || []
    for (var i = 0; i < l.length; i++) if (l[i][0] === n) return l[i][1]
    return null
}
function numeros(dir) { return (MODULOS[dir] || []).map(function (x) { return x[0] }) }
function nombre(dir, n) { var c = buscar(dir, n); return c ? c.nombre : "" }
// "" si no se sabe qué es
function texto(dir, n, d) {
    var c = buscar(dir, n)
    if (!c || d.length !== c.largo) return ""
    var v = c.f(d)
    if (typeof v !== "string") v = v.toFixed(c.dec).replace(/^-(0(\.0+)?)$/, "$1").replace(".", ",")
    return v + (c.unidad ? " " + c.unidad : "")
}
