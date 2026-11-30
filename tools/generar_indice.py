#!/usr/bin/env python3
"""Genera js/manuales.js con el texto de cada página de los manuales PDF.

Uso:
    python3 tools/generar_indice.py manual1.pdf manual2.pdf ...

Requiere `pdftotext` (poppler-utils). Para agregar un manual nuevo,
sumalo a la tabla MANUALES (nombre de archivo -> datos) y volvé a correr
el script con todos los PDFs.
"""
import json
import os
import re
import subprocess
import sys

# Clave: parte del nombre del archivo PDF (sin distinguir mayúsculas).
MANUALES = {
    "manual_nx_8e": {
        "id": "nx8e",
        "titulo": "Caddx NX-8E (NetworX) – Instalación y programación",
        "panel": "nx8e",
    },
    "normativas_y_procedimientos_equipos_climax": {
        "id": "climax",
        "titulo": "Climax – Normativas y procedimientos",
        "panel": "climax",
    },
    "rsi_serv": {
        "id": "rsi",
        "titulo": "RSI Videofied – Guía de service",
        "panel": "rsi",
    },
    "plantilla_programacion_dsc_neo": {
        "id": "dscneo",
        "titulo": "DSC Neo HSM2064 – Plantilla de programación",
        "panel": "dscneo",
    },
}

RUIDO = [
    re.compile(r"^_{5,}$"),
    re.compile(r"^Central NX-8 V2: Instalación y programación$"),
    re.compile(r"^\d{2}/\d{2}/\d{4}$"),
]


def limpiar(texto):
    lineas = []
    for l in texto.splitlines():
        l = re.sub(r"\s+", " ", l).strip()
        if not l or any(r.match(l) for r in RUIDO):
            continue
        lineas.append(l)
    return "\n".join(lineas)


def ocr_pagina(pdf, n):
    """OCR (tesseract, español) de una página escaneada o con diagramas.

    Detecta la orientación con OSD porque hay páginas rotadas 90°.
    Si tesseract no está instalado devuelve "".
    """
    import shutil
    import tempfile
    if not shutil.which("tesseract") or not shutil.which("pdftoppm"):
        return ""
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "p")
        subprocess.run(["pdftoppm", "-r", "200", "-f", str(n), "-l", str(n),
                        "-png", "-singlefile", pdf, base], check=True)
        img = base + ".png"
        osd = subprocess.run(["tesseract", img, "-", "--psm", "0"],
                             capture_output=True, text=True).stdout
        m = re.search(r"Rotate: (\d+)", osd)
        if m and m.group(1) != "0":
            from PIL import Image
            Image.open(img).rotate(-int(m.group(1)), expand=True).save(img)
        return subprocess.run(["tesseract", img, "-", "-l", "spa"],
                              capture_output=True, text=True).stdout


def paginas(pdf):
    salida = subprocess.run(["pdftotext", "-layout", pdf, "-"],
                            capture_output=True, text=True, check=True).stdout
    pags = [limpiar(p) for p in salida.split("\f")]
    for i, p in enumerate(pags):
        if len(p) < 40 and i < len(pags) - 1:
            texto = limpiar(ocr_pagina(pdf, i + 1))
            if len(texto) > len(p):
                pags[i] = (p + "\n" if p else "") + texto
    return pags


def main(pdfs):
    docs = []
    for pdf in pdfs:
        base = os.path.basename(pdf).lower()
        info = next((v for k, v in MANUALES.items() if k in base), None)
        if info is None:
            print("Sin datos para", pdf, "- se omite", file=sys.stderr)
            continue
        pags = paginas(pdf)
        while pags and not pags[-1]:
            pags.pop()
        docs.append(dict(info, paginas=pags))
        print(info["id"], len(pags), "páginas", file=sys.stderr)
    orden = [v["id"] for v in MANUALES.values()]
    docs.sort(key=lambda d: orden.index(d["id"]))
    destino = os.path.join(os.path.dirname(__file__), "..", "js", "manuales.js")
    with open(destino, "w", encoding="utf-8") as f:
        f.write(".pragma library\n")
        f.write("// Generado por tools/generar_indice.py – no editar a mano.\n")
        f.write("var manuales = ")
        json.dump(docs, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")


if __name__ == "__main__":
    main(sys.argv[1:])
