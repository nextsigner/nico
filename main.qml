// Nico · Manuales de paneles de alarma
// App QML (Qt 6) para Runik: buscador sobre los manuales y biblioteca
// de paneles con su programación.
import QtQuick
import QtQuick.Controls
import "js/buscador.js" as B
import "js/paneles.js" as P
import "js/manuales.js" as M

// Runik abre este archivo con engine.load() y cierra su propia ventana,
// así que la raíz tiene que ser una ventana visible (no un Item).
ApplicationWindow {
    id: app
    visible: true
    width: 420
    height: 820
    title: "Manuales de alarmas"
    color: cFondo

    // ── Tema ────────────────────────────────────────────────────────
    readonly property real u: Math.max(1, Math.min(width, height) / 400)
    readonly property color cFondo: "#101418"
    readonly property color cTarjeta: "#1b2229"
    readonly property color cTarjeta2: "#232c35"
    readonly property color cBorde: "#2f3a45"
    readonly property color cTexto: "#e8edf2"
    readonly property color cTenue: "#93a1af"
    readonly property color cAcento: "#ffb020"
    readonly property color cAcento2: "#3fa9f5"
    readonly property int fChica: Math.round(13 * u)
    readonly property int fNormal: Math.round(16 * u)
    readonly property int fGrande: Math.round(20 * u)
    readonly property int fTitulo: Math.round(24 * u)
    readonly property int margen: Math.round(14 * u)

    property string consulta: ""

    function enfocar() { raiz.forceActiveFocus() }

    function volver() {
        if (pila.depth > 1) { pila.pop(); return true }
        if (app.consulta.length > 0) { app.consulta = ""; return true }
        return false
    }

    function abrirResultado(r) {
        if (r.tipo === "seccion")
            pila.push(paginaPanel, { panelId: r.panelId, seccionInicial: r.seccion, resaltado: app.consulta })
        else
            pila.push(paginaManual, { manualId: r.manualId, pagina: r.pagina, resaltado: app.consulta })
    }

    // Item con foco para recibir la tecla Atrás de Android.
    Item {
        id: raiz
        anchors.fill: parent
        focus: true
        Keys.onBackPressed: (e) => { e.accepted = app.volver() }
        Keys.onEscapePressed: (e) => { e.accepted = app.volver() }

        StackView {
            id: pila
            anchors.fill: parent
            initialItem: paginaInicio
            onCurrentItemChanged: app.enfocar()
        }
    }

    // ── Componentes comunes ─────────────────────────────────────────

    component Encabezado: Rectangle {
        id: enc
        property string titulo: ""
        property string subtitulo: ""
        property bool conVolver: true
        width: parent ? parent.width : 0
        height: col.implicitHeight + app.margen * 1.4
        color: app.cTarjeta
        Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: app.cBorde }
        Rectangle {
            id: btnVolver
            visible: enc.conVolver
            width: visible ? Math.round(44 * app.u) : 0
            height: width
            radius: width / 2
            anchors.left: parent.left
            anchors.leftMargin: app.margen / 2
            anchors.verticalCenter: parent.verticalCenter
            color: maVolver.pressed ? app.cTarjeta2 : "transparent"
            Text { anchors.centerIn: parent; text: "‹"; color: app.cAcento; font.pixelSize: app.fTitulo * 1.4 }
            MouseArea { id: maVolver; anchors.fill: parent; onClicked: app.volver() }
            Accessible.role: Accessible.Button
            Accessible.focusable: true
            Accessible.name: "Volver"
            Accessible.onPressAction: app.volver()
        }
        Column {
            id: col
            anchors.left: btnVolver.right
            anchors.leftMargin: enc.conVolver ? app.margen / 2 : app.margen
            anchors.right: parent.right
            anchors.rightMargin: app.margen
            anchors.verticalCenter: parent.verticalCenter
            spacing: 2
            Text {
                width: parent.width
                text: enc.titulo
                color: app.cTexto
                font.pixelSize: app.fGrande
                font.bold: true
                wrapMode: Text.WordWrap
                Accessible.role: Accessible.Heading
                Accessible.name: text
            }
            Text {
                width: parent.width
                visible: text.length > 0
                text: enc.subtitulo
                color: app.cTenue
                font.pixelSize: app.fChica
                wrapMode: Text.WordWrap
            }
        }
    }

    component Tarjeta: Rectangle {
        id: tarjeta
        property string titulo: ""
        property string etiqueta: ""
        property string detalle: ""
        property bool detalleRico: false
        signal tocada()
        width: ListView.view ? ListView.view.width : (parent ? parent.width : 0)
        height: colT.implicitHeight + app.margen * 1.4
        radius: 10 * app.u
        color: maT.pressed ? app.cTarjeta2 : app.cTarjeta
        border.color: app.cBorde
        Column {
            id: colT
            anchors.left: parent.left
            anchors.right: flecha.left
            anchors.margins: app.margen
            anchors.verticalCenter: parent.verticalCenter
            spacing: 3 * app.u
            Text {
                width: parent.width
                visible: text.length > 0
                text: tarjeta.etiqueta
                color: app.cAcento
                font.pixelSize: app.fChica
                font.bold: true
                elide: Text.ElideRight
            }
            Text {
                width: parent.width
                text: tarjeta.titulo
                color: app.cTexto
                font.pixelSize: app.fNormal
                font.bold: true
                wrapMode: Text.WordWrap
            }
            Text {
                width: parent.width
                visible: text.length > 0
                text: tarjeta.detalle
                textFormat: tarjeta.detalleRico ? Text.StyledText : Text.PlainText
                color: app.cTenue
                font.pixelSize: app.fChica
                wrapMode: Text.WordWrap
                maximumLineCount: 4
                elide: Text.ElideRight
            }
        }
        Text {
            id: flecha
            anchors.right: parent.right
            anchors.rightMargin: app.margen
            anchors.verticalCenter: parent.verticalCenter
            text: "›"
            color: app.cTenue
            font.pixelSize: app.fTitulo
        }
        MouseArea { id: maT; anchors.fill: parent; onClicked: tarjeta.tocada() }
        Accessible.role: Accessible.Button
        Accessible.focusable: true
        Accessible.name: (etiqueta ? etiqueta + ". " : "") + titulo
        Accessible.description: detalleRico ? detalle.replace(/<[^>]*>/g, "") : detalle
        Accessible.onPressAction: tarjeta.tocada()
    }

    // Bloque con las líneas de una sección (subtítulos con "## ").
    component BloqueSeccion: Rectangle {
        id: bloque
        property var seccion: null
        property string resaltado: ""
        property bool destacado: false
        property string encabezado: ""
        width: parent ? parent.width : 0
        height: colS.implicitHeight + app.margen * 1.6
        radius: 10 * app.u
        color: app.cTarjeta
        border.color: destacado ? app.cAcento : app.cBorde
        border.width: destacado ? 2 : 1
        Column {
            id: colS
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.margins: app.margen
            spacing: 4 * app.u
            Text {
                width: parent.width
                visible: bloque.encabezado.length > 0
                text: bloque.encabezado
                color: app.cAcento2
                font.pixelSize: app.fChica
                font.bold: true
            }
            Text {
                width: parent.width
                text: bloque.seccion ? bloque.seccion.t : ""
                color: app.cAcento
                font.pixelSize: app.fNormal
                font.bold: true
                wrapMode: Text.WordWrap
                Accessible.role: Accessible.Heading
                Accessible.name: text
            }
            Repeater {
                model: bloque.seccion ? bloque.seccion.l : []
                delegate: Text {
                    required property string modelData
                    readonly property bool esSub: modelData.indexOf("## ") === 0
                    readonly property string limpio: esSub ? modelData.substring(3) : modelData
                    width: colS.width
                    topPadding: esSub ? 6 * app.u : 0
                    text: bloque.resaltado.length > 0 ? B.resaltar(limpio, bloque.resaltado, app.cAcento) : limpio
                    textFormat: bloque.resaltado.length > 0 ? Text.StyledText : Text.PlainText
                    color: esSub ? app.cAcento2 : app.cTexto
                    font.pixelSize: esSub ? app.fChica : app.fNormal
                    font.bold: esSub
                    wrapMode: Text.WordWrap
                    lineHeight: 1.1
                    Accessible.role: esSub ? Accessible.Heading : Accessible.StaticText
                    Accessible.name: limpio
                }
            }
        }
    }

    component Pestana: Rectangle {
        id: pest
        property string texto: ""
        property bool activa: false
        signal elegida()
        height: Math.round(40 * app.u)
        radius: height / 2
        color: activa ? app.cAcento : (maP.pressed ? app.cTarjeta2 : app.cTarjeta)
        border.color: activa ? app.cAcento : app.cBorde
        implicitWidth: tP.implicitWidth + app.margen * 2
        Text {
            id: tP
            anchors.centerIn: parent
            text: pest.texto
            color: pest.activa ? "#1a1300" : app.cTexto
            font.pixelSize: app.fChica
            font.bold: true
        }
        MouseArea { id: maP; anchors.fill: parent; onClicked: pest.elegida() }
        Accessible.role: Accessible.PageTab
        Accessible.focusable: true
        Accessible.name: texto
        Accessible.checked: activa
        Accessible.onPressAction: pest.elegida()
    }

    // ── Página de inicio ────────────────────────────────────────────
    Component {
        id: paginaInicio
        Item {
            id: inicio
            property int pestana: 0
            property var resultados: []

            Timer {
                id: demora
                interval: 250
                onTriggered: inicio.resultados = B.buscar(app.consulta)
            }
            Connections {
                target: app
                function onConsultaChanged() {
                    if (campo.text !== app.consulta) campo.text = app.consulta
                    if (app.consulta.trim().length === 0) inicio.resultados = []
                    else demora.restart()
                }
            }

            Rectangle {
                id: cabecera
                width: parent.width
                height: colC.implicitHeight + app.margen * 2
                color: app.cTarjeta
                Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 1; color: app.cBorde }
                Column {
                    id: colC
                    anchors.left: parent.left
                    anchors.right: parent.right
                    anchors.top: parent.top
                    anchors.margins: app.margen
                    spacing: app.margen * 0.7
                    Row {
                        spacing: app.margen * 0.6
                        Rectangle {
                            width: Math.round(36 * app.u); height: width; radius: 8 * app.u
                            color: app.cAcento
                            Text { anchors.centerIn: parent; text: "🛡"; font.pixelSize: app.fGrande }
                        }
                        Column {
                            anchors.verticalCenter: parent.verticalCenter
                            Text {
                                text: "Manuales de alarmas"
                                color: app.cTexto; font.pixelSize: app.fGrande; font.bold: true
                                Accessible.role: Accessible.Heading; Accessible.name: text
                            }
                            Text {
                                text: P.paneles.length + " paneles · " + M.manuales.length + " manuales PDF"
                                color: app.cTenue; font.pixelSize: app.fChica
                            }
                        }
                    }
                    Rectangle {
                        width: parent.width
                        height: Math.round(48 * app.u)
                        radius: height / 2
                        color: app.cFondo
                        border.color: campo.activeFocus ? app.cAcento : app.cBorde
                        Text {
                            id: lupa
                            anchors.left: parent.left
                            anchors.leftMargin: app.margen
                            anchors.verticalCenter: parent.verticalCenter
                            text: "🔍"
                            font.pixelSize: app.fNormal
                        }
                        TextField {
                            id: campo
                            anchors.left: lupa.right
                            anchors.right: borrar.left
                            anchors.verticalCenter: parent.verticalCenter
                            placeholderText: "Buscar: coacción, 804, test diario…"
                            placeholderTextColor: app.cTenue
                            color: app.cTexto
                            font.pixelSize: app.fNormal
                            background: null
                            inputMethodHints: Qt.ImhNoPredictiveText
                            onTextChanged: app.consulta = text
                            Keys.onBackPressed: (e) => { e.accepted = app.volver() }
                            Accessible.name: "Buscar en manuales y paneles"
                        }
                        Text {
                            id: borrar
                            visible: campo.text.length > 0
                            anchors.right: parent.right
                            anchors.rightMargin: app.margen
                            anchors.verticalCenter: parent.verticalCenter
                            text: "✕"
                            color: app.cTenue
                            font.pixelSize: app.fNormal
                            MouseArea {
                                anchors.fill: parent
                                anchors.margins: -12 * app.u
                                onClicked: { app.consulta = ""; app.enfocar() }
                            }
                            Accessible.role: Accessible.Button
                            Accessible.focusable: true
                            Accessible.name: "Borrar búsqueda"
                            Accessible.onPressAction: app.consulta = ""
                        }
                    }
                    Row {
                        visible: app.consulta.length === 0
                        spacing: app.margen * 0.5
                        Pestana { texto: "Biblioteca"; activa: inicio.pestana === 0; onElegida: inicio.pestana = 0 }
                        Pestana { texto: "Funciones"; activa: inicio.pestana === 1; onElegida: inicio.pestana = 1 }
                        Pestana { texto: "Manuales"; activa: inicio.pestana === 2; onElegida: inicio.pestana = 2 }
                    }
                }
            }

            // Resultados de búsqueda
            ListView {
                id: listaResultados
                visible: app.consulta.trim().length > 0
                anchors.top: cabecera.bottom
                anchors.bottom: parent.bottom
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.margins: app.margen
                clip: true
                spacing: app.margen * 0.6
                model: inicio.resultados
                header: Text {
                    width: listaResultados.width
                    bottomPadding: app.margen * 0.6
                    text: demora.running ? "Buscando…"
                          : inicio.resultados.length === 0 ? "Sin resultados para “" + app.consulta + "”"
                          : inicio.resultados.length + (inicio.resultados.length >= 80 ? "+" : "") + " resultados"
                    color: app.cTenue
                    font.pixelSize: app.fChica
                    Accessible.role: Accessible.StaticText
                    Accessible.name: text
                }
                delegate: Tarjeta {
                    required property var modelData
                    etiqueta: (modelData.tipo === "seccion" ? "📋 " : "📄 ") + modelData.origen
                    titulo: modelData.titulo
                    detalle: B.resaltar(modelData.fragmento, app.consulta, app.cAcento)
                    detalleRico: true
                    onTocada: app.abrirResultado(modelData)
                }
                ScrollBar.vertical: ScrollBar {}
            }

            // Biblioteca
            ListView {
                id: listaPaneles
                visible: app.consulta.trim().length === 0 && inicio.pestana === 0
                anchors.top: cabecera.bottom
                anchors.bottom: parent.bottom
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.margins: app.margen
                clip: true
                spacing: app.margen * 0.6
                model: P.paneles
                delegate: Tarjeta {
                    required property var modelData
                    etiqueta: modelData.marca
                    titulo: modelData.nombre
                    detalle: modelData.resumen
                    onTocada: pila.push(paginaPanel, { panelId: modelData.id })
                }
                ScrollBar.vertical: ScrollBar {}
            }

            // Funciones (comparar entre paneles)
            ListView {
                id: listaFunciones
                visible: app.consulta.trim().length === 0 && inicio.pestana === 1
                anchors.top: cabecera.bottom
                anchors.bottom: parent.bottom
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.margins: app.margen
                clip: true
                spacing: app.margen * 0.6
                model: P.funciones
                delegate: Tarjeta {
                    required property var modelData
                    readonly property var items: B.porFuncion(modelData.id)
                    titulo: modelData.nombre
                    detalle: {
                        var n = [], vistos = {}
                        for (var i = 0; i < items.length; i++)
                            if (!vistos[items[i].panel]) { vistos[items[i].panel] = 1; n.push(items[i].panel) }
                        return n.join(" · ")
                    }
                    onTocada: pila.push(paginaFuncion, { funcionId: modelData.id })
                }
                ScrollBar.vertical: ScrollBar {}
            }

            // Manuales PDF
            ListView {
                id: listaManuales
                visible: app.consulta.trim().length === 0 && inicio.pestana === 2
                anchors.top: cabecera.bottom
                anchors.bottom: parent.bottom
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.margins: app.margen
                clip: true
                spacing: app.margen * 0.6
                model: M.manuales
                delegate: Tarjeta {
                    required property var modelData
                    etiqueta: "PDF · " + modelData.paginas.length + " páginas"
                    titulo: modelData.titulo
                    detalle: "Texto completo, página por página"
                    onTocada: pila.push(paginaManual, { manualId: modelData.id, pagina: 0 })
                }
                ScrollBar.vertical: ScrollBar {}
            }
        }
    }

    // ── Página de un panel ──────────────────────────────────────────
    Component {
        id: paginaPanel
        Item {
            id: pp
            property string panelId: ""
            property int seccionInicial: -1
            property string resaltado: ""
            property string filtro: ""
            readonly property var panel: B.panelPorId(panelId)
            readonly property var funcionesPanel: {
                var r = [], vistos = {}
                if (!panel) return r
                for (var i = 0; i < panel.secciones.length; i++) {
                    var f = panel.secciones[i].f
                    if (!vistos[f]) { vistos[f] = 1; r.push(f) }
                }
                return r
            }

            Encabezado {
                id: encP
                titulo: pp.panel ? pp.panel.nombre : ""
                subtitulo: pp.panel ? pp.panel.marca + " · " + pp.panel.fuente : ""
            }

            ListView {
                id: chips
                anchors.top: encP.bottom
                anchors.topMargin: app.margen * 0.6
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.leftMargin: app.margen
                height: Math.round(40 * app.u)
                orientation: ListView.Horizontal
                spacing: app.margen * 0.5
                clip: true
                model: [""].concat(pp.funcionesPanel)
                delegate: Pestana {
                    required property string modelData
                    texto: modelData === "" ? "Todo" : B.nombreFuncion(modelData)
                    activa: pp.filtro === modelData
                    onElegida: pp.filtro = modelData
                }
            }

            ListView {
                id: listaSec
                anchors.top: chips.bottom
                anchors.topMargin: app.margen * 0.6
                anchors.bottom: parent.bottom
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.leftMargin: app.margen
                anchors.rightMargin: app.margen
                clip: true
                spacing: app.margen * 0.6
                // Índices de las secciones que pasan el filtro elegido.
                model: {
                    var r = []
                    if (!pp.panel) return r
                    for (var i = 0; i < pp.panel.secciones.length; i++)
                        if (pp.filtro === "" || pp.panel.secciones[i].f === pp.filtro) r.push(i)
                    return r
                }
                cacheBuffer: 4000
                delegate: Item {
                    required property int modelData
                    width: listaSec.width
                    height: bs.height
                    BloqueSeccion {
                        id: bs
                        seccion: pp.panel.secciones[modelData]
                        resaltado: modelData === pp.seccionInicial ? pp.resaltado : ""
                        destacado: modelData === pp.seccionInicial
                    }
                }
                footer: Item {
                    width: listaSec.width
                    height: btnManual.visible ? btnManual.height + app.margen * 2 : app.margen
                    Tarjeta {
                        id: btnManual
                        visible: !!(pp.panel && pp.panel.manual)
                        y: app.margen
                        width: parent.width
                        etiqueta: "📄 Manual completo"
                        titulo: pp.panel && pp.panel.manual ? B.manualPorId(pp.panel.manual).titulo : ""
                        onTocada: pila.push(paginaManual, { manualId: pp.panel.manual, pagina: 0 })
                    }
                }
                Component.onCompleted: {
                    if (pp.seccionInicial >= 0)
                        Qt.callLater(function () { listaSec.positionViewAtIndex(pp.seccionInicial, ListView.Beginning) })
                }
                ScrollBar.vertical: ScrollBar {}
            }
        }
    }

    // ── Página de una función en todos los paneles ──────────────────
    Component {
        id: paginaFuncion
        Item {
            id: pf
            property string funcionId: ""
            readonly property var items: B.porFuncion(funcionId)

            Encabezado {
                id: encF
                titulo: B.nombreFuncion(pf.funcionId)
                subtitulo: "Comparación entre paneles"
            }
            ListView {
                id: listaF
                anchors.top: encF.bottom
                anchors.bottom: parent.bottom
                anchors.left: parent.left
                anchors.right: parent.right
                anchors.margins: app.margen
                clip: true
                spacing: app.margen * 0.6
                model: pf.items
                delegate: Item {
                    required property var modelData
                    width: listaF.width
                    height: bf.height
                    BloqueSeccion {
                        id: bf
                        encabezado: modelData.panel
                        seccion: B.panelPorId(modelData.panelId).secciones[modelData.seccion]
                    }
                    function abrir() {
                        pila.push(paginaPanel, { panelId: modelData.panelId, seccionInicial: modelData.seccion })
                    }
                    MouseArea { anchors.fill: parent; onClicked: parent.abrir() }
                    Accessible.role: Accessible.Button
                    Accessible.focusable: true
                    Accessible.name: modelData.panel + ". " + modelData.titulo + ". Abrir panel"
                    Accessible.onPressAction: abrir()
                }
                ScrollBar.vertical: ScrollBar {}
            }
        }
    }

    // ── Visor de manual página por página ───────────────────────────
    Component {
        id: paginaManual
        Item {
            id: pm
            property string manualId: ""
            property int pagina: 0
            property string resaltado: ""
            readonly property var manual: B.manualPorId(manualId)
            readonly property int total: manual ? manual.paginas.length : 0

            function ir(n) {
                if (n < 0 || n >= total) return
                pagina = n
                flick.contentY = 0
            }

            Encabezado {
                id: encM
                titulo: pm.manual ? pm.manual.titulo : ""
                subtitulo: "Página " + (pm.pagina + 1) + " de " + pm.total
            }

            Flickable {
                id: flick
                anchors.top: encM.bottom
                anchors.bottom: barra.top
                anchors.left: parent.left
                anchors.right: parent.right
                clip: true
                contentWidth: width
                contentHeight: textoPagina.implicitHeight + app.margen * 2
                boundsBehavior: Flickable.StopAtBounds
                Text {
                    id: textoPagina
                    x: app.margen
                    y: app.margen
                    width: flick.width - app.margen * 2
                    readonly property string bruto: pm.manual ? (pm.manual.paginas[pm.pagina] || "(Página sin texto)") : ""
                    text: B.resaltar(bruto, pm.resaltado, app.cAcento)
                    textFormat: Text.StyledText
                    color: app.cTexto
                    font.pixelSize: app.fNormal
                    wrapMode: Text.WordWrap
                    lineHeight: 1.15
                    Accessible.role: Accessible.StaticText
                    Accessible.name: bruto
                }
                ScrollBar.vertical: ScrollBar {}
            }

            Rectangle {
                id: barra
                anchors.bottom: parent.bottom
                width: parent.width
                height: Math.round(60 * app.u)
                color: app.cTarjeta
                Rectangle { width: parent.width; height: 1; color: app.cBorde }
                Row {
                    anchors.centerIn: parent
                    spacing: app.margen
                    Pestana {
                        texto: "‹ Anterior"
                        opacity: pm.pagina > 0 ? 1 : 0.4
                        onElegida: pm.ir(pm.pagina - 1)
                    }
                    Text {
                        anchors.verticalCenter: parent.verticalCenter
                        text: (pm.pagina + 1) + " / " + pm.total
                        color: app.cTenue
                        font.pixelSize: app.fNormal
                    }
                    Pestana {
                        texto: "Siguiente ›"
                        opacity: pm.pagina < pm.total - 1 ? 1 : 0.4
                        onElegida: pm.ir(pm.pagina + 1)
                    }
                }
            }
        }
    }
}
