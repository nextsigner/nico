.pragma library
.import "paneles.js" as P
.import "manuales.js" as M

// Buscador sobre la biblioteca de paneles y el texto completo de los manuales.

var _indice = null

var _mapa = {
    "á": "a", "à": "a", "ä": "a", "â": "a", "ã": "a",
    "é": "e", "è": "e", "ë": "e", "ê": "e",
    "í": "i", "ì": "i", "ï": "i", "î": "i",
    "ó": "o", "ò": "o", "ö": "o", "ô": "o", "õ": "o",
    "ú": "u", "ù": "u", "ü": "u", "û": "u",
    "ñ": "n", "ç": "c", "º": "o", "°": "o"
}

// Pasa a minúsculas y quita acentos manteniendo el largo del texto,
// así las posiciones coinciden con el original (para armar el fragmento).
function normalizar(s) {
    s = (s || "").toLowerCase()
    var r = ""
    for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i)
        r += _mapa[c] !== undefined ? _mapa[c] : c
    }
    return r
}

function panelPorId(id) {
    for (var i = 0; i < P.paneles.length; i++)
        if (P.paneles[i].id === id) return P.paneles[i]
    return null
}

function manualPorId(id) {
    for (var i = 0; i < M.manuales.length; i++)
        if (M.manuales[i].id === id) return M.manuales[i]
    return null
}

function nombreFuncion(id) {
    for (var i = 0; i < P.funciones.length; i++)
        if (P.funciones[i].id === id) return P.funciones[i].nombre
    return id
}

function textoSeccion(sec) {
    var out = []
    for (var i = 0; i < sec.l.length; i++)
        out.push(sec.l[i].indexOf("## ") === 0 ? sec.l[i].substring(3) : sec.l[i])
    return out.join("\n")
}

function _construir() {
    _indice = []
    for (var i = 0; i < P.paneles.length; i++) {
        var p = P.paneles[i]
        for (var j = 0; j < p.secciones.length; j++) {
            var s = p.secciones[j]
            var texto = textoSeccion(s)
            _indice.push({
                tipo: "seccion", panelId: p.id, seccion: j,
                origen: p.nombre, titulo: s.t, texto: texto,
                nt: normalizar(s.t + " " + p.nombre + " " + p.marca + " " + nombreFuncion(s.f)),
                nx: normalizar(texto)
            })
        }
    }
    for (var k = 0; k < M.manuales.length; k++) {
        var m = M.manuales[k]
        for (var n = 0; n < m.paginas.length; n++) {
            if (!m.paginas[n]) continue
            _indice.push({
                tipo: "pagina", manualId: m.id, pagina: n,
                origen: m.titulo, titulo: "Página " + (n + 1), texto: m.paginas[n],
                nt: normalizar(m.titulo), nx: normalizar(m.paginas[n])
            })
        }
    }
}

function terminos(consulta) {
    var t = normalizar(consulta).split(/\s+/)
    var r = []
    for (var i = 0; i < t.length; i++) if (t[i].length > 0) r.push(t[i])
    return r
}

function _contar(texto, t) {
    var c = 0, pos = texto.indexOf(t)
    while (pos >= 0 && c < 50) { c++; pos = texto.indexOf(t, pos + t.length) }
    return c
}

function fragmento(texto, consulta, largo) {
    largo = largo || 140
    var ts = terminos(consulta)
    var nx = normalizar(texto)
    var pos = -1
    for (var i = 0; i < ts.length && pos < 0; i++) pos = nx.indexOf(ts[i])
    if (pos < 0) pos = 0
    var ini = Math.max(0, pos - Math.floor(largo / 3))
    var fin = Math.min(texto.length, ini + largo)
    var f = texto.substring(ini, fin).replace(/\s*\n\s*/g, " · ")
    return (ini > 0 ? "…" : "") + f + (fin < texto.length ? "…" : "")
}

// Devuelve una lista ordenada de resultados para la consulta.
function buscar(consulta, maximo) {
    maximo = maximo || 80
    var ts = terminos(consulta)
    if (ts.length === 0) return []
    if (_indice === null) _construir()
    var res = []
    for (var i = 0; i < _indice.length; i++) {
        var e = _indice[i]
        var puntos = 0, ok = true
        for (var j = 0; j < ts.length; j++) {
            var enTitulo = _contar(e.nt, ts[j])
            var enTexto = _contar(e.nx, ts[j])
            if (enTitulo + enTexto === 0) { ok = false; break }
            puntos += enTitulo * 6 + Math.min(enTexto, 10)
        }
        if (!ok) continue
        if (e.tipo === "seccion") puntos += 8
        res.push({ e: e, puntos: puntos })
    }
    res.sort(function (a, b) { return b.puntos - a.puntos })
    var out = []
    for (var k = 0; k < res.length && k < maximo; k++) {
        var r = res[k].e
        out.push({
            tipo: r.tipo, panelId: r.panelId || "", seccion: r.seccion !== undefined ? r.seccion : -1,
            manualId: r.manualId || "", pagina: r.pagina !== undefined ? r.pagina : -1,
            origen: r.origen, titulo: r.titulo,
            fragmento: fragmento(r.texto, consulta)
        })
    }
    return out
}

function _escapar(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

// Texto con las coincidencias resaltadas (formato StyledText).
function resaltar(texto, consulta, color) {
    var ts = terminos(consulta)
    var nx = normalizar(texto)
    if (ts.length === 0) return _escapar(texto).replace(/\n/g, "<br>")
    var marcas = []
    for (var i = 0; i < ts.length; i++) {
        var pos = nx.indexOf(ts[i])
        while (pos >= 0) {
            marcas.push([pos, pos + ts[i].length])
            pos = nx.indexOf(ts[i], pos + ts[i].length)
        }
    }
    marcas.sort(function (a, b) { return a[0] - b[0] })
    var out = "", ult = 0
    for (var k = 0; k < marcas.length; k++) {
        if (marcas[k][0] < ult) continue
        out += _escapar(texto.substring(ult, marcas[k][0]))
        out += "<font color='" + color + "'><b>" + _escapar(texto.substring(marcas[k][0], marcas[k][1])) + "</b></font>"
        ult = marcas[k][1]
    }
    out += _escapar(texto.substring(ult))
    return out.replace(/\n/g, "<br>")
}

// Secciones de todos los paneles para una función.
function porFuncion(fid) {
    var out = []
    for (var i = 0; i < P.paneles.length; i++) {
        var p = P.paneles[i]
        for (var j = 0; j < p.secciones.length; j++)
            if (p.secciones[j].f === fid)
                out.push({ panelId: p.id, panel: p.nombre, seccion: j, titulo: p.secciones[j].t })
    }
    return out
}
