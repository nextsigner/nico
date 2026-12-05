.pragma library
.import "Truco.js" as T
// La CPU del tutorial de truco.
//
// decidir(e, i, consejo) mira el estado de Truco.js y devuelve qué haría el
// jugador i:  { accion: {accion: "jugar", carta: "7e"}, por: "explicación" }
// o null si no le toca hacer nada.
//
// La misma función sirve para los consejos al jugador (consejo = true):
// en ese caso nunca miente ni hace jugadas al azar.

// Probabilidad aproximada de ganar una baza con una carta, según su jerarquía (1..14)
var PROB = [0, 0.10, 0.15, 0.20, 0.30, 0.35, 0.40, 0.45, 0.55, 0.65, 0.75, 0.85, 0.90, 0.95, 0.99]

function azar(consejo, p) { return !consejo && Math.random() < p }

function ordenar(cartas) {          // de menor a mayor
    return cartas.slice().sort(function (a, b) { return T.jerarquia(a) - T.jerarquia(b) })
}

function lista(cartas) { return cartas.map(T.nombreCarta).join(", ") }

// Cuánto confía i en ganar la mano con lo que le queda (0..1) y por qué
function chances(e, i) {
    var o = 1 - i, k = e.bazas.length
    var g = 0, p = 0, pardas = 0
    for (var b = 0; b < k; b++) {
        if (e.bazas[b] === i) g++
        else if (e.bazas[b] === o) p++
        else pardas++
    }
    var rival = e.jugadas[o].length > k ? e.jugadas[o][k] : ""     // carta del rival en la mesa sin contestar
    var mia = e.jugadas[i].length > k ? e.jugadas[i][k] : ""       // mi carta en la mesa sin contestar
    var resto = ordenar(e.cartas[i]).reverse()                     // de mayor a menor
    var pr = resto.map(function (c) { return PROB[T.jerarquia(c)] })

    // ¿Puedo ganar seguro la baza que está en juego?
    var ganoEsta = -1           // -1 no sé, 1 la gano seguro, 0 la pierdo seguro, 0.5 parda
    if (rival !== "") {
        var rj = T.jerarquia(rival)
        if (resto.length && T.jerarquia(resto[0]) > rj) ganoEsta = 1
        else if (resto.length && T.jerarquia(resto[0]) === rj) ganoEsta = 0.5
        else ganoEsta = 0
    }
    var pMia = mia !== "" ? PROB[T.jerarquia(mia)] : -1

    var c
    if (k === 0) {
        if (ganoEsta === 1) c = 0.55 + 0.4 * (pr.length > 1 ? Math.max(pr[1], pr[0] * 0.8) : 0)
        else if (ganoEsta === 0) c = (pr[0] || 0) * (pr[1] || 0)
        else if (pMia >= 0) c = pMia * 0.6 + (pr[0] || 0) * 0.4
        else c = ((pr[0] || 0) + (pr[1] || 0)) / 2 + (pr[2] || 0) * 0.1
    } else if (g > p) {
        // ya gané una baza: me alcanza con ganar o empatar otra
        if (ganoEsta >= 0.5) c = 1
        else if (ganoEsta === 0) c = pr.length > 1 ? pr[1] : 0
        else if (pMia >= 0) c = Math.min(1, pMia + 0.2)
        else c = Math.min(1, (pr[0] || 0) + 0.15)
    } else if (p > g) {
        // perdí una: tengo que ganar todas las que quedan
        if (ganoEsta === 0 || ganoEsta === 0.5) c = 0
        else if (ganoEsta === 1) c = pr.length > 1 ? pr[1] : (k === 2 ? 1 : 0)
        else if (pMia >= 0) c = pMia * (k === 1 ? (pr[0] || 0) : 1)
        else c = (pr[0] || 0) * (k === 1 ? (pr[1] || 0) : 1)
    } else {
        // iguales (una y una, o primera parda): la próxima define
        if (ganoEsta === 1) c = 1
        else if (ganoEsta === 0) c = 0
        else if (ganoEsta === 0.5) c = k === 2 || pardas === k ? (e.manoDe === i ? 1 : 0) : 0.5
        else if (pMia >= 0) c = pMia
        else c = pr[0] || 0
        if (e.manoDe === i && c < 1) c = Math.min(1, c + 0.05)   // el mano gana los empates
    }
    return { valor: Math.max(0, Math.min(1, c)), ganadas: g, perdidas: p, rival: rival, resto: resto }
}

function textoChances(ch) {
    if (ch.valor >= 0.8) return "tus cartas son muy buenas"
    if (ch.valor >= 0.55) return "tus cartas son buenas"
    if (ch.valor >= 0.35) return "tus cartas son regulares"
    return "tus cartas son flojas"
}

// ---------- Elegir carta ----------
function elegirCarta(e, i) {
    var o = 1 - i, k = e.bazas.length
    var mano = ordenar(e.cartas[i])           // de menor a mayor
    var ch = chances(e, i)
    if (mano.length === 1)
        return { carta: mano[0], por: "es la única carta que te queda" }
    var rival = e.jugadas[o].length > k ? e.jugadas[o][k] : ""
    if (rival !== "") {
        var rj = T.jerarquia(rival)
        for (var a = 0; a < mano.length; a++)
            if (T.jerarquia(mano[a]) > rj)
                return { carta: mano[a], por: "es la carta más baja que le gana al " + T.nombreCarta(rival) + " (guardás las mejores)" }
        if (ch.ganadas > ch.perdidas)
            for (var b = 0; b < mano.length; b++)
                if (T.jerarquia(mano[b]) === rj)
                    return { carta: mano[b], por: "empata con el " + T.nombreCarta(rival) + ": como ya ganaste una baza, con la parda ganás la mano" }
        return { carta: mano[0], por: "ninguna le gana al " + T.nombreCarta(rival) + ", así que tirás la más baja y guardás las buenas" }
    }
    // Empiezo yo la baza
    if (k === 0) {
        if (mano.length === 3)
            return { carta: mano[1], por: "en la primera conviene tirar la del medio: guardás la mejor y no regalás la baza" }
        return { carta: mano[mano.length - 1], por: "es tu mejor carta" }
    }
    if (ch.perdidas > ch.ganadas)
        return { carta: mano[mano.length - 1], por: "perdiste la primera y tenés que ganar esta: va la más alta" }
    if (ch.ganadas > ch.perdidas)
        return { carta: mano[mano.length - 1], por: "ya ganaste una: con tu mejor carta tratás de cerrar la mano ya" }
    return { carta: mano[mano.length - 1], por: "esta baza define la mano: va la más alta" }
}

// ---------- Decidir ----------
function decidir(e, i, consejo) {
    if (!e || i < 0) return null
    var o = 1 - i
    var mio = T.envidoDe(e.iniciales[i])

    if (e.fase === "finMano") {
        if (T.debeMostrar(e, i))
            return { accion: { accion: "mostrar" }, por: "ganaste el envido: si no mostrás los tantos antes de repartir, los puntos son para el otro" }
        return null
    }
    if (e.fase !== "jugando") return null
    var p = e.pendiente

    // ----- Responder -----
    if (T.debeResponder(e, i)) {
        if (p.tipo === "tantos") {
            if (i === e.manoDe)
                return { accion: { accion: "tantos" }, por: "sos mano: cantás tus tantos primero (" + mio + ")" }
            if (mio > e.envido.dicho[e.manoDe])
                return { accion: { accion: "tantos" }, por: "tus " + mio + " le ganan a los " + e.envido.dicho[e.manoDe] }
            return { accion: { accion: "sonbuenas" }, por: "tus " + mio + " no le ganan a los " + e.envido.dicho[e.manoDe]
                                                           + (mio === e.envido.dicho[e.manoDe] ? " (en el empate gana el mano)" : "") }
        }
        if (p.tipo === "flor") {
            var vf = T.valorFlor(e.iniciales[i])
            if (p.nivel === "flor") {
                if (vf >= 33 || azar(consejo, 0.1)) return { accion: { accion: "contraflor", canto: "contraflor" }, por: "tu flor de " + vf + " es muy alta" }
                return { accion: { accion: "achico" }, por: "tu flor es de " + vf + ": no conviene arriesgar la contraflor" }
            }
            if (vf >= 32) return { accion: { accion: "quiero" }, por: "tu flor de " + vf + " es muy alta" }
            return { accion: { accion: "noquiero" }, por: "tu flor de " + vf + " no alcanza para arriesgar" }
        }
        if (T.puedeCantarFlor(e, i))
            return { accion: { accion: "flor" }, por: "tenés flor: es obligatorio cantarla, y está primero" }
        if (p.tipo === "envido") {
            var opc = T.cantosEnvido(e, i)
            var hayFalta = e.envido.cantos.indexOf("falta") >= 0
            var ventaja = e.manoDe === i ? " y sos mano (ganás los empates)" : ""
            if (hayFalta) {
                if (mio >= 31 || (mio >= 29 && e.manoDe === i))
                    return { accion: { accion: "quiero" }, por: "tenés " + mio + ventaja + ": la falta envido vale la pena" }
                return { accion: { accion: "noquiero" }, por: "la falta envido es mucho riesgo con " + mio }
            }
            if (mio >= 33 && opc.indexOf("falta") >= 0 && azar(consejo, 0.5))
                return { accion: { accion: "envido", canto: "falta" }, por: "tenés " + mio + ": casi imposible que te ganen" }
            if (mio >= 31 && opc.indexOf("real") >= 0)
                return { accion: { accion: "envido", canto: "real" }, por: "tenés " + mio + ": podés subir con real envido" }
            if (mio >= 27 || (mio >= 25 && e.manoDe === i && e.envido.cantos.length === 1))
                return { accion: { accion: "quiero" }, por: "tenés " + mio + " de envido" + ventaja }
            if (azar(consejo, 0.12))
                return { accion: { accion: "quiero" }, por: "a veces hay que arriesgar" }
            return { accion: { accion: "noquiero" }, por: "con " + mio + " de envido es fácil que te ganen" }
        }
        if (p.tipo === "truco") {
            var envOp = T.cantosEnvido(e, i)
            if (envOp.length && mio >= 27)
                return { accion: { accion: "envido", canto: mio >= 31 ? "real" : "envido" },
                         por: "el envido está primero: con " + mio + " cantás envido antes de contestar el truco" }
            var ch = chances(e, i)
            var umbral = [0, 0, 0.42, 0.55, 0.65][p.valor]
            var sube = T.proximoTruco(e, i)
            if (sube && (ch.valor >= 0.85 || azar(consejo, 0.06)))
                return { accion: { accion: "truco" }, por: textoChances(ch) + ": podés subir la apuesta" }
            if (ch.valor >= umbral || azar(consejo, 0.1))
                return { accion: { accion: "quiero" }, por: textoChances(ch) + ", vale la pena querer" }
            return { accion: { accion: "noquiero" }, por: textoChances(ch) + ": mejor perder " + e.truco.valor
                                                          + (e.truco.valor === 1 ? " punto" : " puntos") + " que " + p.valor }
        }
        return null
    }

    // ----- Mi turno, sin nada pendiente -----
    if (p !== null || e.turno !== i) return null
    if (T.puedeCantarFlor(e, i))
        return { accion: { accion: "flor" }, por: "tenés flor (las tres del mismo palo): hay que cantarla antes de jugar" }
    var op = T.cantosEnvido(e, i)
    if (op.length) {
        if (mio >= 31 && azar(consejo, 0.5))
            return { accion: { accion: "envido", canto: "real" }, por: "tenés " + mio + " de envido: real envido vale 3" }
        if (mio >= 27)
            return { accion: { accion: "envido", canto: "envido" }, por: "tenés " + mio + " de envido: es un buen tanto para cantar" }
        if (mio <= 21 && azar(consejo, 0.08))
            return { accion: { accion: "envido", canto: "envido" }, por: "mentir de vez en cuando" }
    }
    var t = T.proximoTruco(e, i)
    if (t) {
        var c2 = chances(e, i)
        var umb = [0, 0, 0.72, 0.85, 0.93][t]
        if (c2.valor >= umb || (t === 2 && e.bazas.length > 0 && azar(consejo, 0.12)))
            return { accion: { accion: "truco" }, por: textoChances(c2) + ": cantá " + T.NOMBRE_TRUCO[t] + " para que la mano valga más" }
    }
    if (T.puedeJugar(e, i)) {
        var ec = elegirCarta(e, i)
        return { accion: { accion: "jugar", carta: ec.carta }, por: ec.por }
    }
    return null
}

// Texto del consejo para el jugador humano
function consejo(e, i) {
    var d = decidir(e, i, true)
    if (!d) return ""
    var a = d.accion, que
    switch (a.accion) {
    case "jugar": que = "Jugá el " + T.nombreCarta(a.carta); break
    case "envido": que = "Cantá " + T.NOMBRE_CANTO[a.canto]; break
    case "truco": que = (e.pendiente && e.pendiente.tipo === "truco" ? "Contestá «Quiero " : "Cantá «") + T.NOMBRE_TRUCO[T.proximoTruco(e, i)] + "»"; break
    case "quiero": que = "Decí «Quiero»"; break
    case "noquiero": que = "Decí «No quiero»"; break
    case "tantos": que = i === e.manoDe ? "Cantá tus tantos" : "Decí que tus tantos son mejores"; break
    case "sonbuenas": que = "Decí «Son buenas»"; break
    case "mostrar": que = "Tocá «Mostrar los tantos»"; break
    case "flor": que = "Cantá «Flor»"; break
    case "contraflor": que = "Cantá " + T.NOMBRE_FLOR[a.canto]; break
    case "achico": que = "Decí «Con flor me achico»"; break
    case "mazo": que = "Andate al mazo"; break
    default: que = a.accion
    }
    return que + ", porque " + d.por + "."
}
