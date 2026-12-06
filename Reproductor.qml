import QtQuick
import QtQuick3D

// Reproductor 3D del caballo "Lucky Chestnut" (STL de Meshy AI convertido a .mesh de Qt Quick 3D).
// La textura es la foto de costado proyectada sobre los dos lados (en el izquierdo el 7 está espejado para leerse bien).
// El caballo está separado en 6 partes: cuerpo, cabeza y 4 patas. Cada pata gira desde la cadera
// o el hombro para simular el galope. La pista se mueve hacia atrás y el caballo queda en el lugar.
// Un dedo: girar la vista. Dos dedos (o la rueda del mouse): zoom.

Item {
    id: r
    anchors.fill: parent
    property real fs: 20

    // ---------- Estado ----------
    property bool corriendo: true
    property real velocidad: 1.0          // 0.25 .. 2.0
    property real fase: 0                 // radianes del ciclo de galope
    property real avance: 0               // metros de pista recorridos
    property real yaw: 55
    property real pitch: -12
    property real dist: 230
    property bool giroAuto: false
    property int modoTextura: 0           // 0 foto, 1 foto volteada, 2 sin textura

    readonly property real g2r: Math.PI / 180

    function nombreVelocidad() {
        if (velocidad <= 0.5) return "Paso"
        if (velocidad <= 1.0) return "Trote"
        if (velocidad <= 1.5) return "Galope"
        return "A fondo"
    }
    function centrar() { yaw = 55; pitch = -12; dist = 230 }

    FrameAnimation {
        running: true
        onTriggered: {
            let dt = Math.min(frameTime, 0.05)
            if (r.corriendo) {
                r.fase += dt * r.velocidad * 2 * Math.PI * 1.6
                r.avance += dt * r.velocidad * 90
            }
            if (r.giroAuto) r.yaw += dt * 15
        }
    }

    // Ángulo de una pata: oscilación con un desfase propio (galope de 4 tiempos)
    function pata(desfase, amplitud) { return amplitud * Math.sin(fase + desfase) }

    View3D {
        id: vista
        anchors.fill: parent
        camera: camara

        environment: SceneEnvironment {
            clearColor: "black"
            backgroundMode: SceneEnvironment.Color
            antialiasingMode: SceneEnvironment.MSAA
            antialiasingQuality: SceneEnvironment.Medium
        }

        // Cámara que orbita alrededor del caballo
        Node {
            id: orbita
            position: Qt.vector3d(0, 35, 0)
            eulerRotation.y: r.yaw
            eulerRotation.x: r.pitch
            PerspectiveCamera {
                id: camara
                z: r.dist
                clipNear: 1
                clipFar: 3000
                fieldOfView: 45
            }
        }

        DirectionalLight { eulerRotation.x: -40; eulerRotation.y: -30; brightness: 1.1 }
        DirectionalLight { eulerRotation.x: -20; eulerRotation.y: 150; brightness: 0.45 }
        DirectionalLight { eulerRotation.x: 60; brightness: 0.15 }

        // ---------- Pista ----------
        Model {
            source: "#Rectangle"
            eulerRotation.x: -90
            y: -0.2
            scale: Qt.vector3d(4, 40, 1)
            materials: PrincipledMaterial { baseColor: "#3a2a1a"; roughness: 1; metalness: 0 }
        }
        // Postes de las barandas a los costados, se mueven hacia atrás
        Repeater3D {
            model: 40
            delegate: Model {
                required property int index
                readonly property real largo: 1600
                source: "#Cube"
                x: (index % 2 === 0) ? -45 : 45
                y: 12
                z: {
                    let p = (Math.floor(index / 2) * 80 - r.avance) % largo
                    if (p < 0) p += largo
                    return p - largo / 2
                }
                scale: Qt.vector3d(0.03, 0.24, 0.03)
                materials: PrincipledMaterial { baseColor: "white"; roughness: 0.6 }
            }
        }
        // Rayas de la pista
        Repeater3D {
            model: 20
            delegate: Model {
                required property int index
                readonly property real largo: 1600
                source: "#Rectangle"
                eulerRotation.x: -90
                y: 0
                z: {
                    let p = (index * 80 + 40 - r.avance) % largo
                    if (p < 0) p += largo
                    return p - largo / 2
                }
                scale: Qt.vector3d(0.8, 0.04, 1)
                materials: PrincipledMaterial { baseColor: "#6a5a40"; roughness: 1 }
            }
        }

        // ---------- Caballo ----------
        Texture {
            id: texPelo
            source: Qt.resolvedUrl("caballo/textura.jpg")
            flipV: r.modoTextura === 1
            generateMipmaps: true
            mipFilter: Texture.Linear
        }
        PrincipledMaterial {
            id: pelo
            baseColor: r.modoTextura === 2 ? "#8a4b22" : "white"
            baseColorMap: r.modoTextura === 2 ? null : texPelo
            roughness: 0.75
            metalness: 0
            cullMode: Material.NoCulling
        }

        Node {
            id: caballo
            // sube y baja con cada tranco, y se hamaca un poco
            y: r.corriendo ? 1.6 * Math.abs(Math.sin(r.fase)) * Math.min(1, r.velocidad) : 0
            eulerRotation.x: r.corriendo ? 2.5 * Math.sin(r.fase + 1.2) * Math.min(1, r.velocidad) : 0

            Model { source: Qt.resolvedUrl("caballo/cuerpo.mesh"); materials: [pelo] }

            Node {
                position: Qt.vector3d(0, 52, 22)
                eulerRotation.x: r.corriendo ? 6 * Math.sin(r.fase + 2.0) : 0
                Model { source: Qt.resolvedUrl("caballo/cabeza.mesh"); materials: [pelo] }
            }
            Node {
                position: Qt.vector3d(0, 31, 10)
                eulerRotation.x: r.corriendo ? r.pata(2.4, 28) : 0
                Model { source: Qt.resolvedUrl("caballo/delIzq.mesh"); materials: [pelo] }
            }
            Node {
                position: Qt.vector3d(0, 31, 10)
                eulerRotation.x: r.corriendo ? r.pata(3.0, 28) : 0
                Model { source: Qt.resolvedUrl("caballo/delDer.mesh"); materials: [pelo] }
            }
            Node {
                position: Qt.vector3d(0, 31, -33)
                eulerRotation.x: r.corriendo ? r.pata(0.0, 24) : 0
                Model { source: Qt.resolvedUrl("caballo/traIzq.mesh"); materials: [pelo] }
            }
            Node {
                position: Qt.vector3d(0, 31, -33)
                eulerRotation.x: r.corriendo ? r.pata(0.6, 24) : 0
                Model { source: Qt.resolvedUrl("caballo/traDer.mesh"); materials: [pelo] }
            }
        }
    }

    // ---------- Gestos: girar y zoom ----------
    DragHandler {
        id: arrastre
        target: null
        maximumPointCount: 1
        onTranslationChanged: (delta) => {
            r.yaw -= delta.x * 0.3
            r.pitch = Math.max(-80, Math.min(15, r.pitch - delta.y * 0.3))
        }
    }
    PinchHandler {
        target: null
        onScaleChanged: (delta) => { r.dist = Math.max(70, Math.min(700, r.dist / delta)) }
    }
    WheelHandler {
        target: null
        onWheel: (ev) => { r.dist = Math.max(70, Math.min(700, r.dist * (ev.angleDelta.y > 0 ? 0.9 : 1.1))) }
    }

    // ---------- Título ----------
    Text {
        anchors.top: parent.top
        anchors.topMargin: r.SafeArea.margins.top + r.fs * 0.5
        anchors.horizontalCenter: parent.horizontalCenter
        text: "Caballo · " + (r.corriendo ? r.nombreVelocidad() : "Quieto")
        color: "white"
        font.pixelSize: r.fs * 1.2
        font.bold: true
        style: Text.Outline
        styleColor: "black"
        Accessible.role: Accessible.StaticText
        Accessible.name: text
    }

    // ---------- Controles ----------
    Rectangle {
        id: barra
        anchors.left: parent.left
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        height: controles.height + r.fs + r.SafeArea.margins.bottom
        color: "#d0000000"

        Flow {
            id: controles
            x: r.fs * 0.5
            y: r.fs * 0.5
            width: parent.width - r.fs * 3.2
            spacing: r.fs * 0.5

            BotonG { texto: r.corriendo ? "⏸ Pausa" : "▶ Correr"; nombre: r.corriendo ? "Pausar" : "Correr"; onClick: r.corriendo = !r.corriendo }
            BotonG { texto: "−"; nombre: "Más lento"; onClick: r.velocidad = Math.max(0.25, r.velocidad - 0.25) }
            Text {
                height: r.fs * 2.4
                verticalAlignment: Text.AlignVCenter
                text: r.velocidad.toFixed(2) + "x"
                color: "white"; font.pixelSize: r.fs; font.bold: true
                Accessible.role: Accessible.StaticText
                Accessible.name: "Velocidad " + r.nombreVelocidad() + ", " + r.velocidad.toFixed(2) + " equis"
            }
            BotonG { texto: "+"; nombre: "Más rápido"; onClick: r.velocidad = Math.min(2.0, r.velocidad + 0.25) }
            BotonG { texto: r.giroAuto ? "Girar: sí" : "Girar: no"; nombre: r.giroAuto ? "Dejar de girar la vista" : "Girar la vista sola"; onClick: r.giroAuto = !r.giroAuto }
            BotonG {
                texto: ["Textura: foto", "Textura: volteada", "Textura: no"][r.modoTextura]
                nombre: ["Textura de foto. Tocar para voltearla", "Textura volteada. Tocar para sacarla", "Sin textura. Tocar para poner la foto"][r.modoTextura]
                onClick: r.modoTextura = (r.modoTextura + 1) % 3
            }
            BotonG { texto: "Centrar"; nombre: "Centrar la vista"; onClick: r.centrar() }
            BotonG { texto: "Salir"; nombre: "Salir"; onClick: Qt.quit() }
        }
    }

    component BotonG: Rectangle {
        id: b
        property string texto: ""
        property string nombre: texto
        signal click()
        width: Math.max(t.implicitWidth + r.fs * 1.2, height)
        height: r.fs * 2.4
        radius: r.fs * 0.4
        color: ma.pressed ? "#404040" : "black"
        border.color: "white"
        border.width: 2
        Text { id: t; anchors.centerIn: parent; text: b.texto; color: "white"; font.pixelSize: r.fs; font.bold: true; Accessible.ignored: true }
        MouseArea { id: ma; anchors.fill: parent; onClicked: b.click() }
        Accessible.role: Accessible.Button
        Accessible.name: b.nombre
        Accessible.onPressAction: b.click()
    }
}
