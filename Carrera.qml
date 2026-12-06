import QtQuick
import QtQuick3D

// Carrera de 5 caballos. Pista recta con largada (z = 0) y llegada (z = largo).
// Cada caballo cambia de velocidad al azar durante la carrera y tiene un remate final
// propio, así que el ganador sale aleatorio. Antes de largar se puede elegir un caballo.
// Apuestas desde cualquier navegador de la red: la app levanta un servidor HTTP (Runik,
// import runik.ServidorHttp) que sirve web/index.html y responde /api/estado y /api/apostar.

Item {
    id: r
    anchors.fill: parent
    property real fs: 20

    // ---------- Datos de la carrera ----------
    readonly property real largo: 3000          // unidades de pista (1000 m)
    readonly property real metrosPorUnidad: 1 / 3
    readonly property real velBase: 195         // unidades por segundo (150 * 1.3)
    readonly property var nombres: ["Alazán", "Zaino", "Tordillo", "Moro", "Bayo"]
    readonly property var colores: ["#c8662a", "#6a3a22", "#d8d8d8", "#30343c", "#e0b060"]

    property string estado: "eligiendo"         // eligiendo, cuenta, carrera, fin
    property int elegido: 0                     // 0 = ninguno, 1..5
    property int cuenta: 3
    property var zs: [-50, -50, -50, -50, -50]  // posición del centro de cada caballo (la nariz está en z + 50)
    property var vs: [0, 0, 0, 0, 0]
    property var fases: [0, 1.3, 2.6, 3.9, 5.2]
    property var orden: []                      // índices en orden de llegada
    property string ranking: ""
    property var posiciones: [1, 2, 3, 4, 5]

    // ---------- Apuestas (fichas, mientras la app esté abierta) ----------
    property var jugadores: ({})                // nombre -> fichas
    property var apuestas: []                   // {nombre, caballo, monto}
    property var resultados: ({})               // nombre -> {gano, cambio}
    readonly property var montosValidos: [10, 20, 50, 100]
    property var vistos: ({})                   // nombre -> última consulta (ms), sin avisar cambios
    property var enLinea: []                    // nombres con la página abierta (consultaron hace < 4 s)
    readonly property var faltanApostar: enLinea.filter(n => !apuestas.some(a => a.nombre === n))
    readonly property bool puedeLargar: faltanApostar.length === 0
    property var http: null
    property string urlApuestas: ""
    property string errorHttp: ""
    property real metrosFaltan: 1000

    // internos (no hace falta que avisen cambios)
    property var objetivo: [0, 0, 0, 0, 0]
    property var cambio: [0, 0, 0, 0, 0]
    property var remate: [1, 1, 1, 1, 1]
    property var llego: [false, false, false, false, false]

    // cámara
    property real camZ: 0
    readonly property real camMin: width < height ? 340 : 440
    property real camDist: camMin

    function carril(i) { return -105 + 52.5 * i }   // el 1 es el más cercano a la cámara

    // ---------- Voz (si Runik tiene Qt Text to Speech) ----------
    property var voz: null
    Component.onCompleted: {
        try { voz = Qt.createQmlObject('import QtTextToSpeech; TextToSpeech { }', r, "voz") } catch (e) { voz = null }
        iniciarServidor()
    }

    // ---------- Servidor HTTP de apuestas ----------
    function iniciarServidor() {
        try {
            http = Qt.createQmlObject('import runik.ServidorHttp 1.0; ServidorHttp { puerto: 8080 }', r, "http")
        } catch (e) {
            http = null
            errorHttp = "Este Runik no tiene servidor HTTP: actualizá el APK"
            return
        }
        let web = Qt.resolvedUrl("web/").toString()
        if (web.startsWith("file:") || web.startsWith("qrc:")) {
            http.carpeta = web
        } else {
            // la app se está cargando desde la red: bajar la página y servirla desde memoria
            let x = new XMLHttpRequest()
            x.onreadystatechange = function() {
                if (x.readyState === XMLHttpRequest.DONE && x.status === 200)
                    http.ponerArchivo("/index.html", x.responseText, "text/html; charset=utf-8")
            }
            x.open("GET", web + "index.html")
            x.send()
        }
        http.manejador = function(p) { return r.api(p) }
        if (http.escuchar()) {
            urlApuestas = http.direcciones.length > 0 ? http.direcciones[0] : "http://IP-del-celular:8080"
        } else {
            errorHttp = http.error
        }
    }

    function fichasDe(nombre) {
        if (jugadores[nombre] === undefined) return 100
        return jugadores[nombre]
    }

    Timer {
        // cada segundo: quién sigue con la página abierta
        interval: 1000; repeat: true; running: true
        onTriggered: r.revisarEnLinea()
    }
    function revisarEnLinea() {
        let ahora = Date.now(), l = []
        for (const n in vistos) { if (ahora - vistos[n] < 4000) l.push(n); else delete vistos[n] }
        l.sort()
        if (JSON.stringify(l) !== JSON.stringify(enLinea)) enLinea = l
    }

    function api(p) {
        if (p.ruta === "/api/estado") {
            let n = (p.consulta.nombre || "").trim().substring(0, 20)
            if (n !== "") {
                let nuevo = vistos[n] === undefined
                vistos[n] = Date.now()
                if (nuevo) revisarEnLinea()
            }
            let yo = {}
            if (n !== "") {
                yo.fichas = fichasDe(n)
                yo.apuesta = apuestas.find(a => a.nombre === n) || null
                yo.resultado = resultados[n] || null
            }
            let cab = []
            for (let i = 0; i < 5; i++) cab.push({ numero: i + 1, nombre: nombres[i], color: colores[i] })
            return { cuerpo: {
                estado: estado, cuenta: cuenta, faltan: Math.round(metrosFaltan),
                posiciones: posiciones, orden: orden.map(i => i + 1),
                ganador: orden.length > 0 ? orden[0] + 1 : 0,
                caballos: cab, apuestas: apuestas, yo: yo,
                enLinea: enLinea, faltanApostar: faltanApostar
            } }
        }
        if (p.ruta === "/api/apostar" && p.metodo === "POST") {
            let d = p.json || {}
            let n = String(d.nombre || "").trim().substring(0, 20)
            let c = parseInt(d.caballo), m = parseInt(d.monto)
            if (estado !== "eligiendo") return { cuerpo: { ok: false, mensaje: "Las apuestas están cerradas." } }
            if (n === "") return { estado: 400, cuerpo: { ok: false, mensaje: "Falta el nombre." } }
            if (!(c >= 1 && c <= 5)) return { estado: 400, cuerpo: { ok: false, mensaje: "Caballo inválido." } }
            if (montosValidos.indexOf(m) < 0) return { estado: 400, cuerpo: { ok: false, mensaje: "Monto inválido." } }
            let j = Object.assign({}, jugadores)
            if (j[n] === undefined || j[n] < 10) j[n] = 100          // empieza (o vuelve a empezar) con 100
            if (m > j[n]) return { cuerpo: { ok: false, mensaje: "No te alcanzan las fichas (tenés " + j[n] + ")." } }
            jugadores = j
            vistos[n] = Date.now()
            let nueva = apuestas.filter(a => a.nombre !== n)
            nueva.push({ nombre: n, caballo: c, monto: m })
            apuestas = nueva
            decir(n + " apostó " + m + " al " + c)
            return { cuerpo: { ok: true, mensaje: "Apostaste " + m + " fichas al " + c + " " + nombres[c - 1] + ".", fichas: j[n] } }
        }
        if (p.ruta.startsWith("/api/")) return { estado: 404, cuerpo: { ok: false, mensaje: "Ruta desconocida" } }
        return undefined      // archivos de web/
    }

    function liquidar() {
        if (orden.length === 0) return
        let j = Object.assign({}, jugadores), res = {}
        for (const a of apuestas) {
            let gano = (a.caballo - 1) === orden[0]
            let cambio = gano ? a.monto * 4 : -a.monto      // cobra 5 veces lo apostado
            j[a.nombre] = fichasDe(a.nombre) + cambio
            res[a.nombre] = { gano: gano, cambio: cambio }
        }
        jugadores = j
        resultados = res
    }
    function decir(t) { if (voz) { try { voz.say(t) } catch (e) {} } }

    // ---------- Flujo del juego ----------
    function reiniciar() {
        zs = [-50, -50, -50, -50, -50]
        vs = [0, 0, 0, 0, 0]
        orden = []
        posiciones = [1, 2, 3, 4, 5]
        apuestas = []
        resultados = ({})
        llego = [false, false, false, false, false]
        ranking = ""
        metrosFaltan = largo * metrosPorUnidad
        camZ = 0; camDist = camMin
        estado = "eligiendo"
    }
    function largar() {
        if (!puedeLargar) {
            decir("Falta que apueste " + faltanApostar.join(", "))
            return
        }
        for (let i = 0; i < 5; i++) {
            objetivo[i] = velBase * (0.85 + 0.3 * Math.random())
            cambio[i] = 0.3 + Math.random()
            remate[i] = 0.92 + 0.25 * Math.random()
        }
        cuenta = 3
        estado = "cuenta"
        decir("3")
        reloj.restart()
    }
    Timer {
        id: reloj
        interval: 1000
        repeat: true
        onTriggered: {
            r.cuenta--
            if (r.cuenta > 0) { r.decir(String(r.cuenta)) }
            else { stop(); r.estado = "carrera"; r.decir("¡Largaron!") }
        }
    }

    function paso(dt) {
        let z = zs.slice(), v = vs.slice(), f = fases.slice()
        let o = orden
        for (let i = 0; i < 5; i++) {
            let meta
            if (!llego[i]) {
                cambio[i] -= dt
                if (cambio[i] <= 0) {
                    objetivo[i] = velBase * (0.82 + 0.36 * Math.random())
                    cambio[i] = 0.5 + Math.random()
                }
                meta = objetivo[i] * ((z[i] + 50) > largo * 0.7 ? remate[i] : 1)
            } else {
                meta = 0
            }
            v[i] += (meta - v[i]) * Math.min(1, dt * (llego[i] ? 0.8 : 1.2))
            z[i] += v[i] * dt
            f[i] += dt * (v[i] / velBase) * 2 * Math.PI * 2.08   // 1.6 trancos/s * 1.3
            if (!llego[i] && z[i] + 50 >= largo) {
                llego[i] = true
                o = o.concat([i])
                if (o.length === 1) decir("¡Ganó el número " + (i + 1) + ", " + nombres[i] + "!")
            }
        }
        zs = z; vs = v; fases = f
        if (o.length !== orden.length) orden = o

        // posiciones en vivo
        let idx = [0, 1, 2, 3, 4]
        let llegados = orden
        idx.sort(function(a, b) {
            let la = llegados.indexOf(a), lb = llegados.indexOf(b)
            if (la >= 0 && lb >= 0) return la - lb
            if (la >= 0) return -1
            if (lb >= 0) return 1
            return z[b] - z[a]
        })
        let txt = []
        for (let k = 0; k < 5; k++) txt.push((k + 1) + "º " + (idx[k] + 1))
        ranking = txt.join("  ")
        posiciones = idx.map(i => i + 1)
        let punta = Math.max.apply(null, z) + 50
        metrosFaltan = Math.max(0, (largo - punta) * metrosPorUnidad)

        // cámara: sigue al grupo y se aleja si se estiran
        let mx = Math.max.apply(null, z), mn = Math.min.apply(null, z)
        let centro = Math.min(largo, (mx + mn) / 2)
        let separacion = mx - mn
        camZ += (centro - camZ) * Math.min(1, dt * 2)
        camDist += (Math.max(camMin, separacion * 1.0 + 300) - camDist) * Math.min(1, dt * 1.5)

        // fin: todos llegaron y frenaron bastante
        if (orden.length === 5 && Math.max.apply(null, v) < 25) estado = "fin"
    }

    FrameAnimation {
        running: r.estado === "carrera"
        onTriggered: r.paso(Math.min(frameTime, 0.05))
    }

    // ---------- Escena 3D ----------
    View3D {
        anchors.fill: parent
        camera: camara

        environment: SceneEnvironment {
            clearColor: "#0a1020"
            backgroundMode: SceneEnvironment.Color
            antialiasingMode: SceneEnvironment.MSAA
            antialiasingQuality: SceneEnvironment.Medium
        }

        // Cámara única en perspectiva: de costado, alta y un poco adelante del grupo.
        Node {
            position: Qt.vector3d(0, 25, r.camZ)
            PerspectiveCamera {
                id: camara
                // dirección desde el grupo hacia la cámara: (-260, 200, 80) normalizada = (-0.7701, 0.5924, 0.2369)
                position: Qt.vector3d(-0.7701 * r.camDist, 0.5924 * r.camDist, 0.2369 * r.camDist)
                eulerRotation.y: -72.9
                eulerRotation.x: -36.3
                fieldOfViewOrientation: r.width < r.height ? PerspectiveCamera.Horizontal : PerspectiveCamera.Vertical
                fieldOfView: r.width < r.height ? 62 : 45
                clipNear: 5
                clipFar: 6000
            }
        }

        DirectionalLight { eulerRotation.x: -45; eulerRotation.y: -60; brightness: 1.1 }
        DirectionalLight { eulerRotation.x: -25; eulerRotation.y: 120; brightness: 0.45 }
        DirectionalLight { eulerRotation.x: 60; brightness: 0.15 }

        // pasto
        Model {
            source: "#Rectangle"; eulerRotation.x: -90; y: -0.5; z: r.largo / 2
            scale: Qt.vector3d(30, (r.largo + 3000) / 100, 1)
            materials: PrincipledMaterial { baseColor: "#2f6a2a"; roughness: 1 }
        }
        // pista de tierra
        Model {
            source: "#Rectangle"; eulerRotation.x: -90; y: 0; z: r.largo / 2
            scale: Qt.vector3d(3.3, (r.largo + 800) / 100, 1)
            materials: PrincipledMaterial { baseColor: "#6b4a2c"; roughness: 1 }
        }
        // líneas de los carriles
        Repeater3D {
            model: 6
            delegate: Model {
                required property int index
                source: "#Rectangle"; eulerRotation.x: -90; y: 0.3; z: r.largo / 2
                x: -131.25 + 52.5 * index
                scale: Qt.vector3d(0.012, r.largo / 100, 1)
                materials: PrincipledMaterial { baseColor: "#c8b89a"; roughness: 1 }
            }
        }
        // barandas blancas
        Repeater3D {
            model: 2
            delegate: Model {
                required property int index
                source: "#Cube"
                x: index === 0 ? -168 : 168; y: 22; z: r.largo / 2
                scale: Qt.vector3d(0.02, 0.025, (r.largo + 800) / 100)
                materials: PrincipledMaterial { baseColor: "white"; roughness: 0.5 }
            }
        }
        // postes de las barandas
        Repeater3D {
            model: Math.floor((r.largo + 800) / 150) * 2
            delegate: Model {
                required property int index
                source: "#Cube"
                x: index % 2 === 0 ? -168 : 168; y: 11
                z: -400 + Math.floor(index / 2) * 150
                scale: Qt.vector3d(0.025, 0.22, 0.025)
                materials: PrincipledMaterial { baseColor: "white"; roughness: 0.5 }
            }
        }
        // carteles de distancia cada 100 m (postes rojos)
        Repeater3D {
            model: 9
            delegate: Model {
                required property int index
                source: "#Cube"
                x: -182; y: 30; z: (index + 1) * 300
                scale: Qt.vector3d(0.06, 0.6, 0.06)
                materials: PrincipledMaterial { baseColor: "#d03030"; roughness: 0.6 }
            }
        }
        // línea de largada
        Model {
            source: "#Rectangle"; eulerRotation.x: -90; y: 0.4; z: 0
            scale: Qt.vector3d(2.625, 0.06, 1)
            materials: PrincipledMaterial { baseColor: "white"; roughness: 1 }
        }
        // línea de llegada a cuadros
        Repeater3D {
            model: 42
            delegate: Model {
                required property int index
                readonly property int col: index % 21
                readonly property int fila: Math.floor(index / 21)
                source: "#Rectangle"; eulerRotation.x: -90; y: 0.5
                x: -131.25 + 12.5 * col + 6.25
                z: r.largo - 3 + fila * 6
                scale: Qt.vector3d(0.125, 0.06, 1)
                materials: PrincipledMaterial { baseColor: (col + fila) % 2 === 0 ? "white" : "black"; roughness: 1 }
            }
        }
        // arco de llegada
        Model { source: "#Cube"; x: -168; y: 70; z: r.largo; scale: Qt.vector3d(0.06, 1.4, 0.06); materials: PrincipledMaterial { baseColor: "white" } }
        Model { source: "#Cube"; x: 168; y: 70; z: r.largo; scale: Qt.vector3d(0.06, 1.4, 0.06); materials: PrincipledMaterial { baseColor: "white" } }
        Model { source: "#Cube"; x: 0; y: 140; z: r.largo; scale: Qt.vector3d(3.45, 0.18, 0.06); materials: PrincipledMaterial { baseColor: "#d03030" } }

        // los 5 caballos
        Repeater3D {
            model: 5
            delegate: Caballo {
                required property int index
                numero: index + 1
                x: r.carril(index)
                z: r.zs[index]
                fase: r.fases[index]
                intensidad: Math.min(1, r.vs[index] / 143)
            }
        }
    }

    // ---------- Texto de arriba ----------
    Rectangle {
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.top: parent.top
        height: arriba.height + r.SafeArea.margins.top + r.fs
        color: "#c0000000"
        Column {
            id: arriba
            y: r.SafeArea.margins.top + r.fs * 0.5
            width: parent.width
            spacing: r.fs * 0.3
            Text {
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                color: "white"; font.bold: true
                font.pixelSize: r.estado === "cuenta" ? r.fs * 2.2 : r.fs * 1.2
                text: {
                    if (r.estado === "eligiendo") return "Elegí tu caballo y tocá Largar"
                    if (r.estado === "cuenta") return String(r.cuenta)
                    if (r.orden.length > 0) return "¡Ganó el " + (r.orden[0] + 1) + "!"
                    return "¡Largaron!  Faltan " + Math.round(r.metrosFaltan) + " m"
                }
                Accessible.role: Accessible.StaticText
                Accessible.name: text
            }
            Text {
                visible: r.estado === "eligiendo"
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WrapAnywhere
                color: r.errorHttp !== "" ? "#ffb080" : "#ffd040"
                font.bold: true; font.pixelSize: r.fs
                text: r.errorHttp !== "" ? r.errorHttp : ("Apuestas en el navegador:\n" + r.urlApuestas)
                Accessible.role: Accessible.StaticText
                Accessible.name: text
            }
            Text {
                visible: r.estado === "eligiendo" && r.apuestas.length > 0
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                color: "white"; font.bold: true; font.pixelSize: r.fs
                text: r.apuestas.map(a => a.nombre + " → " + a.caballo + " (" + a.monto + ")").join("   ")
                Accessible.role: Accessible.StaticText
                Accessible.name: "Apuestas: " + text
            }
            Text {
                visible: r.estado === "eligiendo" && r.faltanApostar.length > 0
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                color: "#ffb080"; font.bold: true; font.pixelSize: r.fs
                text: "Falta que apueste: " + r.faltanApostar.join(", ")
                Accessible.role: Accessible.StaticText
                Accessible.name: text
            }
            Text {
                visible: r.estado === "carrera"
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                color: "white"; font.bold: true; font.pixelSize: r.fs
                text: r.ranking
                Accessible.role: Accessible.StaticText
                Accessible.name: "Posiciones: " + text
            }
        }
    }

    // ---------- Panel de abajo: elegir caballo y largar ----------
    Rectangle {
        visible: r.estado === "eligiendo"
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        height: abajo.height + r.fs + r.SafeArea.margins.bottom
        color: "#d0000000"
        Column {
            id: abajo
            x: r.fs * 0.5; y: r.fs * 0.5
            width: parent.width - r.fs * 3.2
            spacing: r.fs * 0.5
            Flow {
                width: parent.width
                spacing: r.fs * 0.4
                Repeater {
                    model: 5
                    delegate: BotonG {
                        required property int index
                        texto: (index + 1) + " " + r.nombres[index]
                        nombre: "Caballo " + (index + 1) + ", " + r.nombres[index] + (r.elegido === index + 1 ? ", elegido" : "")
                        muestra: r.colores[index]
                        marcado: r.elegido === index + 1
                        onClick: r.elegido = (r.elegido === index + 1 ? 0 : index + 1)
                    }
                }
            }
            Row {
                spacing: r.fs * 0.5
                BotonG {
                    texto: "▶ Largar"
                    activo: r.puedeLargar
                    nombre: r.puedeLargar ? "Largar la carrera" : "Largar, no disponible: falta que apueste " + r.faltanApostar.join(", ")
                    onClick: r.largar()
                }
                BotonG { texto: "Salir"; onClick: Qt.quit() }
            }
        }
    }

    // ---------- Resultado ----------
    Rectangle {
        visible: r.estado === "fin"
        anchors.centerIn: parent
        width: Math.min(parent.width - r.fs * 2, r.fs * 22)
        height: res.height + r.fs * 2
        radius: r.fs * 0.6
        color: "black"
        border.color: "white"
        border.width: 3
        Column {
            id: res
            x: r.fs; y: r.fs
            width: parent.width - r.fs * 2
            spacing: r.fs * 0.5
            Text {
                width: parent.width; wrapMode: Text.WordWrap; horizontalAlignment: Text.AlignHCenter
                color: "white"; font.bold: true; font.pixelSize: r.fs * 1.5
                text: r.orden.length > 0 ? "Ganó el " + (r.orden[0] + 1) + ", " + r.nombres[r.orden[0]] : ""
                Accessible.role: Accessible.StaticText; Accessible.name: text
            }
            Text {
                visible: r.elegido > 0
                width: parent.width; wrapMode: Text.WordWrap; horizontalAlignment: Text.AlignHCenter
                color: r.orden[0] === r.elegido - 1 ? "#80ff80" : "#ffb080"
                font.bold: true; font.pixelSize: r.fs * 1.3
                text: {
                    if (r.elegido === 0 || r.orden.length === 0) return ""
                    if (r.orden[0] === r.elegido - 1) return "¡Ganaste!"
                    return "Perdiste. Tu caballo llegó " + (r.orden.indexOf(r.elegido - 1) + 1) + "º"
                }
                Accessible.role: Accessible.StaticText; Accessible.name: text
            }
            Repeater {
                model: r.orden.length
                delegate: Text {
                    required property int index
                    width: res.width; horizontalAlignment: Text.AlignHCenter
                    color: "white"; font.bold: true; font.pixelSize: r.fs
                    text: (index + 1) + "º  " + (r.orden[index] + 1) + " " + r.nombres[r.orden[index]]
                    Accessible.role: Accessible.StaticText; Accessible.name: text
                }
            }
            Repeater {
                model: r.estado === "fin" ? r.apuestas : []
                delegate: Text {
                    required property var modelData
                    readonly property var rr: r.resultados[modelData.nombre]
                    width: res.width; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.WordWrap
                    color: rr && rr.gano ? "#80ff80" : "#ffb080"
                    font.bold: true; font.pixelSize: r.fs
                    text: modelData.nombre + (rr ? (rr.gano ? " ganó " + rr.cambio : " perdió " + (-rr.cambio)) : "")
                          + " · tiene " + r.fichasDe(modelData.nombre)
                    Accessible.role: Accessible.StaticText; Accessible.name: text
                }
            }
            BotonG {
                anchors.horizontalCenter: parent.horizontalCenter
                texto: "Otra carrera"
                onClick: r.reiniciar()
            }
        }
    }

    onEstadoChanged: {
        if (estado === "fin") liquidar()
        if (estado === "fin" && orden.length > 0 && elegido > 0)
            decir(orden[0] === elegido - 1 ? "¡Ganaste!" : "Perdiste. Tu caballo llegó " + (orden.indexOf(elegido - 1) + 1) + "º")
    }

    component BotonG: Rectangle {
        id: b
        property string texto: ""
        property string nombre: texto
        property string muestra: ""
        property bool marcado: false
        property bool activo: true
        signal click()
        opacity: activo ? 1 : 0.35
        width: Math.max(fila.implicitWidth + r.fs * 1.2, height)
        height: r.fs * 2.4
        radius: r.fs * 0.4
        color: marcado ? "#303030" : (ma.pressed ? "#404040" : "black")
        border.color: marcado ? "#ffd040" : "white"
        border.width: marcado ? 5 : 2
        Row {
            id: fila
            anchors.centerIn: parent
            spacing: r.fs * 0.35
            Rectangle {
                visible: b.muestra !== ""
                width: r.fs * 0.9; height: width; radius: width / 2
                anchors.verticalCenter: parent.verticalCenter
                color: b.muestra || "transparent"
                border.color: "white"; border.width: 2
            }
            Text { text: b.texto; color: "white"; font.pixelSize: r.fs; font.bold: true; Accessible.ignored: true }
        }
        MouseArea { id: ma; anchors.fill: parent; enabled: b.activo; onClicked: b.click() }
        Accessible.role: Accessible.Button
        Accessible.name: b.nombre
        Accessible.onPressAction: if (b.activo) b.click()
    }
}
