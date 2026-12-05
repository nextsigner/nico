.pragma library
// Lecciones del tutorial. Cada lección tiene un título y bloques:
//   { t: "texto" }                       párrafo
//   { cartas: ["1e", "1b"], pie: "…" }   fila de cartas con un texto abajo
//   { fosforos: [5, 3], pie: "…" }       cuadrados del tanteador (fósforos de cada uno)

var LECCIONES = [
{
    titulo: "1. ¿Qué es el truco?",
    bloques: [
        { t: "El truco es el juego de cartas más popular de Argentina. En este tutorial jugás vos contra la CPU (la computadora)." },
        { t: "Se usa el mazo español de 40 cartas: espada, basto, oro y copa, del 1 al 12 sin los 8 ni los 9." },
        { cartas: ["1e", "1b", "1o", "1c"], pie: "Los cuatro palos: espada, basto, oro y copa." },
        { t: "En cada mano se reparten 3 cartas a cada uno. Se juega a 15 o a 30 puntos: gana el primero que llega." },
        { t: "Los puntos salen de tres lugares: ganar las bazas (la mano), el ENVIDO y el TRUCO. Si se juega con flor, también de la FLOR." },
        { t: "En cada mano se turnan para ser «mano» (el que empieza). Ser mano es una ventaja: gana los empates." }
    ]
},
{
    titulo: "2. Qué carta le gana a cuál",
    bloques: [
        { t: "Las cartas NO valen por su número. Este es el orden, de la más fuerte a la más débil:" },
        { cartas: ["1e", "1b", "7e", "7o"], pie: "Las 4 bravas: ancho de espada, ancho de basto, 7 de espada y 7 de oro." },
        { cartas: ["3e", "3b", "3o", "3c"], pie: "Después, todos los 3." },
        { cartas: ["2e", "2b", "2o", "2c"], pie: "Después, todos los 2." },
        { cartas: ["1o", "1c"], pie: "Los anchos falsos: 1 de oro y 1 de copa." },
        { cartas: ["12b", "11o", "10c"], pie: "Las figuras: 12, después 11, después 10." },
        { cartas: ["7c", "7b"], pie: "Los sietes falsos: 7 de copa y 7 de basto." },
        { cartas: ["6o", "5e", "4c"], pie: "Y al final 6, 5 y 4. El 4 es la carta más baja." },
        { t: "Dos cartas del mismo nivel (por ejemplo dos 3) empatan: eso se llama PARDA." }
    ]
},
{
    titulo: "3. Las bazas",
    bloques: [
        { t: "Cada mano tiene hasta 3 bazas. En cada baza cada uno tira una carta y gana la más fuerte." },
        { t: "Gana la mano el que gana 2 bazas. El que gana una baza empieza la siguiente." },
        { cartas: ["3e", "7o", "12c"], pie: "Ejemplo: si tirás el 3 de espada y la CPU un 2, ganás la primera baza." },
        { t: "Pardas: si la primera es parda, gana la mano el que gane la segunda. Si ganaste una y después hay parda, ganás vos. Si son todas pardas, gana el mano." },
        { t: "Una mano sin cantos vale 1 punto." },
        { t: "En la app, en la mesa, el borde VERDE marca la carta que ganó cada baza y el AMARILLO, las pardas." }
    ]
},
{
    titulo: "4. El envido: cómo se cuentan los tantos",
    bloques: [
        { t: "El envido es una apuesta aparte sobre quién tiene más «tantos»." },
        { t: "Si tenés dos cartas del mismo palo: 20 + el valor de las dos. Los 10, 11 y 12 valen 0." },
        { cartas: ["7o", "6o", "3e"], pie: "7 y 6 de oro: 20 + 7 + 6 = 33. Es el envido más alto." },
        { cartas: ["5e", "10e", "1b"], pie: "5 y 10 de espada: 20 + 5 + 0 = 25." },
        { cartas: ["12c", "11c", "4b"], pie: "Dos figuras de copa: 20 + 0 + 0 = 20." },
        { t: "Si no tenés dos del mismo palo, tus tantos son los de tu carta más alta (sin contar figuras)." },
        { cartas: ["7b", "4o", "12c"], pie: "Ningún palo repetido: tenés 7." },
        { t: "La app te muestra tus tantos debajo de tus cartas, así no tenés que contar." }
    ]
},
{
    titulo: "5. Cantar envido",
    bloques: [
        { t: "El envido se canta solo en la primera baza, antes de tirar tu primera carta." },
        { t: "ENVIDO vale 2. REAL ENVIDO vale 3. FALTA ENVIDO vale lo que le falta al que va ganando para terminar la partida (en el partido a 30, si los dos tienen menos de 15, gana la partida)." },
        { t: "Se pueden encadenar: envido, envido; envido, real envido; y cualquiera con falta envido." },
        { t: "El otro contesta QUIERO o NO QUIERO. Si no quiere, el que cantó gana 1 punto (o lo que ya se había querido antes)." },
        { t: "Si lo quieren, se cantan los tantos: primero el mano dice «Tengo 28». El otro dice «Son buenas» o, si tiene más, «30 son mejores». Si empatan, gana el mano." },
        { t: "El que ganó el envido tiene que tocar MOSTRAR LOS TANTOS al final de la mano. Si se reparte antes de mostrar, ¡los puntos son para el otro!" }
    ]
},
{
    titulo: "6. El truco",
    bloques: [
        { t: "El truco es la apuesta sobre quién gana la mano. Se canta en tu turno, en cualquier baza." },
        { t: "TRUCO: la mano vale 2. RETRUCO: vale 3. VALE CUATRO: vale 4." },
        { t: "Al que le cantan puede decir QUIERO, NO QUIERO, o subir: «Quiero retruco». Solo puede subir el que quiso el último canto." },
        { t: "Si no se quiere, el que cantó se lleva lo que valía antes: un truco no querido da 1 punto, un retruco no querido da 2." },
        { cartas: ["1e", "7o", "3c"], pie: "Con cartas así conviene cantar truco." },
        { t: "«El envido está primero»: si te cantan truco antes de que tires tu primera carta, podés contestar con envido. Cuando se termina el envido, volvés a contestar el truco." }
    ]
},
{
    titulo: "7. La flor (si se juega con flor)",
    bloques: [
        { t: "Al empezar la partida podés elegir «con flor» o «sin flor». Si es sin flor, esta lección no hace falta." },
        { t: "Flor es tener las tres cartas del mismo palo. Vale 20 + los valores de las tres." },
        { cartas: ["7c", "5c", "12c"], pie: "Flor de copa: 20 + 7 + 5 + 0 = 32." },
        { t: "Es obligatorio cantarla antes de tirar tu primera carta. Con flor no se canta envido: la flor lo anula." },
        { t: "Flor sola: 3 puntos. Si el otro también tiene: CON FLOR ME ACHICO (4 para el que cantó), CONTRAFLOR (6 para la flor más alta) o CONTRAFLOR AL RESTO (como la falta envido)." }
    ]
},
{
    titulo: "8. Irse al mazo",
    bloques: [
        { t: "Si tus cartas son muy malas, podés tocar ME VOY AL MAZO." },
        { t: "La mano termina y la CPU se lleva lo que valía la mano en ese momento: 1 punto si no hubo truco, 2 si hubo truco querido, y así." },
        { cartas: ["4e", "5c", "6b"], pie: "Con cartas así, a veces conviene irse antes de que te canten truco." }
    ]
},
{
    titulo: "9. El tanteador con fósforos",
    bloques: [
        { t: "Los puntos se anotan con fósforos: cada cuadrado son 5 puntos (los 4 lados y la diagonal)." },
        { fosforos: [5, 5, 2], pie: "Esto son 12 puntos: dos cuadrados completos y 2 fósforos." },
        { t: "En el partido a 30, los primeros 15 puntos son «las malas» y los otros 15, «las buenas». Una raya los separa." }
    ]
},
{
    titulo: "10. Jugar contra la CPU en esta app",
    bloques: [
        { t: "Arriba están los puntos de cada uno y las cartas de la CPU, boca abajo." },
        { t: "En el medio está la mesa con las cartas tiradas en cada baza." },
        { t: "Abajo están tus cartas. Las que tienen borde AMARILLO se pueden jugar: tocá una para tirarla." },
        { t: "Los botones muestran solo lo que se puede hacer en ese momento: envido, truco, quiero, no quiero, irse al mazo…" },
        { t: "El cuadro CONSEJO te dice qué conviene hacer y por qué. Seguilo mientras aprendés. Se puede apagar en el menú." },
        { t: "Al terminar cada mano se ven las cartas que tenía la CPU, para que entiendas lo que pasó." },
        { t: "Con Qt Text to Speech en Runik, los cantos se dicen en voz alta." }
    ]
},
{
    titulo: "11. Trucos para ganarle a la CPU",
    bloques: [
        { t: "Guardá las cartas fuertes: si la CPU ya tiró, ganale con la más baja que alcance." },
        { t: "Con 27 o más de envido, cantalo. Con menos de 25, mejor no quererlo (salvo que seas mano)." },
        { t: "Cantá truco cuando ganaste la primera baza y te queda una brava o un 3." },
        { t: "Si perdiste la primera y tus cartas son bajas, no quieras el truco: perdés menos puntos." },
        { t: "La CPU a veces miente: canta truco o envido sin tener nada. ¡Vos también podés!" },
        { t: "¡Listo! Ahora tocá «Jugar contra la CPU» y practicá con los consejos." }
    ]
}
]
