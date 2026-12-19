// Prueba Obd.js sin auto: node pruebas/prueba.js
// Simula un ELM327 con un motor, una caja y dos módulos del grupo VW.
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert")
function cargar(archivo) {
    const c = {}
    vm.createContext(c)
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", archivo), "utf8").replace(".pragma library", ""), c)
    return c
}
const O = cargar("Obd.js"), C = cargar("Conocidos.js")
const igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b)

function tramas(id, hex) {                       // ISO-TP
    const b = hex.match(/../g), n = b.length, h = x => x.toString(16).toUpperCase().padStart(2, "0")
    if (n < 8) return [id + h(n) + b.join("") + "AA".repeat(7 - n)]
    const r = [id + (0x1000 + n).toString(16).toUpperCase() + b.slice(0, 6).join("")]
    for (let i = 6, s = 1; i < n; i += 7, s++) r.push(id + h(0x20 + (s & 15)) + b.slice(i, i + 7).join("").padEnd(14, "A"))
    return r
}
const asc = s => Buffer.from(s).toString("hex").toUpperCase()
const VIN = "3VWZZZ16ZDM000000"
const comunes = {
    "0100": [["7E8", "4100BE1FA813"], ["7E9", "410080000001"]], "0120": [["7E8", "412080020001"]],
    "0140": [["7E8", "414070000000"]],
    "0101": [["7E8", "410182076504"], ["7E9", "410100000000"]],
    "03": [["7E8", "430202990480"], ["7E9", "4300"]], "07": [["7E8", "47040171030112341234"], ["7E9", "4700"]],
    "0A": [["7E8", "4A00"]], "0105": [["7E8", "410587"]], "010C": [["7E8", "410C0D48"]], "010D": [["7E8", "410D00"]],
    "0143": [["7E8", "41430050"]], "010F": [["7E8", "410F6A"]], "0144": [["7E8", "41448000"]],
    "0133": [["7E8", "413365"]], "0134": [["7E8", "4134800080" + "00"]],
    "0142": [["7E8", "41423714"]], "0902": [["7E8", "490201" + asc(VIN)]],
    "090A": [["7E8", "490A01" + asc("ECM-EngineControl").padEnd(40, "0")]],
    "0904": [["7E8", "490401" + asc("06J906027DM 1234")]], "0151": [["7E8", "415101"]],
    "0131": [["7E8", "413103E8"]], "0121": [["7E8", "41210000"]]
}
const modulos = {
    "7E0": { "22F187": ["62F187" + asc("06J906027DM")], "22F197": ["62F197" + asc("MED17.5.2")], "22F189": ["7F2231"],
             "19020D": ["7F1978", "5902FF" + "02990009" + "04800028" + "12340050"] },
    "7E1": { "22F187": ["7F2211"] },                                  // contesta, pero no conoce el servicio
    "7E2": {}, "713": { "22F187": ["62F187" + asc("1K0907379BJ")], "19020D": ["5902FF"], "222203": ["6222030102"], "22260A": ["62260A5B"] },
    "710": { "22F187": ["62F187" + asc("7N0907530")], "19020D": ["7F1978"] }
}
// Módulos que hablan TP 2.0. Repite la última trama si la confirmación no es la que espera
function Tp(op) {
    const h = x => x.toString(16).toUpperCase().padStart(2, "0")
    const c = { abierto: null, tx: 0, rx: 0, cola: "", ultimas: [], tarde: 0 }
    const lista = "5A9F" + "15" + "01010001" + "17070001" + "03030001" + "04130001" + "55550000" + "FF"
    const contesta = p => p === "1089" ? "5089" : p === "1A9F" && c.abierto === "1F" ? lista
        : p === "2101" ? "6101" + "01C815" + "05" + "0AC3" + "14807F" + "25004B" : p === "2102" ? "ESPERA6102" + "1A28A0" : "7F2131"
    const armar = msj => {
        const b = [h(msj.length >> 9), h(msj.length / 2 & 255), ...msj.match(/../g)], r = []
        while (b.length) { const d = b.splice(0, 7); r.push(h((b.length ? 0x20 : 0x10) | c.tx) + d.join("")); c.tx = c.tx + 1 & 15 }
        return r
    }
    const id = l => l.map(x => "300" + x).join("\r") || "NO DATA"
    return (sh, t) => {
        if (sh === "200") {
            const tp = t.slice(0, 2)
            assert(t.endsWith("C00010000301"))
            if (!["01", "1F"].includes(tp)) return "NO DATA"
            Object.assign(c, { abierto: tp, tx: 0, rx: 0, ultimas: [], cola: "" })
            return (0x200 + parseInt(tp, 16)).toString(16) + "00D00003400701"
        }
        assert.strictEqual(sh, "740")
        if (t.startsWith("A0")) return id(["A10F8AFF4AFF"])
        if (t === "A8") { c.abierto = null; return id(["A8"]) }
        if (t === "A3") { const r = c.cola ? armar(c.cola) : []; c.cola = ""; if (r.length) c.ultimas = r; return id(["A10F8AFF4AFF", ...r]) }
        if (t[0] === "B") {
            if (op.repite && ++c.tarde % 3 === 0) return id(c.ultimas)       // no le llegó a tiempo: repite
            assert.strictEqual(parseInt(t[1], 16), c.tx)
            return "NO DATA"
        }
        assert.strictEqual(t[0], "1"); assert.strictEqual(parseInt(t[1], 16), c.rx); c.rx = c.rx + 1 & 15
        assert.strictEqual(parseInt(t.slice(2, 6), 16), (t.length - 6) / 2)
        let r = contesta(t.slice(6))
        const ack = "B" + c.rx.toString(16).toUpperCase()
        if (r.startsWith("ESPERA")) { const ya = armar("7F2178"); c.cola = r.slice(6); c.ultimas = ya; return id([ack, ...ya]) }
        c.ultimas = armar(r)
        return id([ack, ...c.ultimas])
    }
}
function Elm(op = {}) {
    const tp = Tp(op); let crudo = false, filtro = ""
    const e = { sh: "7DF", mandados: [], s: null }
    e.enviar = t => {
        if (t === "\r" && e.colgado) { e.colgado = false; setImmediate(() => e.s.llego("STOPPED")); return true }
        assert(t.endsWith("\r")); t = t.slice(0, -1); e.mandados.push(t)
        let r
        if (t === "ATZ") { r = "ATZ\r\r\rELM327 v1.5"; e.sh = "7DF"; crudo = false; filtro = "" }
        else if (t === "ATE0") r = "ATE0\rOK"
        else if (t === "ATRV") r = "12.6V"
        else if (t === "ATDPN") r = "A6"
        else if (t === "ATDP") r = "AUTO, ISO 15765-4 (CAN 11/500)"
        else if (t.startsWith("ATSH")) { e.sh = t.slice(4); r = "OK" }
        else if (t === "ATCAF0") { crudo = true; r = "OK" }
        else if (t.startsWith("ATCRA")) { filtro = t.slice(5); r = "OK" }
        else if (t === "ATV1") r = op.sinV1 ? "?" : "OK"
        else if (t.startsWith("AT")) r = "OK"                             // ATAR no saca el filtro, como en los clones
        else if (crudo) r = tp(e.sh, t)
        else if (op.sinAuto) r = "SEARCHING...\rUNABLE TO CONNECT"
        else if (e.sh === "7DF") r = comunes[t] ? comunes[t].flatMap(x => tramas(...x)).join("\r") : "NO DATA"
        else {
            let m = (modulos[e.sh] || {})[t]
            if (!m && modulos[e.sh] && t.startsWith("22")) {                 // datos: contesta los que tiene
                const d = t.slice(2).match(/..../g).map(x => (modulos[e.sh]["22" + x] || [""])[0].slice(2)).join("")
                m = [d ? "62" + d : "7F2231"]
                if (e.sh === "7E2") m = null
            }
            const id = (parseInt(e.sh, 16) + (e.sh[1] === "E" ? 8 : 0x6A)).toString(16).toUpperCase()
            r = m ? m.flatMap(x => tramas(id, x)).join("\r") : "NO DATA"
        }
        if (filtro && !crudo && /^7/.test(r)) r = r.split("\r").filter(x => x.startsWith(filtro)).join("\r") || "NO DATA"
        if (t === "0100" && !op.sinAuto && e.sh === "7DF") r = "SEARCHING...\r" + r
        if (op.noPara && e.sh === "200" && crudo && filtro === "" && !t.startsWith("AT")) {
            e.colgado = true; setImmediate(() => { e.s.espera.vence = 0; e.s.reloj() }); return true
        }
        if (op.mudo && t === op.mudo) return true
        setImmediate(() => { if (t === "ATZ") e.s.llego("basura"); e.s.llego("\0" + r + "\r\r") })
        return true
    }
    return e
}
const hacer = (s, g) => new Promise((ok, mal) => { s.avisos.fallo = t => mal(new Error(t)); assert(s.correr(g, ok)) })
function nueva(op) { const e = Elm(op); e.s = new O.Sesion(e.enviar, {}); return e }

;(async () => {
    const e = nueva(), s = e.s
    assert.strictEqual(await hacer(s, s.iniciar), true)
    assert.strictEqual(s.vin, VIN); assert.strictEqual(s.version, "ELM327 v1.5"); assert.strictEqual(s.protocolo, 6)

    const c = await hacer(s, s.leerCodigos)
    igual(c.map(m => [m.modulo, m.luz, m.guardados.map(x => x.codigo), m.pendientes.map(x => x.codigo)]),
        [["Motor", true, ["P0299", "P0480"], ["P0171", "P0301", "P1234"]], ["Caja automática", false, [], []]])
    assert(c[0].pendientes[2].texto.startsWith("Código propio"))

    const pids = await hacer(s, s.datosDisponibles)
    assert.strictEqual(pids[0], "05"); assert(pids.includes("42"))
    const v = {}
    let leidos = 0                               // muchas, como si quedara abierto media hora
    await hacer(s, fin => s.enVivo(pids, (p, t) => { v[p] = t; if (++leidos === 20000) s.cortar = true }, fin))
    assert(pids.includes("33") && pids.includes("34") && !pids.includes("0B"))
    igual([v.AFR, v.AFRP, v.PADM, v.TURBO], ["14,7", "14,7", "43", "-0,58"])
    const con = O.calculadosDe(["0B", "33", "43", "0F"]); igual(con.map(c => c.id), ["TURBO"])
    assert.strictEqual(con[0].f(180, 100), 0.8)
    igual([v["05"], v["0C"], v["0D"], v["42"]], ["95", "850", "0", "14,1"])

    const inf = await hacer(s, s.leerInformacion), de = n => inf.find(x => x.nombre === n).valor
    assert.strictEqual(de("Programa de motor"), "06J906027DM 1234"); assert.strictEqual(de("Batería"), "12,6 V")
    assert.strictEqual(de("Combustible"), "Nafta"); assert.strictEqual(de("Desde el último borrado de códigos"), "1000 km")

    const mods = []
    assert.strictEqual(await hacer(s, fin => s.buscarModulos(m => mods.push(m), fin)), 4)
    const vistos = {}; mods.forEach(m => { if (m.numero) vistos[m.numero] = true })
    assert.strictEqual(await hacer(s, fin => s.buscarAnteriores(vistos, m => mods.push(m), fin)), 2)
    igual(mods.map(m => [m.direccion, m.nombre, m.leyoCodigos, m.codigos.map(x => x.codigo)]),
        [["7E0", "Motor", true, ["P0299", "P0480"]], ["7E1", "Caja automática", false, []],
         ["710", "Gateway", false, []], ["713", "ABS", true, []],
         ["TP 2.0, 01", "Motor", false, []], ["TP 2.0, 17", "Tablero", false, []]])
    assert.strictEqual(mods[4].tp, "01")
    igual(mods[0].datos, ["Pieza 06J906027DM", "MED17.5.2"])
    assert.strictEqual(e.sh, "7DF")
    assert.strictEqual((await hacer(s, s.leerCodigos)).length, 2)            // sigue andando después de buscar

    // Datos de un módulo moderno
    const abs = { dir: "713", responde: "77D" }, hay = {}
    let paso = await hacer(s, fin => s.buscarDatos(abs, 0, (n, d) => { hay[n] = d }, p => { if (p > 600) s.cortar = true }, fin))
    igual(hay, { "2203": [1, 2], "260A": [0x5B] }); assert(paso > 600)
    assert(e.mandados.includes("22220022012202"))
    let vueltas = 0
    assert.strictEqual(await hacer(s, fin => s.verDatos(abs, () => Object.keys(hay), () => { if (++vueltas === 50) s.cortar = true }, fin)), true)
    assert.strictEqual(await hacer(s, fin => s.buscarDatos({ dir: "7E2", responde: "7EA" }, 0, () => {}, () => {}, fin)), -1)
    igual([O.mostrarBytes([1, 2]), O.mostrarBytes([0x5B]), O.mostrarBytes([75, 79, 77, 66])], ["01 02 = 258", "5B = 91", "KOMB"])
    // Valores leídos en un Vento 2013
    const leer = (dir, o) => o.split(" ").map(x => C.texto(dir, x.slice(0, 4), x.slice(5).match(/../g).map(y => parseInt(y, 16))))
    igual(leer("746", "2613=0140 2609=4D 2605=23 2606=18 2607=00 2612=65 2600=07"),
        ["32,0 °C", "38,5 °C", "7,0 bar", "10 %", "0 %", "33,7 °C", ""])
    igual(leer("714", "2216=120B 2203=4654 220C=B1 2206=0B 2294=0041 2299=006B 22A0=0096 22A1=0174"),
        ["18:11", "180040 km", "38,5 °C", "11 l", "65 km", "10,7 l/100 km", "15000 km", "372 días"])
    assert.strictEqual(C.numeros("746")[0], "2613")
    igual([C.texto("714", "2203", [2, 191, 72]), C.nombre("714", "2216"), C.nombre("70C", "2216")], ["", "Hora", ""])
    const prob = {}
    await hacer(s, fin => s.probarDatos(abs, ["2203", "9999", "260A"], (n, d) => { prob[n] = d }, fin))
    igual(Object.keys(prob), ["2203", "260A"])
    const todos = new Set(); for (let i = 0; i < 65536; i++) todos.add(O.numeroDato(i)); assert.strictEqual(todos.size, 65536)

    // Bloques de medición por TP 2.0, también con tramas repetidas y sin ATV1. noPara: el ELM327 escucha sin parar hasta que lo interrumpen
    for (const o of [{}, { repite: true }, { sinV1: true }, { noPara: true }]) {
        const b = nueva(o), vistos = {}; let n = 0
        await hacer(b.s, b.s.iniciar)
        assert.strictEqual(await hacer(b.s, fin => b.s.verBloques("01", { desde: 1 }, (i, v) => { vistos[i] = v; if (++n === 60) b.s.cortar = true }, fin)), true)
        igual(vistos, { 1: ["840 rpm", "95,0 °C", "-1,0 %", "01001011"], 2: ["120 °C"], 3: [], 4: [] })
        assert.strictEqual(await hacer(b.s, b.s.restaurar), true)
        assert.strictEqual(await hacer(b.s, fin => b.s.verBloques("09", { desde: 1 }, () => {}, fin)), false)
    }
    // Solo lectura: nada de borrar (04, 14), escribir (2E), reiniciar (11) ni rutinas (31)
    e.mandados.forEach(t => assert(/^(AT|01|03$|07$|0A$|09|22|1902|1FC0|A[0138]|B.$|1.0002(1089|1A9F|21..)$)/.test(t), t))

    assert(!/function\s*\*|yield /.test(fs.readFileSync(path.join(__dirname, "..", "Obd.js"), "utf8").replace(/\/\/.*/g, "")))

    // Salir en medio de la búsqueda de módulos: corta y deja el adaptador como estaba
    const x = nueva()
    await hacer(x.s, x.s.iniciar)
    await hacer(x.s, fin => x.s.buscarModulos(() => { x.s.cortar = true }, fin))
    assert.strictEqual(x.sh, "7DF"); assert(!x.mandados.includes("ATSH7E1"))

    // Contacto apagado
    const n = nueva({ sinAuto: true })
    assert.strictEqual(await hacer(n.s, n.s.iniciar), false)
    await hacer(n.s, n.s.leerInformacion)

    // El adaptador se calla
    const q = nueva({ mudo: "ATH1" }), espera = hacer(q.s, q.s.iniciar)
    setTimeout(() => { for (let i = 0; i < 2; i++) { q.s.espera.vence = 0; q.s.reloj() } }, 50)
    await assert.rejects(espera, /dejó de contestar/)

    // Otros protocolos, y una trama perdida
    igual(O.mensajes("48 6B 10 43 01 33 00 00 00 00 22", 3), [{ id: "10", datos: [0x43, 1, 0x33, 0, 0, 0, 0] }])
    igual(O.codigosDe(O.respuestas("486B1043013300000000" + "22", 3, "03")[0], 3), ["P0133"])
    igual(O.mensajes("18DAF1100641001122334 4".replace(" ", ""), 7)[0].id, "18DAF110")
    igual(O.mensajes("7E81014490201313233\r7E82241424344454647", 6), [])
    igual([O.codigo(0xC1, 0), O.codigo(0x92, 0x34)], ["U0100", "B1234"])
    console.log("Todo bien")
})().catch(x => { console.error(x); process.exit(1) })
