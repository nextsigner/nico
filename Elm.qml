import QtQuick
import QtCore
import "Obd.js" as Obd

// Pantallas del lector. El Bluetooth lo maneja runik-conexion-plugin y lo del auto, Obd.js.
Item {
    id: app
    anchors.fill: parent
    focus: true

    readonly property string nombrePlugin: "runik-conexion-plugin"
    readonly property bool ancha: width > height
    readonly property int fs: Math.max(14, Math.min(width, height) * 0.055)

    property var aparatos: null
    property var con: null
    property var sesion: null
    readonly property bool listo: aparatos !== null && con !== null
    property bool conectado: false       // el adaptador contesta
    property bool hayAuto: false         // el auto contesta
    property bool ocupada: false
    property string estado: "Cargando..."
    property string motivo: ""           // por qué se cortó
    property string pagina: "inicio"     // inicio, codigos, vivo, modulos, informacion, registro
    property var renglones: []           // el registro, los últimos 400 renglones
    property string registro: ""         // lo mismo en un texto, armado solo para mostrarlo
    property var resultado: []           // filas {titulo, texto} de codigos, modulos e informacion

    Settings {
        id: cfg
        category: "nico_elm327"
        property string aparato: ""
        // Para saber qué pasó si se cierra de golpe: la lectura en marcha y los últimos renglones
        property string enMarcha: ""
        property string ultimos: ""
    }

    Component.onCompleted: {
        if (typeof dispositivo !== "undefined") dispositivo.pantallaEncendida = true
        forceActiveFocus()
        if (cfg.enMarcha !== "") {
            renglones = ["La vez anterior se cerró durante: " + cfg.enMarcha].concat(cfg.ultimos.split("\n"), ["----------"])
            cfg.enMarcha = ""
        }
        Qt.callLater(cargarPlugin)
    }
    Component.onDestruction: {
        cfg.enMarcha = ""
        if (con) con.desconectar()
    }

    // ---------- Plugin ----------
    function cargarPlugin() {
        if (typeof plugins === "undefined") {
            estado = "Esta versión de Runik no carga plugins. Hay que actualizar Runik."
            return
        }
        if (plugins.cargar(nombrePlugin)) { crear(); return }
        estado = "Descargando el plugin de Bluetooth..."
        plugins.instalado.connect(function (nombre, ok, error) {
            if (nombre !== app.nombrePlugin || app.listo) return
            if (ok) app.crear()
            else app.avisar("No se pudo descargar el plugin: " + error)
        })
        plugins.instalar(nombrePlugin)
    }
    function crear() {
        try {
            aparatos = Qt.createQmlObject("import runik.Conexion; Aparatos { }", app, "aparatos")
            con = Qt.createQmlObject("import runik.Conexion; Conexion { }", app, "conexion")
        } catch (e) {
            avisar("No se pudo iniciar el plugin: " + e)
            return
        }
        con.separador = ">"              // así termina cada respuesta del ELM327
        con.linea.connect(function (texto) { if (app.sesion) app.sesion.llego(texto) })
        con.abierta.connect(function () { app.preparar() })
        con.fallo.connect(function (error) { app.avisar(error) })
        con.cerrada.connect(function (error) { app.seCerro(error) })
        if (!aparatos.bluetoothDisponible) {
            avisar("No hay Bluetooth disponible. Hace falta Runik v1.12.19.0 o más nuevo.")
            return
        }
        estado = "Poné el contacto y elegí el adaptador"
        aparatos.pedirBluetooth()
    }

    // ---------- Conexión ----------
    function avisar(texto) {
        estado = texto
        if (typeof accesibilidad !== "undefined") accesibilidad.anunciar(texto)
    }
    function anotar(texto) {
        renglones.push(texto)
        if (renglones.length > 500) renglones.splice(0, 100)
    }
    function verRegistro() {
        registro = renglones.join("\n")
        pagina = "registro"
    }

    function conectar(aparato) {
        aparatos.pararBusqueda()
        motivo = ""
        anotar("Aparato: " + aparato.texto)
        con.aparato = aparato.clave
        con.baudios = 38400              // solo se usa con los ELM327 por cable USB
        avisar("Conectando con " + aparato.nombre + "...")
        con.conectar()
    }
    function preparar() {
        if (!con.esSerie) {
            motivo = "Ese aparato no es un ELM327. Probá con OBDII."
            con.desconectar()
            return
        }
        sesion = new Obd.Sesion(function (t) { return app.con.enviar(t) }, {
            estado: function (t) { app.estado = t },
            registro: function (t) { app.anotar(t) },
            fallo: function (t) {
                app.anotar("ERROR: " + t)
                app.motivo = t
                app.con.desconectar()
            }
        })
        tarea("conexión", sesion.iniciar, function (hay) {
            cfg.aparato = con.aparato
            conectado = true
            hayAuto = hay
            avisarAuto()
        })
    }
    function seCerro(error) {
        sesion = null
        conectado = false
        hayAuto = false
        ocupada = false
        cfg.enMarcha = ""
        if (pagina !== "registro") pagina = "inicio"
        avisar(motivo !== "" ? motivo : error !== "" ? error : "Desconectado")
        motivo = ""
    }
    function avisarAuto() {
        avisar(hayAuto ? "Conectado al auto"
                       : "El adaptador funciona, pero el auto no contesta. Revisá que esté puesto el contacto.")
    }
    function tarea(nombre, lectura, terminada) {
        const s = sesion
        ocupada = true
        cfg.ultimos = ""
        cfg.enMarcha = nombre
        const ok = s.correr(lectura, function (r) {
            if (app.sesion !== s) return
            app.ocupada = false
            cfg.enMarcha = ""
            terminada(r)
        })
        if (!ok) avisar("Esperá a que termine la lectura")
    }
    Timer {
        interval: 250
        repeat: true
        running: app.sesion !== null
        onTriggered: app.sesion.reloj()
    }
    Timer {
        interval: 1000
        repeat: true
        running: app.ocupada
        onTriggered: cfg.ultimos = app.renglones.slice(-40).join("\n")
    }

    // ---------- Lecturas ----------
    function buscarAuto() {
        tarea("búsqueda del auto", sesion.buscarAuto, function (hay) { hayAuto = hay; avisarAuto() })
    }
    function verCodigos() {
        pagina = "codigos"
        resultado = []
        tarea("códigos de falla", sesion.leerCodigos, function (modulos) {
            const tipos = [["guardados", "Guardado"], ["pendientes", "Pendiente"], ["permanentes", "Permanente"]]
            let filas = [], total = 0
            modulos.forEach(function (m) {
                const n = m.guardados.length + m.pendientes.length + m.permanentes.length
                total += n
                let resumen = n === 0 ? "Sin códigos" : "Códigos: " + n
                if (m.luz) resumen += ". Luz de motor prendida"
                filas.push({ titulo: m.modulo, texto: resumen })
                tipos.forEach(function (t) {
                    m[t[0]].forEach(function (c) { filas.push({ titulo: c.codigo, texto: t[1] + ". " + c.texto }) })
                })
            })
            resultado = filas
            if (pagina === "codigos")
                avisar(modulos.length === 0 ? "El auto no contestó" : total === 0 ? "No hay códigos de falla" : "Códigos encontrados: " + total)
        })
    }
    function verVivo() {
        pagina = "vivo"
        datos.clear()
        estado = "Viendo qué datos ofrece el auto..."
        tarea("datos disponibles", sesion.datosDisponibles, function (pids) {
            if (pagina !== "vivo") return
            if (pids.length === 0) { avisar("El auto no contestó"); return }
            let fila = {}
            pids.forEach(function (p, i) {
                fila[p] = i
                datos.append({ nombre: Obd.DATOS[p].nombre, unidad: Obd.DATOS[p].unidad, valor: "..." })
            })
            avisar("Datos en vivo: " + pids.length)
            tarea("datos en vivo", function (fin) {
                this.enVivo(pids, function (p, texto) { datos.setProperty(fila[p], "valor", texto) }, fin)
            }, function (bien) { if (!bien) avisar("El auto dejó de contestar. Revisá el contacto.") })
        })
    }
    function verModulos() {
        pagina = "modulos"
        resultado = []
        tarea("módulos", function (fin) { this.buscarModulos(function (m) {
            const codigos = !m.leyoCodigos ? "No entrega sus códigos por este medio"
                          : m.codigos.length === 0 ? "Sin códigos" : "Códigos: " + m.codigos.length
            let filas = [{ titulo: m.nombre + " (" + m.direccion + ")", texto: m.datos.concat([codigos]).join("\n") }]
            m.codigos.forEach(function (c) { filas.push({ titulo: c.codigo, texto: c.texto }) })
            resultado = resultado.concat(filas)
        }, fin) }, function (n) {
            if (pagina === "modulos")
                avisar(n < 0 ? "Esta búsqueda es solo para autos con CAN de 11 bits" : "Módulos que contestaron: " + n)
            else avisarAuto()
        })
    }
    function verInformacion() {
        pagina = "informacion"
        resultado = []
        tarea("información", sesion.leerInformacion, function (r) {
            resultado = r.map(function (x) { return { titulo: x.nombre, texto: x.valor } })
            if (pagina === "informacion") avisar("Información del auto")
            else avisarAuto()
        })
    }
    function volver() {
        if (pagina === "inicio") return false
        if (sesion) sesion.cortar = true
        pagina = "inicio"
        if (conectado) avisarAuto()
        return true
    }
    function copiar() {
        const texto = pagina === "registro" ? registro
                    : resultado.map(function (f) { return f.titulo + ": " + f.texto.replace(/\n/g, ", ") }).join("\n")
        clipboard.setText(texto)
        avisar("Copiado")
    }

    Keys.onPressed: function (event) {
        if ((event.key === Qt.Key_Back || event.key === Qt.Key_Escape) && volver()) event.accepted = true
    }

    ListModel { id: datos }

    // ---------- Componentes ----------
    component Texto: Text {
        width: parent ? parent.width : 100
        color: "white"
        font.pixelSize: app.fs
        font.bold: true
        wrapMode: Text.Wrap
        textFormat: Text.PlainText
        Accessible.role: Accessible.StaticText
        Accessible.name: text
    }
    component Boton: Rectangle {
        id: boton
        property string texto: ""
        signal tocado()
        height: Math.max(app.fs * 2.6, rotulo.contentHeight + app.fs)
        radius: app.fs * 0.3
        color: zona.pressed ? "white" : "black"
        border.color: "white"
        border.width: 2
        opacity: enabled ? 1 : 0.4
        Text {
            id: rotulo
            anchors.centerIn: parent
            width: parent.width - app.fs * 0.6
            text: boton.texto
            color: zona.pressed ? "black" : "white"
            font.pixelSize: app.fs
            font.bold: true
            wrapMode: Text.Wrap
            horizontalAlignment: Text.AlignHCenter
            Accessible.ignored: true
        }
        MouseArea {
            id: zona
            anchors.fill: parent
            onClicked: boton.tocado()
        }
        Accessible.role: Accessible.Button
        Accessible.name: texto
        Accessible.focusable: true
        Accessible.onPressAction: if (boton.enabled) boton.tocado()
    }

    Rectangle { anchors.fill: parent; color: "black" }

    Item {
        anchors.fill: parent
        anchors.leftMargin: app.SafeArea.margins.left + app.fs * 0.6
        anchors.rightMargin: app.SafeArea.margins.right + app.fs * 0.6
        anchors.topMargin: app.SafeArea.margins.top + app.fs * 0.6
        anchors.bottomMargin: app.SafeArea.margins.bottom + app.fs * 0.6

        // ---------- Arriba: volver, estado y copiar ----------
        Item {
            id: cabecera
            width: parent.width
            height: Math.max(textoEstado.height, botonVolver.visible ? botonVolver.height : 0)
            Boton {
                id: botonVolver
                visible: app.pagina !== "inicio"
                width: app.fs * 4.6
                texto: "Volver"
                onTocado: app.volver()
            }
            Boton {
                id: botonCopiar
                visible: app.pagina === "registro" || (app.pagina !== "inicio" && app.pagina !== "vivo" && app.resultado.length > 0)
                anchors.right: parent.right
                width: app.fs * 4.6
                texto: "Copiar"
                onTocado: app.copiar()
            }
            Texto {
                id: textoEstado
                anchors.verticalCenter: parent.verticalCenter
                x: botonVolver.visible ? botonVolver.width + app.fs * 0.4 : 0
                width: parent.width - x - (botonCopiar.visible ? botonCopiar.width + app.fs * 0.4 : 0)
                horizontalAlignment: Text.AlignHCenter
                text: app.estado
            }
        }

        Item {
            anchors { left: parent.left; right: parent.right; top: cabecera.bottom; bottom: parent.bottom; topMargin: app.fs * 0.6 }
            clip: true

            // ---------- Inicio ----------
            Flickable {
                visible: app.pagina === "inicio"
                anchors.fill: parent
                contentWidth: width
                contentHeight: menu.height
                Grid {
                    id: menu
                    width: parent.width
                    columns: app.ancha ? 2 : 1
                    spacing: app.fs * 0.5
                    readonly property real ancho: (width - spacing * (columns - 1)) / columns
                    readonly property bool conectando: app.listo && !app.conectado && (app.con.conectando || app.con.conectado)
                    readonly property bool elegir: app.listo && !app.conectado && !conectando

                    // Sin conexión: los aparatos, primero el último que se usó
                    Repeater {
                        model: menu.elegir ? app.aparatos.lista.filter(function (a) { return a.compatible })
                                                .sort(function (a, b) { return (b.clave === cfg.aparato ? 1 : 0) - (a.clave === cfg.aparato ? 1 : 0) })
                                           : []
                        Boton {
                            required property var modelData
                            width: menu.ancho
                            texto: modelData.texto + (modelData.clave === cfg.aparato ? " (último usado)" : "")
                            onTocado: app.conectar(modelData)
                        }
                    }
                    Boton {
                        visible: menu.elegir && app.aparatos.bluetoothDisponible
                        width: menu.ancho
                        texto: "Emparejar el adaptador"
                        onTocado: app.aparatos.abrirAjustesBluetooth()
                    }
                    Boton {
                        visible: menu.elegir && app.aparatos.bluetoothDisponible
                        width: menu.ancho
                        texto: app.listo && app.aparatos.buscando ? "Parar búsqueda" : "Buscar adaptadores BLE"
                        onTocado: app.aparatos.buscando ? app.aparatos.pararBusqueda() : app.aparatos.buscarBle(15)
                    }
                    Boton {
                        visible: menu.conectando
                        width: menu.ancho
                        texto: "Cancelar"
                        onTocado: app.con.desconectar()
                    }

                    // Conectado
                    Boton {
                        visible: app.conectado && !app.hayAuto
                        enabled: !app.ocupada
                        width: menu.ancho
                        texto: "Buscar el auto de nuevo"
                        onTocado: app.buscarAuto()
                    }
                    Boton {
                        visible: app.conectado
                        enabled: app.hayAuto && !app.ocupada
                        width: menu.ancho
                        texto: "Códigos de falla"
                        onTocado: app.verCodigos()
                    }
                    Boton {
                        visible: app.conectado
                        enabled: app.hayAuto && !app.ocupada
                        width: menu.ancho
                        texto: "Datos en vivo"
                        onTocado: app.verVivo()
                    }
                    Boton {
                        visible: app.conectado
                        enabled: app.hayAuto && !app.ocupada
                        width: menu.ancho
                        texto: "Módulos (con el auto detenido)"
                        onTocado: app.verModulos()
                    }
                    Boton {
                        visible: app.conectado
                        enabled: !app.ocupada
                        width: menu.ancho
                        texto: "Información"
                        onTocado: app.verInformacion()
                    }
                    Boton {
                        visible: app.listo
                        width: menu.ancho
                        texto: "Registro"
                        onTocado: app.verRegistro()
                    }
                    Boton {
                        visible: app.conectado
                        width: menu.ancho
                        texto: "Desconectar"
                        onTocado: app.con.desconectar()
                    }
                    Boton {
                        width: menu.ancho
                        texto: "Salir"
                        onTocado: Qt.quit()
                    }
                }
            }

            // ---------- Códigos, módulos e información ----------
            Flickable {
                visible: app.pagina === "codigos" || app.pagina === "modulos" || app.pagina === "informacion"
                anchors.fill: parent
                contentWidth: width
                contentHeight: filas.height
                Column {
                    id: filas
                    width: parent.width
                    spacing: app.fs * 0.5
                    Repeater {
                        model: app.resultado
                        Rectangle {
                            id: fila
                            required property var modelData
                            width: filas.width
                            height: contenido.height + app.fs
                            color: "black"
                            border.color: "white"
                            border.width: 1
                            radius: app.fs * 0.3
                            Accessible.role: Accessible.StaticText
                            Accessible.name: modelData.titulo + ". " + modelData.texto
                            Column {
                                id: contenido
                                x: app.fs * 0.5
                                y: app.fs * 0.5
                                width: parent.width - app.fs
                                Texto { text: fila.modelData.titulo; font.pixelSize: app.fs * 1.2; Accessible.ignored: true }
                                Texto { text: fila.modelData.texto; Accessible.ignored: true }
                            }
                        }
                    }
                }
            }

            // ---------- Datos en vivo ----------
            GridView {
                id: vivo
                visible: app.pagina === "vivo"
                anchors.fill: parent
                model: datos
                cellWidth: width / (app.ancha ? 3 : 2)
                cellHeight: app.fs * 5.4
                delegate: Item {
                    id: celda
                    required property string nombre
                    required property string unidad
                    required property string valor
                    width: vivo.cellWidth
                    height: vivo.cellHeight
                    Accessible.role: Accessible.StaticText
                    Accessible.name: nombre + ": " + valor + " " + unidad
                    Rectangle {
                        anchors.fill: parent
                        anchors.margins: app.fs * 0.15
                        color: "black"
                        border.color: "white"
                        border.width: 1
                        radius: app.fs * 0.3
                        Texto {
                            x: app.fs * 0.3
                            y: app.fs * 0.2
                            width: parent.width - app.fs * 0.6
                            height: app.fs * 2.4
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                            fontSizeMode: Text.Fit
                            minimumPixelSize: 10
                            font.pixelSize: app.fs * 0.9
                            text: celda.nombre
                            Accessible.ignored: true
                        }
                        Texto {
                            x: app.fs * 0.3
                            y: app.fs * 2.6
                            width: parent.width - app.fs * 0.6
                            height: app.fs * 2.3
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                            fontSizeMode: Text.HorizontalFit
                            wrapMode: Text.NoWrap
                            minimumPixelSize: 10
                            font.pixelSize: app.fs * 1.8
                            text: celda.valor + (celda.unidad === "" || celda.valor === "sin dato" ? "" : " " + celda.unidad)
                            Accessible.ignored: true
                        }
                    }
                }
            }

            // ---------- Registro ----------
            Flickable {
                visible: app.pagina === "registro"
                onVisibleChanged: if (visible) contentY = Math.max(0, contentHeight - height)
                anchors.fill: parent
                contentWidth: width
                contentHeight: textoRegistro.height
                Texto {
                    id: textoRegistro
                    font.pixelSize: app.fs * 0.8
                    text: app.pagina === "registro" ? app.registro : ""
                }
            }
        }
    }
}
