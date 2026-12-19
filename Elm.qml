import QtQuick
import QtCore
import "Obd.js" as Obd
import "Conocidos.js" as Conocidos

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
    property string pagina: "inicio"     // inicio, codigos, vivo, modulos, informacion, registro, bloques, datos
    property string origen: "inicio"     // adónde se vuelve desde bloques y datos
    property var renglones: []           // el registro, los últimos 400 renglones
    property string registro: ""         // lo mismo en un texto, armado solo para mostrarlo
    property var resultado: []           // filas {titulo, texto} de codigos, modulos e informacion
    property bool vw: false
    property string vin: ""
    property var modulos: []             // los encontrados: no hace falta buscarlos otra vez
    property var pendiente: null         // módulo que se tocó mientras se buscaban otros
    property var modulo: null            // el que se está viendo en bloques o datos
    property var vista: ({ desde: 1 })   // la lee Obd.js mientras pide los bloques
    property int bloque: 1
    property bool buscando: false        // en datos: buscando números nuevos o leyendo los encontrados
    property bool cambiar: false         // pasar de una cosa a la otra cuando termine la lectura en marcha
    property int mostrar: 0              // en datos: 0 todos, 1 los que cambian, 2 los que tienen nombre
    property string nombrando: ""        // dato al que se le está poniendo nombre
    property int pasoDatos: 0
    property int probados: 0             // cuántos conocidos tenía la app cuando se probaron en este módulo
    property var filaDato: ({})          // número de dato -> fila en valores

    Settings {
        id: cfg
        category: "nico_elm327"
        property string aparato: ""
        // Para saber qué pasó si se cierra de golpe: la lectura en marcha y los últimos renglones
        property string enMarcha: ""
        property string ultimos: ""
        property string nombres: "{}"        // por número de pieza: {dato: nombre puesto a mano}
        property string datosModulos: "{}"   // por número de pieza: {paso, n: [datos encontrados], c: conocidos probados}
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
            vw = Obd.esVw(sesion.vin)
            if (sesion.vin !== vin) modulos = []         // es otro auto
            vin = sesion.vin
            avisarAuto()
        })
    }
    function seCerro(error) {
        anotar("Conexión cerrada. " + (motivo !== "" ? motivo : error))
        sesion = null
        pendiente = null
        cambiar = false
        conectado = false
        hayAuto = false
        ocupada = false
        cfg.enMarcha = ""
        if (nombrando !== "") cerrarNombre()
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
            function agregar(p, d) {
                fila[p] = datos.count
                datos.append({ nombre: d.nombre, unidad: d.unidad, valor: "..." })
            }
            Obd.calculadosDe(pids).forEach(function (c) { agregar(c.id, c) })
            pids.forEach(function (p) { agregar(p, Obd.datoDe(p)) })
            avisar("Datos en vivo: " + datos.count)
            tarea("datos en vivo", function (fin) {
                this.enVivo(pids, function (p, texto) { datos.setProperty(fila[p], "valor", texto) }, fin)
            }, function (bien) { if (!bien) avisar("El auto dejó de contestar. Revisá el contacto.") })
        })
    }
    function verModulos() {
        pagina = "modulos"
        resultado = []
        if (modulos.length === 0) { buscarModulos(); return }
        modulos.forEach(agregarModulo)
        avisar("Módulos encontrados: " + modulos.length)
    }
    function agregarModulo(m) {
        const codigos = m.tp ? "Usa el protocolo anterior de VW"
                      : m.direccion === "7E0" && !m.leyoCodigos ? "Sus códigos y datos están en el inicio"
                      : !m.leyoCodigos ? "No entrega sus códigos por este medio"
                      : m.codigos.length === 0 ? "Sin códigos" : "Códigos: " + m.codigos.length
        let filas = [{ titulo: m.nombre + " (" + m.direccion + ")", texto: m.datos.concat([codigos]).join("\n"),
                       // Al airbag no se le prueban números al azar
                       modulo: m.tp || (m.pieza !== "" && m.direccion !== "715") ? m : null }]
        m.codigos.forEach(function (c) { filas.push({ titulo: c.codigo, texto: c.texto }) })
        resultado = resultado.concat(filas)
    }
    function sumarModulo(m) {
        modulos = modulos.concat([m])
        if (pagina === "modulos") agregarModulo(m)
    }
    function buscarModulos() {
        modulos = []
        resultado = []
        tarea("módulos", function (fin) { this.buscarModulos(app.sumarModulo, fin) }, function (n) {
            terminoBusqueda(n < 0 ? "Esta búsqueda es solo para autos con CAN de 11 bits" : "Módulos que contestaron: " + n)
        })
    }
    function buscarAnteriores() {
        let vistos = {}
        modulos = modulos.filter(function (m) { return !m.tp })
        resultado = []
        modulos.forEach(agregarModulo)
        modulos.forEach(function (m) { if (m.numero) vistos[m.numero] = true })
        tarea("gateway", function (fin) { this.buscarAnteriores(vistos, app.sumarModulo, fin) }, function (n) {
            terminoBusqueda(n < 0 ? "El gateway no contestó. Copiá el Registro." : "Módulos anteriores: " + n)
        })
    }
    function terminoBusqueda(mensaje) {
        hayAuto = sesion.hayAuto
        const m = pendiente
        pendiente = null
        if (pagina !== "modulos") avisarAuto()
        else if (m) verModulo(m)
        else avisar(mensaje)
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

    // ---------- Datos de un módulo ----------
    // Después de hablar con un módulo hay que dejar el adaptador listo para lo demás
    function restaurar(mensaje) {
        if (!sesion) return
        tarea("restaurar", sesion.restaurar, function (hay) {
            const m = pendiente
            hayAuto = hay
            cambiar = false
            pendiente = null
            if (m && pagina === "modulos") verModulo(m)
            else if (mensaje !== "") avisar(mensaje)
            else avisarAuto()
        })
    }
    function verModulo(m) {
        if (ocupada) {                   // cortar la búsqueda y entrar apenas termine
            pendiente = m
            sesion.cortar = true
            avisar("Entrando a " + m.nombre + "...")
            return
        }
        origen = pagina
        modulo = m
        if (m.tp) verBloques()
        else verDatos()
    }

    // Módulos anteriores, por TP 2.0: 4 bloques a la vez
    function verBloques() {
        pagina = "bloques"
        irABloque(1)
        tarea("bloques de " + modulo.nombre, function (fin) {
            this.verBloques(app.modulo.tp, app.vista, function (n, valores) {
                const i = n - app.bloque
                if (i < 0 || i > 3) return
                app.estado = app.modulo.nombre
                bloques.setProperty(i, "texto", valores.length ? valores.join("\n") : "No existe")
            }, fin)
        }, function (bien) {
            restaurar(bien ? "" : "No se pudo leer el módulo. Copiá el Registro.")
        })
    }
    function irABloque(n) {
        bloque = Math.max(1, Math.min(252, n))
        vista.desde = bloque
        bloques.clear()
        for (let i = 0; i < 4; i++) bloques.append({ titulo: "Bloque " + ("00" + (bloque + i)).slice(-3), texto: "..." })
    }

    // Módulos modernos: se buscan los datos que tiene y después se leen una y otra vez
    function leerGuardados() {
        try { return JSON.parse(cfg.datosModulos) } catch (e) { return {} }
    }
    function guardarDatos() {
        let g = leerGuardados()
        g[modulo.pieza] = { paso: pasoDatos, n: Object.keys(filaDato), c: probados }
        cfg.datosModulos = JSON.stringify(g)
    }
    function verDatos() {
        pagina = "datos"
        nombrando = ""
        cargarDatos()
        const conocidos = Conocidos.numeros(modulo.direccion)
        if (probados === conocidos.length) { leerDatos(valores.count === 0); return }
        // Primero los que ya se sabe qué son, así aparecen enseguida
        estado = modulo.nombre + ": probando los datos conocidos..."
        buscando = true
        const m = modulo
        tarea("datos conocidos de " + m.nombre, function (fin) {
            this.probarDatos({ dir: m.direccion, responde: m.responde }, conocidos, function (n, d) { app.llegoDato(n, d) }, fin)
        }, function () {
            if (!sesion.cortar) probados = conocidos.length
            guardarDatos()
            if (pagina !== "datos") { restaurar(""); return }
            cargarDatos()
            leerDatos(valores.count === 0)
        })
    }
    // Los que tienen nombre van primero
    function cargarDatos() {
        const g = leerGuardados()[modulo.pieza] || { paso: 0, n: [] }
        const orden = Conocidos.numeros(modulo.direccion)
        pasoDatos = g.paso
        probados = g.c || 0
        filaDato = {}
        valores.clear()
        function puesto(n) { const i = orden.indexOf(n); return i >= 0 ? i : nombreDe(n) !== "" ? 1000 : 2000 }
        const lista = g.n.map(function (n, i) { return { n: n, p: puesto(n) * 100000 + i } })
        lista.sort(function (a, b) { return a.p - b.p })
        lista.forEach(function (x) { ponerDato(x.n, "...") })
        mostrar = lista.length > 0 && lista[0].p < 200000000 ? 2 : 0
    }
    function llegoDato(n, d) { ponerDato(n, Conocidos.texto(modulo.direccion, n, d) || Obd.mostrarBytes(d)) }
    function datosALeer() {
        const todos = Object.keys(filaDato)
        if (mostrar !== 2) return todos
        const conNombre = todos.filter(function (n) { return valores.get(filaDato[n]).nombre !== "" })
        return conNombre.length ? conNombre : todos
    }
    function leerNombres() {
        try { return JSON.parse(cfg.nombres) } catch (e) { return {} }
    }
    function nombreDe(n) { return (leerNombres()[modulo.pieza] || {})[n] || Conocidos.nombre(modulo.direccion, n) }
    function nombrar(n) {
        nombrando = n
        entradaNombre.text = nombreDe(n)
        entradaNombre.forceActiveFocus()
    }
    function guardarNombre() {
        let g = leerNombres()
        const n = nombrando, t = entradaNombre.text.trim()
        if (!g[modulo.pieza]) g[modulo.pieza] = {}
        if (t === "") delete g[modulo.pieza][n]
        else g[modulo.pieza][n] = t
        cfg.nombres = JSON.stringify(g)
        valores.setProperty(filaDato[n], "nombre", nombreDe(n))
        cerrarNombre()
    }
    function cerrarNombre() {
        nombrando = ""
        Qt.inputMethod.hide()
        app.forceActiveFocus()
    }
    function ponerDato(n, texto) {
        const i = filaDato[n]
        if (i === undefined) {
            filaDato[n] = valores.count
            valores.append({ numero: n, texto: texto, cambio: false, nombre: nombreDe(n) })
            return
        }
        const antes = valores.get(i).texto
        if (antes === texto) return
        valores.setProperty(i, "texto", texto)
        if (antes !== "..." && !buscando) valores.setProperty(i, "cambio", true)
    }
    function leerDatos(buscar) {
        const m = modulo
        const q = { dir: m.direccion, responde: m.responde }
        buscando = buscar
        cambiar = false
        if (buscar) mostrar = 0
        estado = m.nombre + ": datos " + valores.count
        tarea((buscar ? "buscar datos de " : "datos de ") + m.nombre, function (fin) {
            if (buscar) this.buscarDatos(q, app.pasoDatos, app.llegoDato, app.avanzar, fin)
            else this.verDatos(q, app.datosALeer, app.llegoDato, fin)
        }, function (r) {
            const mudo = r === -1 || r === false
            guardarDatos()
            if (mudo) restaurar("El módulo dejó de contestar")
            else if (pagina !== "datos") restaurar("")
            else if (cambiar || buscar) leerDatos(!buscar)     // terminó todo o se tocó el botón
            else restaurar("")
        })
    }
    function avanzar(paso) {
        if (paso >> 8 !== pasoDatos >> 8) { pasoDatos = paso; guardarDatos() }
        pasoDatos = paso
        if (paso % 10 === 0)
            estado = "Buscando: " + (paso * 100 / Obd.TOTAL_DATOS).toFixed(1).replace(".", ",") + " %. Datos: " + valores.count
    }
    function alternar() {
        if (!sesion) return
        if (ocupada) { cambiar = true; sesion.cortar = true }
        else leerDatos(!buscando)
    }

    function volver() {
        if (nombrando !== "") { cerrarNombre(); return true }
        if (pagina === "inicio") return false
        if (sesion) sesion.cortar = true
        pendiente = null
        const deModulo = pagina === "bloques" || pagina === "datos"
        pagina = deModulo ? origen : "inicio"
        if (conectado && !deModulo) avisarAuto()
        return true
    }
    function copiar() {
        let lineas = []
        const m = pagina === "bloques" ? bloques : valores
        for (let i = 0; i < m.count; i++) {
            const f = m.get(i)
            lineas.push((f.titulo || f.numero) + (f.nombre ? " [" + f.nombre + "]" : "") + ": " + f.texto.replace(/\n/g, ", ") + (f.cambio ? " (cambió)" : ""))
        }
        const texto = pagina === "registro" ? registro
                    : pagina === "bloques" || pagina === "datos" ? modulo.nombre + " " + modulo.pieza + "\n" + lineas.join("\n")
                    : resultado.map(function (f) { return f.titulo + ": " + f.texto.replace(/\n/g, ", ") }).join("\n")
        clipboard.setText(texto)
        avisar("Copiado")
    }

    Keys.onPressed: function (event) {
        if ((event.key === Qt.Key_Back || event.key === Qt.Key_Escape) && volver()) event.accepted = true
    }

    ListModel { id: datos }
    ListModel { id: bloques }
    ListModel { id: valores }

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
                visible: app.pagina === "registro" || (app.pagina !== "inicio" && app.pagina !== "vivo" && (app.resultado.length > 0 || app.pagina === "bloques" || app.pagina === "datos"))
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
                        visible: app.conectado && app.vw
                        enabled: app.hayAuto && !app.ocupada
                        width: menu.ancho
                        texto: "Motor: bloques de medición"
                        onTocado: app.verModulo({ nombre: "Motor", tp: "01", pieza: "" })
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
                            Column {
                                id: contenido
                                x: app.fs * 0.5
                                y: app.fs * 0.5
                                width: parent.width - app.fs
                                spacing: app.fs * 0.2
                                Texto { text: fila.modelData.titulo; font.pixelSize: app.fs * 1.2 }
                                Texto { text: fila.modelData.texto }
                                Boton {
                                    visible: !!fila.modelData.modulo
                                    enabled: app.conectado && app.pendiente === null
                                    width: parent.width
                                    texto: "Datos en vivo"
                                    Accessible.name: "Datos en vivo de " + fila.modelData.titulo
                                    onTocado: app.verModulo(fila.modelData.modulo)
                                }
                            }
                        }
                    }
                    Boton {
                        visible: app.pagina === "modulos" && app.vw && !app.ocupada
                        width: parent.width
                        texto: "Buscar módulos anteriores (TP 2.0)"
                        onTocado: app.buscarAnteriores()
                    }
                    Boton {
                        visible: app.pagina === "modulos" && !app.ocupada
                        width: parent.width
                        texto: "Buscar todos de nuevo"
                        onTocado: app.buscarModulos()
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

            // ---------- Bloques de medición ----------
            Item {
                visible: app.pagina === "bloques"
                anchors.fill: parent
                Row {
                    id: saltos
                    anchors.bottom: parent.bottom
                    width: parent.width
                    spacing: app.fs * 0.4
                    Repeater {
                        model: [-20, -4, 4, 20]
                        Boton {
                            required property int modelData
                            width: (saltos.width - saltos.spacing * 3) / 4
                            texto: (modelData > 0 ? "+" : "") + modelData
                            Accessible.name: (modelData > 0 ? "Avanzar " : "Retroceder ") + Math.abs(modelData) + " bloques"
                            onTocado: app.irABloque(app.bloque + modelData)
                        }
                    }
                }
                Flickable {
                    anchors { left: parent.left; right: parent.right; top: parent.top; bottom: saltos.top; bottomMargin: app.fs * 0.4 }
                    contentWidth: width
                    contentHeight: grillaBloques.height
                    clip: true
                    Grid {
                        id: grillaBloques
                        width: parent.width
                        columns: 2
                        spacing: app.fs * 0.4
                        Repeater {
                            model: bloques
                            Rectangle {
                                id: cuadro
                                required property string titulo
                                required property string texto
                                width: (grillaBloques.width - grillaBloques.spacing) / 2
                                height: Math.max(app.fs * 9, textoBloque.height + app.fs)
                                color: "black"
                                border.color: "white"
                                border.width: 1
                                radius: app.fs * 0.3
                                Column {
                                    id: textoBloque
                                    x: app.fs * 0.4
                                    y: app.fs * 0.4
                                    width: parent.width - app.fs * 0.8
                                    Texto { text: cuadro.titulo }
                                    Texto { text: cuadro.texto; font.pixelSize: app.fs * 1.2 }
                                }
                            }
                        }
                    }
                }
            }

            // ---------- Datos de un módulo ----------
            Item {
                visible: app.pagina === "datos"
                anchors.fill: parent
                Row {
                    id: botonesDatos
                    anchors.bottom: parent.bottom
                    width: parent.width
                    spacing: app.fs * 0.4
                    Boton {
                        width: (parent.width - parent.spacing) / 2
                        enabled: app.conectado && !app.cambiar
                        texto: app.buscando ? "Ver en vivo" : "Buscar más"
                        onTocado: app.alternar()
                    }
                    Boton {
                        width: (parent.width - parent.spacing) / 2
                        texto: ["Viendo: todos", "Viendo: los que cambian", "Viendo: con nombre"][app.mostrar]
                        onTocado: app.mostrar = (app.mostrar + 1) % 3
                    }
                }
                ListView {
                    anchors { left: parent.left; right: parent.right; top: parent.top; bottom: botonesDatos.top; bottomMargin: app.fs * 0.4 }
                    clip: true
                    model: valores
                    // Los que cambiaron quedan en blanco con letra negra
                    delegate: Item {
                        id: filaValor
                        required property string numero
                        required property string texto
                        required property bool cambio
                        required property string nombre
                        readonly property bool mostrar: app.mostrar === 0 || (app.mostrar === 1 ? cambio : nombre !== "")
                        width: ListView.view.width
                        height: mostrar ? textoValor.height + app.fs * 0.8 : 0
                        visible: mostrar
                        Rectangle {
                            anchors.fill: parent
                            anchors.bottomMargin: app.fs * 0.2
                            color: filaValor.cambio ? "white" : "black"
                            border.color: "white"
                            border.width: 1
                            radius: app.fs * 0.2
                            Texto {
                                id: textoValor
                                x: app.fs * 0.4
                                y: app.fs * 0.3
                                width: parent.width - app.fs * 0.8
                                color: filaValor.cambio ? "black" : "white"
                                text: (filaValor.nombre !== "" ? filaValor.nombre + " (" + filaValor.numero + "): " : filaValor.numero + ": ") + filaValor.texto
                                Accessible.role: Accessible.Button
                                Accessible.description: "Ponerle nombre"
                                Accessible.onPressAction: app.nombrar(filaValor.numero)
                            }
                            MouseArea {
                                anchors.fill: parent
                                onClicked: app.nombrar(filaValor.numero)
                            }
                        }
                    }
                }
            }

            // Ponerle nombre a un dato. Va arriba para que no lo tape el teclado
            Rectangle {
                visible: app.nombrando !== ""
                anchors.fill: parent
                color: "black"
                MouseArea { anchors.fill: parent }
                Column {
                    width: parent.width
                    spacing: app.fs * 0.5
                    Texto { text: "¿Qué es el dato " + app.nombrando + "?" }
                    Rectangle {
                        width: parent.width
                        height: app.fs * 2.6
                        color: "black"
                        border.color: "white"
                        border.width: 2
                        TextInput {
                            id: entradaNombre
                            anchors.fill: parent
                            anchors.margins: app.fs * 0.5
                            verticalAlignment: TextInput.AlignVCenter
                            color: "white"
                            font.pixelSize: app.fs
                            font.bold: true
                            clip: true
                            onAccepted: app.guardarNombre()
                            Accessible.role: Accessible.EditableText
                            Accessible.name: "Nombre del dato"
                        }
                    }
                    Row {
                        width: parent.width
                        spacing: app.fs * 0.4
                        Boton { width: (parent.width - parent.spacing) / 2; texto: "Guardar"; onTocado: app.guardarNombre() }
                        Boton { width: (parent.width - parent.spacing) / 2; texto: "Cancelar"; onTocado: app.cerrarNombre() }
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
