import QtQuick
import QtCore
import "Truco.js" as T
import "Cpu.js" as C
import "Lecciones.js" as L

// Tutorial de truco contra la CPU, para Runik.
// - Lecciones (Lecciones.js) con las reglas y ejemplos con cartas.
// - Partida de práctica contra la CPU (Cpu.js), sin internet ni servidor:
//   las reglas son las mismas de nextsigner/truco (Truco.js, copiado tal cual).
// - Cuadro de consejos: qué conviene hacer y por qué.
// Texto grande, en negrita, blanco sobre negro.

Item {
    id: r
    anchors.fill: parent

    property real fs: 16
    readonly property real f: Math.max(22, fs * 1.9)
    readonly property real m: f * 0.4

    property string pantalla: "menu"        // menu | leccion | juego
    property int leccion: 0
    property var est: null                  // estado de trabajo (se modifica con Truco.js)
    property var estado: null               // copia que se dibuja
    property int ultimoAviso: -1
    property string error: ""
    property var voz: null

    readonly property color cAmarillo: "#ffe14d"
    readonly property color cVerde: "#3ccf7a"
    readonly property color cRojo: "#ff6b6b"
    readonly property color cCeleste: "#6fd3ff"

    readonly property bool jugando: estado !== null && estado.fase === "jugando"
    readonly property bool puedoJugar: estado !== null && T.puedeJugar(estado, 0)
    readonly property var acciones: estado === null ? [] : T.accionesPosibles(estado, 0).filter(function (a) {
        // no repartir mientras la CPU tiene que mostrar sus tantos
        return !(a.accion === "siguiente" && T.debeMostrar(estado, 1))
    })
    readonly property string consejo: cfg.consejos && estado !== null ? C.consejo(estado, 0) : ""
    readonly property real cartaW: Math.min(f * 4.2, (width - m * 6) / 3.3)
    readonly property real cartaChica: cartaW * 0.62
    readonly property var lec: L.LECCIONES[Math.max(0, Math.min(L.LECCIONES.length - 1, leccion))]

    Settings {
        id: cfg
        category: "nico-tutorial-truco"
        property string nombre: ""
        property int meta: 15
        property bool conFlor: false
        property bool consejos: true
        property bool voz: true
        property bool imagenes: true
        property int leccion: 0
    }

    // ---------- Partida ----------
    function miNombre() { return cfg.nombre.trim() !== "" ? cfg.nombre.trim() : "Vos" }

    function nuevaPartida() {
        error = ""
        est = T.nuevaPartida(cfg.meta, cfg.conFlor)
        T.agregarJugador(est, "yo", miNombre())
        T.agregarJugador(est, "cpu", "CPU")
        ultimoAviso = -1
        pantalla = "juego"
        refrescar()
        flickJuego.contentY = 0
    }

    function seguirPartida() {
        pantalla = "juego"
        refrescar()
    }

    function refrescar() {
        if (!est) { estado = null; return }
        estado = JSON.parse(JSON.stringify(est))
        if (estado.aviso && estado.aviso.n !== ultimoAviso) {
            ultimoAviso = estado.aviso.n
            decir(estado.aviso.texto)
        }
        if (cpuDebeActuar()) timerCpu.restart()
    }

    function hacer(a) {
        if (!est) return
        let err = T.aplicar(est, 0, a)
        mostrarError(err)
        refrescar()
    }

    function cpuDebeActuar() {
        let e = est
        if (!e) return false
        if (e.fase === "finMano") return T.debeMostrar(e, 1)
        if (e.fase !== "jugando") return false
        return T.debeResponder(e, 1) || (e.pendiente === null && e.turno === 1)
    }

    function cpuJuega() {
        if (pantalla !== "juego" || !cpuDebeActuar()) return
        let d = C.decidir(est, 1, false)
        let err = d ? T.aplicar(est, 1, d.accion) : "sin jugada"
        if (err) {
            // Por las dudas: cualquier jugada válida
            let L2 = T.accionesPosibles(est, 1)
            let hecho = false
            for (let k = 0; k < L2.length && !hecho; k++)
                if (L2[k].accion !== "mazo" && L2[k].accion !== "siguiente" && T.aplicar(est, 1, L2[k]) === "") hecho = true
            if (!hecho && T.puedeJugar(est, 1)) T.aplicar(est, 1, { accion: "jugar", carta: est.cartas[1][0] })
            console.log("CPU: " + err)
        }
        refrescar()
    }

    Timer { id: timerCpu; interval: 1300; repeat: false; onTriggered: r.cpuJuega() }

    Timer { id: timerError; interval: 4000; onTriggered: r.error = "" }
    function mostrarError(t) {
        error = t || ""
        if (error !== "") { timerError.restart(); decir(error) }
    }

    function textoTurno() {
        let e = estado
        if (!e) return ""
        if (e.fase === "finPartida") return e.resumen
        if (e.fase === "finMano") {
            if (e.envido.estado !== "porMostrar") return e.resumen
            return e.resumen + (e.envido.ganador === 0 ? ". ¡Mostrá tus tantos antes de repartir!" : ". La CPU muestra sus tantos…")
        }
        if (e.pendiente && e.pendiente.tipo === "tantos") {
            let pt = T.textoPendiente(e)
            if (e.pendiente.a !== 0) return pt + "…"
            return e.manoDe === 0 ? "Envido querido: cantá tus tantos" : pt + ". ¿Son buenas?"
        }
        if (e.pendiente) {
            let p = T.textoPendiente(e)
            return e.pendiente.a === 0 ? p + ". ¿Querés?" : p + ". La CPU está pensando…"
        }
        if (e.turno === 0) return T.florSinCantar(e, 0) ? "Tenés flor: cantala antes de jugar" : "Te toca: tocá una carta o cantá"
        return "Le toca a la CPU…"
    }

    function bordeMesa(k, lado) {
        if (!estado || estado.bazas.length <= k) return "transparent"
        let g = estado.bazas[k]
        if (g === -1) return cAmarillo
        return g === lado ? cVerde : "transparent"
    }

    // ---------- Voz (Qt Text to Speech de Runik; si no está, TalkBack) ----------
    function crearVoz() {
        try {
            voz = Qt.createQmlObject("import QtQuick; import QtTextToSpeech; TextToSpeech { }", r, "voz")
            try { voz.locale = Qt.locale("es_AR") } catch (e) {}
        } catch (e) { voz = null }
    }
    function decir(t) {
        if (!t) return
        if (cfg.voz && voz) {
            try {
                if (typeof voz.enqueue === "function") voz.enqueue(t)
                else voz.say(t)
                return
            } catch (e) {}
        }
        try { if (typeof accesibilidad !== "undefined" && accesibilidad.talkback) accesibilidad.anunciar(t) } catch (e) {}
    }

    function volver() {
        if (pantalla !== "menu") { pantalla = "menu"; return true }
        return false
    }

    // ---------- Fondo y tecla Atrás ----------
    Rectangle { anchors.fill: parent; color: "#000000" }
    Item {
        id: teclas
        anchors.fill: parent
        focus: true
        Keys.onBackPressed: (e) => { e.accepted = r.volver() }
        Keys.onEscapePressed: (e) => { e.accepted = r.volver() }
    }

    // =================== MENÚ ===================
    Flickable {
        id: flickMenu
        visible: r.pantalla === "menu"
        anchors.fill: parent
        anchors.topMargin: r.SafeArea.margins.top
        anchors.bottomMargin: r.SafeArea.margins.bottom
        contentHeight: colMenu.height + r.m * 4
        clip: true
        Column {
            id: colMenu
            x: r.m * 1.5; y: r.m * 1.5
            width: flickMenu.width - r.m * 3
            spacing: r.m * 1.2

            Texto { text: "TRUCO"; font.pixelSize: r.f * 2.2; color: r.cAmarillo; horizontalAlignment: Text.AlignHCenter }
            Texto { text: "Tutorial: cómo jugar al truco contra la CPU"; horizontalAlignment: Text.AlignHCenter }
            Row {
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: r.m
                CartaV { carta: "1e"; w: r.cartaChica }
                CartaV { carta: "1b"; w: r.cartaChica }
                CartaV { carta: "7e"; w: r.cartaChica }
                CartaV { carta: "7o"; w: r.cartaChica }
            }

            BotonG {
                texto: cfg.leccion > 0 ? "📖  Aprender a jugar (seguir en la lección " + (cfg.leccion + 1) + ")" : "📖  Aprender a jugar (lecciones)"
                borde: r.cAmarillo
                onClick: { r.leccion = cfg.leccion; r.pantalla = "leccion"; flickLec.contentY = 0 }
            }
            BotonG {
                visible: r.estado !== null && r.estado.fase !== "finPartida"
                texto: "▶  Seguir la partida (" + (r.estado ? r.estado.puntos[0] + " a " + r.estado.puntos[1] : "") + ")"
                borde: r.cVerde
                onClick: r.seguirPartida()
            }
            BotonG {
                texto: "🃏  Jugar contra la CPU (partida nueva)"
                borde: r.cVerde
                onClick: r.nuevaPartida()
            }

            Rectangle { width: parent.width; height: 2; color: "#606060" }
            Texto { text: "Opciones"; color: r.cAmarillo }

            Texto { text: "Tu nombre:"; font.pixelSize: r.f * 0.85 }
            Rectangle {
                width: parent.width
                height: r.f * 2.2
                radius: r.f * 0.25
                color: "#000000"
                border.color: campoNombre.activeFocus ? r.cAmarillo : "#ffffff"
                border.width: Math.max(2, r.f * 0.12)
                TextInput {
                    id: campoNombre
                    anchors.fill: parent
                    anchors.margins: r.f * 0.35
                    verticalAlignment: TextInput.AlignVCenter
                    color: "#ffffff"
                    font.pixelSize: r.f * 0.9
                    font.bold: true
                    clip: true
                    text: cfg.nombre
                    onTextEdited: cfg.nombre = text
                    Accessible.role: Accessible.EditableText
                    Accessible.name: "Tu nombre"
                }
                Text {
                    visible: campoNombre.text === ""
                    anchors.verticalCenter: parent.verticalCenter
                    x: r.f * 0.35
                    text: "Escribí tu nombre"
                    color: "#a0a0a0"
                    font.pixelSize: r.f * 0.9
                    font.bold: true
                    Accessible.ignored: true
                }
            }
            BotonG { texto: "Partida a " + cfg.meta + " puntos (tocá para cambiar)"; onClick: cfg.meta = cfg.meta === 15 ? 30 : 15 }
            BotonG { texto: cfg.conFlor ? "Con flor (tocá para jugar sin flor)" : "Sin flor (tocá para jugar con flor)"; onClick: cfg.conFlor = !cfg.conFlor }
            Texto { text: "Los puntos y la flor se aplican al empezar una partida nueva."; font.pixelSize: r.f * 0.75; color: "#c0c0c0" }
            BotonG { texto: "Consejos: " + (cfg.consejos ? "SÍ" : "NO"); onClick: cfg.consejos = !cfg.consejos }
            BotonG { texto: "Voz: " + (cfg.voz ? "SÍ" : "NO"); onClick: cfg.voz = !cfg.voz }
            BotonG { texto: cfg.imagenes ? "Cartas con dibujo" : "Cartas simples y grandes"; onClick: cfg.imagenes = !cfg.imagenes }
        }
    }

    // =================== LECCIONES ===================
    Flickable {
        id: flickLec
        visible: r.pantalla === "leccion"
        anchors.fill: parent
        anchors.topMargin: r.SafeArea.margins.top
        anchors.bottomMargin: r.SafeArea.margins.bottom
        contentHeight: colLec.height + r.m * 4
        clip: true
        Column {
            id: colLec
            x: r.m * 1.5; y: r.m * 1.5
            width: flickLec.width - r.m * 3
            spacing: r.m * 1.2

            Texto { text: "Lección " + (r.leccion + 1) + " de " + L.LECCIONES.length; font.pixelSize: r.f * 0.75; color: "#c0c0c0" }
            Texto { text: r.lec.titulo; font.pixelSize: r.f * 1.25; color: r.cAmarillo }

            Repeater {
                model: r.lec.bloques
                Column {
                    id: bloque
                    required property var modelData
                    width: colLec.width
                    spacing: r.m * 0.5
                    Texto { visible: bloque.modelData.t !== undefined; text: bloque.modelData.t || "" }
                    Flow {
                        visible: bloque.modelData.cartas !== undefined
                        width: parent.width
                        spacing: r.m
                        Repeater {
                            model: bloque.modelData.cartas || []
                            CartaV { required property string modelData; carta: modelData; w: r.cartaChica }
                        }
                    }
                    Row {
                        visible: bloque.modelData.fosforos !== undefined
                        spacing: r.m
                        Repeater {
                            model: bloque.modelData.fosforos || []
                            Cuadrado { required property int modelData; n: modelData; lado: r.f * 2.2 }
                        }
                    }
                    Texto {
                        visible: bloque.modelData.pie !== undefined
                        text: bloque.modelData.pie || ""
                        font.pixelSize: r.f * 0.85
                        color: r.cCeleste
                    }
                }
            }

            Rectangle { width: parent.width; height: 2; color: "#606060" }
            Flow {
                width: parent.width
                spacing: r.m
                BotonG {
                    width: implicitWidth
                    visible: r.leccion > 0
                    texto: "◀ Anterior"
                    onClick: { r.leccion--; cfg.leccion = r.leccion; flickLec.contentY = 0 }
                }
                BotonG {
                    width: implicitWidth
                    visible: r.leccion < L.LECCIONES.length - 1
                    texto: "Siguiente ▶"
                    borde: r.cAmarillo
                    onClick: { r.leccion++; cfg.leccion = r.leccion; flickLec.contentY = 0 }
                }
                BotonG {
                    width: implicitWidth
                    visible: r.leccion === L.LECCIONES.length - 1
                    texto: "🃏 ¡A jugar contra la CPU!"
                    borde: r.cVerde
                    onClick: { cfg.leccion = 0; r.nuevaPartida() }
                }
                BotonG { width: implicitWidth; texto: "Menú"; onClick: r.pantalla = "menu" }
            }
        }
    }

    // =================== PARTIDA CONTRA LA CPU ===================
    Flickable {
        id: flickJuego
        visible: r.pantalla === "juego"
        anchors.fill: parent
        anchors.topMargin: r.SafeArea.margins.top
        anchors.bottomMargin: r.SafeArea.margins.bottom
        contentHeight: colJuego.height + r.m * 4
        clip: true
        Column {
            id: colJuego
            x: r.m; y: r.m
            width: flickJuego.width - r.m * 2
            spacing: r.m * 0.8

            // Barra
            Row {
                width: parent.width
                spacing: r.m
                BotonG { id: btnMenu; width: implicitWidth; texto: "☰ Menú"; onClick: r.pantalla = "menu" }
                Texto {
                    width: parent.width - btnMenu.width - r.m
                    anchors.verticalCenter: parent.verticalCenter
                    font.pixelSize: r.f * 0.8
                    text: r.estado ? "Mano " + r.estado.numeroMano + " · a " + r.estado.meta
                                     + (r.estado.conFlor ? " · con flor" : " · sin flor")
                                     + "\nEs mano: " + (r.estado.manoDe === 0 ? "vos" : "la CPU") : ""
                }
            }

            // Tanteador con fósforos
            Column {
                id: tanteador
                width: parent.width
                spacing: r.m * 0.5
                readonly property int cuadrados: r.estado ? r.estado.meta / 5 : 3
                readonly property real anchoNombre: r.f * 3.6
                readonly property real lado: Math.min(r.f * 1.5, (width - anchoNombre - r.m * 2) / (cuadrados * 1.25 + 0.4))
                Repeater {
                    model: 2
                    Row {
                        id: filaTantos
                        required property int index
                        readonly property int pts: r.estado ? r.estado.puntos[index] : 0
                        spacing: r.m * 0.4
                        Text {
                            width: tanteador.anchoNombre
                            anchors.verticalCenter: parent.verticalCenter
                            elide: Text.ElideRight
                            color: "#ffffff"
                            font.pixelSize: r.f * 0.85
                            font.bold: true
                            text: (filaTantos.index === 0 ? "Vos" : "CPU") + " " + filaTantos.pts
                            Accessible.ignored: true
                        }
                        Repeater {
                            model: tanteador.cuadrados
                            Row {
                                id: celda
                                required property int index
                                spacing: r.m * 0.3
                                Cuadrado { lado: tanteador.lado; n: Math.max(0, Math.min(5, filaTantos.pts - celda.index * 5)) }
                                Rectangle {
                                    visible: tanteador.cuadrados === 6 && celda.index === 2
                                    width: Math.max(2, r.f * 0.1)
                                    height: tanteador.lado
                                    color: "#ffffff"
                                }
                            }
                        }
                        Accessible.role: Accessible.StaticText
                        Accessible.name: (index === 0 ? "Vos: " : "CPU: ") + pts + (pts === 1 ? " punto" : " puntos")
                    }
                }
            }

            // Cartas de la CPU (boca abajo; al final de la mano se ven las que tenía)
            Texto {
                font.pixelSize: r.f * 0.8
                text: r.estado && r.estado.fase !== "jugando" ? "Las cartas de la CPU eran:" : "Cartas de la CPU:"
            }
            Row {
                spacing: r.m
                Repeater {
                    model: r.estado ? (r.estado.fase === "jugando" ? r.estado.cartas[1].length : r.estado.iniciales[1].length) : 0
                    CartaV {
                        required property int index
                        w: r.cartaChica
                        oculta: r.estado.fase === "jugando"
                        carta: r.estado.fase === "jugando" ? "" : r.estado.iniciales[1][index]
                    }
                }
            }

            // Mesa: arriba lo que tiró la CPU, abajo lo tuyo
            Rectangle {
                width: parent.width
                height: colMesa.height + r.m * 2
                radius: r.m
                color: "#0b2a14"
                border.color: "#2f6b40"
                border.width: 2
                Column {
                    id: colMesa
                    x: r.m; y: r.m
                    width: parent.width - r.m * 2
                    spacing: r.m * 0.4
                    Texto { text: "Mesa"; font.pixelSize: r.f * 0.75; color: "#c0e0c8" }
                    Row {
                        anchors.horizontalCenter: parent.horizontalCenter
                        spacing: r.m * 1.5
                        Repeater {
                            model: 3
                            Column {
                                id: baza
                                required property int index
                                spacing: r.m * 0.4
                                Text {
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    text: ["1ª", "2ª", "3ª"][baza.index]
                                    color: "#c0e0c8"; font.pixelSize: r.f * 0.7; font.bold: true
                                    Accessible.ignored: true
                                }
                                CartaV {
                                    w: r.cartaChica
                                    carta: r.estado && r.estado.jugadas[1].length > baza.index ? r.estado.jugadas[1][baza.index] : ""
                                    resaltar: r.bordeMesa(baza.index, 1)
                                }
                                CartaV {
                                    w: r.cartaChica
                                    carta: r.estado && r.estado.jugadas[0].length > baza.index ? r.estado.jugadas[0][baza.index] : ""
                                    resaltar: r.bordeMesa(baza.index, 0)
                                }
                            }
                        }
                    }
                }
            }

            // Qué está pasando
            Texto {
                text: r.textoTurno()
                font.pixelSize: r.f * 1.05
                color: (r.estado && ((r.estado.pendiente && r.estado.pendiente.a === 0) || (r.jugando && !r.estado.pendiente && r.estado.turno === 0))) ? r.cAmarillo : "#ffffff"
                Accessible.role: Accessible.StaticText
                Accessible.name: text
            }
            Texto { visible: r.error !== ""; text: r.error; color: r.cRojo }

            // Tus cartas
            Texto { font.pixelSize: r.f * 0.8; text: r.puedoJugar ? "Tus cartas (tocá una para jugarla):" : "Tus cartas:" }
            Row {
                spacing: r.m
                Repeater {
                    model: r.estado ? r.estado.cartas[0] : []
                    CartaV {
                        id: miCarta
                        required property string modelData
                        carta: modelData
                        w: r.cartaW
                        resaltar: r.puedoJugar ? r.cAmarillo : "transparent"
                        MouseArea {
                            anchors.fill: parent
                            enabled: r.puedoJugar
                            onClicked: r.hacer({ accion: "jugar", carta: miCarta.modelData })
                        }
                        Accessible.role: Accessible.Button
                        Accessible.name: T.nombreCarta(modelData) + (r.puedoJugar ? ", tocá para jugarla" : "")
                        Accessible.onPressAction: if (r.puedoJugar) r.hacer({ accion: "jugar", carta: miCarta.modelData })
                    }
                }
            }
            Texto {
                visible: r.estado !== null
                font.pixelSize: r.f * 0.85
                color: r.cCeleste
                text: !r.estado ? "" : (r.estado.conFlor && T.esFlor(r.estado.iniciales[0])
                                        ? "Tenés FLOR de " + T.valorFlor(r.estado.iniciales[0])
                                        : "Tu envido: " + T.envidoDe(r.estado.iniciales[0]))
            }

            // Botones: solo lo que se puede hacer ahora
            Flow {
                width: parent.width
                spacing: r.m * 0.6
                Repeater {
                    model: r.acciones
                    BotonG {
                        required property var modelData
                        width: implicitWidth
                        texto: modelData.texto
                        borde: (modelData.accion === "noquiero" || modelData.accion === "mazo") ? r.cRojo
                               : (modelData.accion === "quiero" || modelData.accion === "siguiente" || modelData.accion === "nueva" || modelData.accion === "mostrar") ? r.cVerde
                               : r.cAmarillo
                        onClick: {
                            let a = { accion: modelData.accion }
                            if (modelData.canto) a.canto = modelData.canto
                            r.hacer(a)
                        }
                    }
                }
            }

            // Consejo del profe
            Rectangle {
                visible: cfg.consejos && r.estado !== null && r.estado.fase !== "finPartida"
                width: parent.width
                height: colConsejo.height + r.m * 2
                radius: r.m
                color: "#000000"
                border.color: r.cCeleste
                border.width: Math.max(2, r.f * 0.12)
                Column {
                    id: colConsejo
                    x: r.m; y: r.m
                    width: parent.width - r.m * 2
                    spacing: r.m * 0.3
                    Texto { text: "💡 Consejo"; color: r.cCeleste; font.pixelSize: r.f * 0.85 }
                    Texto {
                        text: r.consejo !== "" ? r.consejo
                              : (r.estado && r.estado.fase === "finMano" ? "Tocá «Repartir otra mano» para seguir."
                                                                         : "Esperá: le toca a la CPU.")
                    }
                }
            }

            // Lo que pasó
            Texto { text: "Lo que pasó:"; font.pixelSize: r.f * 0.8; color: "#c0c0c0" }
            Repeater {
                model: r.estado ? r.estado.historial.slice(-6).reverse() : []
                Texto {
                    required property string modelData
                    required property int index
                    text: "• " + modelData
                    font.pixelSize: r.f * 0.75
                    color: index === 0 ? "#ffffff" : "#b0b0b0"
                }
            }
        }
    }

    // ---------- Componentes ----------
    component Texto: Text {
        width: parent ? parent.width : implicitWidth
        color: "#ffffff"
        font.pixelSize: r.f
        font.bold: true
        wrapMode: Text.WordWrap
    }

    component BotonG: Rectangle {
        id: bg
        property string texto: ""
        property color borde: "#ffffff"
        signal click()
        implicitWidth: Math.min(tb.implicitWidth + r.f * 1.2, parent ? parent.width : 9999)
        width: parent ? parent.width : implicitWidth
        height: Math.max(r.f * 1.9, tb.paintedHeight + r.f * 0.6)
        radius: r.f * 0.3
        color: ma.pressed ? "#404040" : "#000000"
        border.color: borde
        border.width: Math.max(2, r.f * 0.12)
        Text {
            id: tb
            anchors.centerIn: parent
            width: Math.min(implicitWidth, bg.width - r.f * 1.2)
            text: bg.texto
            color: "#ffffff"
            font.pixelSize: r.f * 0.85
            font.bold: true
            wrapMode: Text.WordWrap
            horizontalAlignment: Text.AlignHCenter
            Accessible.ignored: true
        }
        MouseArea { id: ma; anchors.fill: parent; onClicked: bg.click() }
        Accessible.role: Accessible.Button
        Accessible.name: texto
        Accessible.onPressAction: bg.click()
    }

    // Un fósforo: palito amarillo con la cabeza roja
    component Fosforo: Item {
        id: fo
        property real largo: 40
        property real grosor: 4
        property real cx: 0
        property real cy: 0
        width: largo
        height: grosor * 2.2
        x: cx - width / 2
        y: cy - height / 2
        Rectangle {
            x: 0
            anchors.verticalCenter: parent.verticalCenter
            width: fo.largo - fo.grosor
            height: fo.grosor
            radius: fo.grosor * 0.3
            color: "#f0c040"
        }
        Rectangle {
            x: fo.largo - width
            anchors.verticalCenter: parent.verticalCenter
            width: fo.grosor * 2.2
            height: width
            radius: width * 0.5
            color: "#e02020"
        }
        Accessible.ignored: true
    }

    // Cuadrado de 5 fósforos: izquierda, arriba, derecha, abajo y la diagonal
    component Cuadrado: Item {
        id: cu
        property int n: 0
        property real lado: 40
        readonly property real g: Math.max(2, lado * 0.075)
        width: lado
        height: lado
        Rectangle {
            visible: cu.n === 0
            anchors.fill: parent
            anchors.margins: cu.g
            color: "transparent"
            border.color: "#303030"
            border.width: 1
        }
        Fosforo { visible: cu.n >= 1; largo: cu.lado * 0.95; grosor: cu.g; cx: cu.g * 1.1; cy: cu.lado / 2; rotation: -90 }
        Fosforo { visible: cu.n >= 2; largo: cu.lado * 0.95; grosor: cu.g; cx: cu.lado / 2; cy: cu.g * 1.1; rotation: 0 }
        Fosforo { visible: cu.n >= 3; largo: cu.lado * 0.95; grosor: cu.g; cx: cu.lado - cu.g * 1.1; cy: cu.lado / 2; rotation: 90 }
        Fosforo { visible: cu.n >= 4; largo: cu.lado * 0.95; grosor: cu.g; cx: cu.lado / 2; cy: cu.lado - cu.g * 1.1; rotation: 180 }
        Fosforo { visible: cu.n >= 5; largo: cu.lado * 1.2; grosor: cu.g; cx: cu.lado / 2; cy: cu.lado / 2; rotation: -45 }
        Accessible.ignored: true
    }

    // Carta española: con la imagen de imgs/ o simple (número enorme y palo)
    component CartaV: Rectangle {
        id: cv
        property string carta: ""
        property bool oculta: false
        property real w: r.cartaW
        property color resaltar: "transparent"
        readonly property string p: carta !== "" ? T.palo(carta) : ""
        readonly property color tinta: ({ e: "#1340c0", b: "#1b6e2a", o: "#a87400", c: "#c01818" })[p] || "#000000"
        width: w
        height: w / 0.66
        radius: w * 0.08
        color: oculta ? "#7a1020" : (carta === "" ? "transparent" : "#fffdf5")
        border.color: resaltar.a > 0 ? resaltar : (carta === "" && !oculta ? "#505050" : "#ffffff")
        border.width: resaltar.a > 0 ? Math.max(3, w * 0.07) : Math.max(1, w * 0.02)

        Rectangle {                     // dorso
            visible: cv.oculta
            anchors.fill: parent
            anchors.margins: cv.w * 0.1
            radius: cv.radius * 0.6
            color: "transparent"
            border.color: "#f0c040"
            border.width: Math.max(1, cv.w * 0.03)
        }
        Image {
            id: img
            anchors.fill: parent
            anchors.margins: cv.border.width
            visible: cfg.imagenes && !cv.oculta && cv.carta !== "" && status === Image.Ready
            source: cfg.imagenes && cv.carta !== "" ? Qt.resolvedUrl("imgs/" + cv.carta + ".png") : ""
            fillMode: Image.Stretch
            smooth: true
            mipmap: true
            Accessible.ignored: true
        }
        Rectangle {                     // número grande encima de la imagen
            visible: img.visible
            x: cv.width - width - cv.border.width
            y: cv.border.width
            width: Math.max(numImg.implicitWidth + cv.w * 0.075, cv.w * 0.315)
            height: numImg.implicitHeight
            radius: cv.radius * 0.6
            color: "#fffdf5"
            border.color: cv.tinta
            border.width: Math.max(1, cv.w * 0.025)
            Text {
                id: numImg
                anchors.centerIn: parent
                text: cv.carta !== "" ? T.numero(cv.carta) : ""
                color: cv.tinta
                font.pixelSize: cv.height * 0.15
                font.bold: true
                Accessible.ignored: true
            }
        }
        Column {                        // carta simple
            visible: !cv.oculta && cv.carta !== "" && !img.visible
            anchors.centerIn: parent
            Text {
                anchors.horizontalCenter: parent.horizontalCenter
                text: cv.carta !== "" ? T.numero(cv.carta) : ""
                color: cv.tinta
                font.pixelSize: cv.height * 0.36
                font.bold: true
                Accessible.ignored: true
            }
            Text {
                anchors.horizontalCenter: parent.horizontalCenter
                text: ({ e: "⚔️", b: "🪵", o: "🪙", c: "🏆" })[cv.p] || ""
                font.pixelSize: cv.height * 0.2
                Accessible.ignored: true
            }
            Text {
                anchors.horizontalCenter: parent.horizontalCenter
                text: cv.p !== "" ? T.NOMBRE_PALO[cv.p].toUpperCase() : ""
                color: cv.tinta
                font.pixelSize: cv.height * 0.11
                font.bold: true
                Accessible.ignored: true
            }
        }
        Accessible.role: Accessible.StaticText
        Accessible.name: oculta ? "Carta boca abajo" : (carta !== "" ? T.nombreCarta(carta) : "Lugar vacío")
    }

    Component.onCompleted: crearVoz()
}
