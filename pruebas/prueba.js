// Prueba Obd.js sin auto: node pruebas/prueba.js
// Simula un ELM327 con un motor, una caja y dos módulos del grupo VW.
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert")
const O = {}
vm.createContext(O)
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "Obd.js"), "utf8").replace(".pragma library", ""), O)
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
    "0100": [["7E8", "4100BE3FA813"], ["7E9", "410080000001"]], "0120": [["7E8", "412080020001"]],
    "0140": [["7E8", "41404000000" + "0"]],
    "0101": [["7E8", "410182076504"], ["7E9", "410100000000"]],
    "03": [["7E8", "430202990480"], ["7E9", "4300"]], "07": [["7E8", "47040171030112341234"], ["7E9", "4700"]],
    "0A": [["7E8", "4A00"]], "0105": [["7E8", "410587"]], "010C": [["7E8", "410C0D48"]], "010D": [["7E8", "410D00"]],
    "0142": [["7E8", "41423714"]], "0902": [["7E8", "490201" + asc(VIN)]],
    "090A": [["7E8", "490A01" + asc("ECM-EngineControl").padEnd(40, "0")]],
    "0904": [["7E8", "490401" + asc("06J906027DM 1234")]], "0151": [["7E8", "415101"]],
    "0131": [["7E8", "413103E8"]], "0121": [["7E8", "41210000"]]
}
const modulos = {
    "7E0": { "22F187": ["62F187" + asc("06J906027DM")], "22F197": ["62F197" + asc("MED17.5.2")], "22F189": ["7F2231"],
             "19020D": ["7F1978", "5902FF" + "02990009" + "04800028" + "12340050"] },
    "7E1": { "22F187": ["7F2211"] },                                  // contesta, pero no conoce el servicio
    "7E2": {}, "713": { "22F187": ["62F187" + asc("1K0907379BJ")], "19020D": ["5902FF"] },
    "710": { "22F187": ["62F187" + asc("7N0907530")], "19020D": ["7F1978"] }
}
function Elm(op = {}) {
    const e = { sh: "7DF", mandados: [], s: null }
    e.enviar = t => {
        assert(t.endsWith("\r")); t = t.slice(0, -1); e.mandados.push(t)
        let r
        if (t === "ATZ") r = "ATZ\r\r\rELM327 v1.5"
        else if (t === "ATE0") r = "ATE0\rOK"
        else if (t === "ATRV") r = "12.6V"
        else if (t === "ATDPN") r = "A6"
        else if (t === "ATDP") r = "AUTO, ISO 15765-4 (CAN 11/500)"
        else if (t.startsWith("ATSH")) { e.sh = t.slice(4); r = "OK" }
        else if (t.startsWith("AT")) r = "OK"
        else if (op.sinAuto) r = "SEARCHING...\rUNABLE TO CONNECT"
        else if (e.sh === "7DF") r = comunes[t] ? comunes[t].flatMap(x => tramas(...x)).join("\r") : "NO DATA"
        else {
            const m = (modulos[e.sh] || {})[t], id = (parseInt(e.sh, 16) + (e.sh[1] === "E" ? 8 : 0x6A)).toString(16).toUpperCase()
            r = m ? m.flatMap(x => tramas(id, x)).join("\r") : "NO DATA"
        }
        if (t === "0100" && !op.sinAuto && e.sh === "7DF") r = "SEARCHING...\r" + r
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
    igual([v["05"], v["0C"], v["0D"], v["42"]], ["95", "850", "0", "14,1"])

    const inf = await hacer(s, s.leerInformacion), de = n => inf.find(x => x.nombre === n).valor
    assert.strictEqual(de("Programa de motor"), "06J906027DM 1234"); assert.strictEqual(de("Batería"), "12,6 V")
    assert.strictEqual(de("Combustible"), "Nafta"); assert.strictEqual(de("Desde el último borrado de códigos"), "1000 km")

    const mods = []
    assert.strictEqual(await hacer(s, fin => s.buscarModulos(m => mods.push(m), fin)), 4)
    igual(mods.map(m => [m.direccion, m.nombre, m.leyoCodigos, m.codigos.map(x => x.codigo)]),
        [["7E0", "Motor", true, ["P0299", "P0480"]], ["7E1", "Caja automática", false, []],
         ["710", "Gateway", false, []], ["713", "ABS", true, []]])
    igual(mods[0].datos, ["Pieza 06J906027DM", "MED17.5.2"])
    assert.strictEqual(e.sh, "7DF")
    // Solo lectura: nada de borrar (04, 14), escribir (2E), reiniciar (11) ni rutinas (31)
    e.mandados.forEach(t => assert(/^(AT|01|03$|07$|0A$|09|22|1902)/.test(t), t))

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
    setTimeout(() => { q.s.espera.vence = 0; q.s.reloj() }, 50)
    await assert.rejects(espera, /dejó de contestar/)

    // Otros protocolos, y una trama perdida
    igual(O.mensajes("48 6B 10 43 01 33 00 00 00 00 22", 3), [{ id: "10", datos: [0x43, 1, 0x33, 0, 0, 0, 0] }])
    igual(O.codigosDe(O.respuestas("486B1043013300000000" + "22", 3, "03")[0], 3), ["P0133"])
    igual(O.mensajes("18DAF1100641001122334 4".replace(" ", ""), 7)[0].id, "18DAF110")
    igual(O.mensajes("7E81014490201313233\r7E82241424344454647", 6), [])
    igual([O.codigo(0xC1, 0), O.codigo(0x92, 0x34)], ["U0100", "B1234"])
    console.log("Todo bien")
})().catch(x => { console.error(x); process.exit(1) })
