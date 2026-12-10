"""
Genera el reporte en Word (Reporte_Proyecto_Probabilidad.docx).

Todos los números salen de la librería del proyecto (assets/estadistica.js) a través
de datos_reporte.js, y las pruebas se ejecutan en el momento, así el reporte siempre
coincide con el código.

Uso (desde la carpeta del proyecto):
    python reporte/generar_reporte.py
Requiere: Node.js, python-docx y matplotlib. Para la sección de la DLL ejecuta además
dll/comparar_con_js.py y, si zig está instalado, las pruebas en C (dll/compilar.py pruebas).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

AQUI = Path(__file__).resolve().parent
PROYECTO = AQUI.parent
FIGURAS = AQUI / "figuras"
SALIDA = AQUI / "Reporte_Proyecto_Probabilidad.docx"

NAVY = RGBColor(0x12, 0x18, 0x3A)
AMBAR = "#f59e0b"
AZUL = "#3b5bdb"
COLORES = ["#f59e0b", "#3b5bdb", "#16a34a", "#dc2626", "#7c3aed"]


def fmt(v, d=4):
    if isinstance(v, (int,)) or float(v).is_integer():
        return f"{int(round(v)):,}".replace(",", " ")
    return f"{v:.{d}f}".rstrip("0").rstrip(".")


# ---------------------------------------------------------------- datos
def cargar_datos():
    salida = subprocess.run(
        ["node", str(AQUI / "datos_reporte.js")],
        cwd=PROYECTO, capture_output=True, check=True,
    )
    datos = json.loads(salida.stdout.decode("utf-8"))
    datos["dll"] = cargar_dll()
    return datos


def cargar_dll():
    """Ejecuta las verificaciones de la DLL y devuelve sus resúmenes (None si no se pudieron correr)."""
    def correr(args):
        try:
            r = subprocess.run([sys.executable] + args, cwd=PROYECTO / "dll", capture_output=True,
                               text=True, encoding="utf-8", errors="replace", timeout=600)
            return r.stdout if r.returncode == 0 else None
        except Exception:
            return None
    res = {"comparacion": None, "c": {}}
    salida = correr(["comparar_con_js.py"])
    if salida:
        m = re.search(r"(\d+) comparaciones, (\d+) iguales", salida)
        res["comparacion"] = (int(m.group(1)), int(m.group(2))) if m else None
    salida = correr(["compilar.py", "pruebas"])
    if salida:
        for nombre, total, ok in re.findall(r"(win-x\d+): (\d+) pruebas, (\d+) correctas", salida):
            res["c"][nombre] = (int(total), int(ok))
    return res


# ---------------------------------------------------------------- figuras
def guardar(fig, nombre):
    FIGURAS.mkdir(exist_ok=True)
    ruta = FIGURAS / nombre
    fig.tight_layout()
    fig.savefig(ruta, dpi=170)
    plt.close(fig)
    return ruta


def estilo_ejes(ax):
    ax.spines[["top", "right"]].set_visible(False)
    ax.grid(axis="y", alpha=0.3)


def figuras(d):
    rutas = {}
    plt.rcParams.update({"font.size": 10, "font.family": "DejaVu Sans"})

    # Media, mediana y moda sobre las sumas de dados
    dd = d["dados"]
    valores = list(range(2, 13))
    cuenta = [dd["datos"].count(v) for v in valores]
    fig, ax = plt.subplots(figsize=(6.4, 3.2))
    ax.bar(valores, cuenta, color="#cbd5e1")
    ax.axvline(dd["media"], color=AMBAR, lw=2.5, label=f"Media = {dd['media']:.2f}")
    ax.axvline(dd["mediana"], color=AZUL, lw=2, ls="--", label=f"Mediana = {fmt(dd['mediana'])}")
    ax.bar(dd["moda"]["modas"], [dd["moda"]["frecuencia"]], color="#16a34a", label=f"Moda = {dd['moda']['modas'][0]}")
    ax.set_xticks(valores)
    ax.set_xlabel("Suma de dos dados")
    ax.set_ylabel("Veces")
    ax.legend(frameon=False)
    estilo_ejes(ax)
    rutas["centrales"] = guardar(fig, "1_media_mediana_moda.png")

    # Histograma (Sturges)
    h = dd["histograma"]
    fig, ax = plt.subplots(figsize=(6.4, 3.2))
    anchos = [c["hasta"] - c["desde"] for c in h["clases"]]
    ax.bar([c["desde"] for c in h["clases"]], [c["frecuencia"] for c in h["clases"]], width=anchos,
           align="edge", color=AMBAR, edgecolor="white")
    ax.set_xlabel("Suma de dos dados (clases de Sturges)")
    ax.set_ylabel("Frecuencia")
    estilo_ejes(ax)
    rutas["histograma"] = guardar(fig, "4_histograma.png")

    # Dispersión: varianza y desviación (media ± σ)
    A = d["A"]
    fig, ax = plt.subplots(figsize=(6.4, 2.4))
    ax.scatter(A["datos"], [0] * len(A["datos"]), s=90, color=AZUL, zorder=3)
    for v in set(A["datos"]):
        k = A["datos"].count(v)
        if k > 1:
            ax.annotate(f"×{k}", (v, 0), xytext=(0, 10), textcoords="offset points", ha="center")
    ax.axvline(A["media"], color=AMBAR, lw=2.5)
    ax.axvspan(A["media"] - A["desviacion"], A["media"] + A["desviacion"], color=AMBAR, alpha=0.15,
               label="media ± σ (3 a 7)")
    ax.set_yticks([])
    ax.set_xlabel("Valor")
    ax.legend(frameon=False, loc="upper right")
    ax.spines[["top", "right", "left"]].set_visible(False)
    rutas["dispersion"] = guardar(fig, "5_varianza_desviacion.png")

    # Covarianza / correlación / XY
    xy = d["xy"]
    mx = sum(xy["x"]) / len(xy["x"])
    my = sum(xy["y"]) / len(xy["y"])
    fig, ax = plt.subplots(figsize=(6.4, 3.4))
    colores = ["#16a34a" if (a - mx) * (b - my) >= 0 else "#dc2626" for a, b in zip(xy["x"], xy["y"])]
    ax.scatter(xy["x"], xy["y"], c=colores, s=60, zorder=3)
    ax.axvline(mx, color=NAVY_HEX, ls="--", lw=1)
    ax.axhline(my, color=NAVY_HEX, ls="--", lw=1)
    b0, b1 = xy["recta"]
    xs = [min(xy["x"]), max(xy["x"])]
    ax.plot(xs, [b0 + b1 * v for v in xs], color=AMBAR, lw=2.5,
            label=f"y = {b1:.2f}x + {b0:.2f}   (r = {xy['correlacion']:.3f})")
    ax.set_xlabel("Horas jugadas")
    ax.set_ylabel("Dinero perdido")
    ax.legend(frameon=False)
    estilo_ejes(ax)
    rutas["xy"] = guardar(fig, "7_8_12_covarianza_correlacion_xy.png")

    # Matriz de correlación
    m = d["matriz"]
    fig, ax = plt.subplots(figsize=(5.6, 4.4))
    im = ax.imshow(m["valores"], cmap="RdBu", vmin=-1, vmax=1)
    ax.set_xticks(range(len(m["nombres"])), m["nombres"], rotation=30)
    ax.set_yticks(range(len(m["nombres"])), m["nombres"])
    for i, fila in enumerate(m["valores"]):
        for j, v in enumerate(fila):
            ax.text(j, i, f"{v:.2f}", ha="center", va="center", color="white" if abs(v) > 0.75 else "black", fontsize=9)
    fig.colorbar(im, ax=ax, shrink=0.8)
    rutas["matriz"] = guardar(fig, "9_matriz_correlacion.png")

    # Percentiles: deciles
    fig, ax = plt.subplots(figsize=(6.4, 3.0))
    etiquetas = [f"D{i + 1}" for i in range(9)]
    ax.bar(etiquetas, dd["deciles"], color=AZUL)
    for i, v in enumerate(dd["deciles"]):
        ax.text(i, v + 0.15, fmt(v, 2), ha="center", fontsize=9)
    ax.set_ylabel("Suma de dos dados")
    estilo_ejes(ax)
    rutas["deciles"] = guardar(fig, "10_deciles.png")

    # Caja y bigote
    c = d["caja"]["resumen"]
    fig, ax = plt.subplots(figsize=(6.4, 2.6))
    ax.bxp([{"med": c["mediana"], "q1": c["q1"], "q3": c["q3"], "whislo": c["bigoteInferior"],
             "whishi": c["bigoteSuperior"], "fliers": c["atipicos"], "label": "Ganancia final"}],
           vert=False, widths=0.5, patch_artist=True,
           boxprops={"facecolor": "#fde7b0", "edgecolor": "#d97706"},
           medianprops={"color": NAVY_HEX, "lw": 2},
           flierprops={"marker": "o", "markerfacecolor": "#dc2626", "markeredgecolor": "#dc2626"})
    ax.axvline(c["limiteSuperior"], color="#dc2626", ls=":", lw=1)
    ax.text(c["limiteSuperior"], 1.3, " Q3 + 1.5·RIC", color="#dc2626", fontsize=8)
    ax.set_xlabel("Ganancia después de 100 apuestas de 1 (ruleta europea)")
    ax.spines[["top", "right"]].set_visible(False)
    rutas["caja"] = guardar(fig, "11_caja_bigote.png")

    # Ajuste de curvas
    aj = d["ajuste"]
    fig, ax = plt.subplots(figsize=(6.4, 3.4))
    ax.scatter(aj["x"], aj["y"], color=AZUL, s=60, zorder=3, label="Datos")
    xs = [0.8 + i * 6.4 / 100 for i in range(101)]
    for a, color in zip(aj["ajustes"], [COLORES[3], AMBAR, COLORES[2]]):
        ys = [sum(coef * v ** k for k, coef in enumerate(a["coeficientes"])) for v in xs]
        ax.plot(xs, ys, color=color, lw=2, label=f"Grado {a['grado']} (R² = {a['r2']:.4f})")
    ax.set_xlabel("Número de dados")
    ax.set_ylabel("Rondas esperadas hasta tener todos en 6")
    ax.legend(frameon=False)
    estilo_ejes(ax)
    rutas["ajuste"] = guardar(fig, "13_ajuste_curvas.png")

    # Clusters
    cl = d["clusters"]
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(6.6, 3.2), gridspec_kw={"width_ratios": [1.5, 1]})
    for j in range(3):
        idx = [i for i, a in enumerate(cl["asignaciones"]) if a == j]
        ax1.scatter([cl["x"][i] for i in idx], [cl["y"][i] for i in idx], s=30, color=COLORES[j], label=f"Grupo {j + 1}")
        ax1.scatter(*cl["centros"][j], marker="X", s=160, color=COLORES[j], edgecolor="black")
    ax1.set_xlabel("Apuesta promedio")
    ax1.set_ylabel("Sesiones al mes")
    ax1.legend(frameon=False, fontsize=8)
    estilo_ejes(ax1)
    ax2.plot([c["k"] for c in cl["codo"]], [c["inercia"] for c in cl["codo"]], marker="o", color=NAVY_HEX)
    ax2.scatter([3], [cl["inercia"]], s=120, color=AMBAR, zorder=3)
    ax2.set_xlabel("k")
    ax2.set_ylabel("Inercia")
    ax2.set_title("Método del codo", fontsize=10)
    estilo_ejes(ax2)
    rutas["clusters"] = guardar(fig, "14_clusters.png")
    return rutas


NAVY_HEX = "#12183a"


# ---------------------------------------------------------------- documento
def sombrear(celda, color):
    tcPr = celda._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color)
    tcPr.append(shd)


def tabla(doc, encabezados, filas, anchos=None):
    t = doc.add_table(rows=1, cols=len(encabezados))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(encabezados):
        celda = t.rows[0].cells[i]
        celda.text = ""
        run = celda.paragraphs[0].add_run(h)
        run.bold = True
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        run.font.size = Pt(9.5)
        sombrear(celda, "12183A")
    for k, fila in enumerate(filas):
        celdas = t.add_row().cells
        for i, v in enumerate(fila):
            celdas[i].text = ""
            run = celdas[i].paragraphs[0].add_run(str(v))
            run.font.size = Pt(9.5)
            if k % 2:
                sombrear(celdas[i], "F4F6FB")
    if anchos:
        for fila in t.rows:
            for i, a in enumerate(anchos):
                fila.cells[i].width = Cm(a)
    doc.add_paragraph()
    return t


def formula(doc, texto):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run(texto)
    run.font.name = "Cambria Math"
    run.font.size = Pt(12)
    return p


def codigo(doc, texto):
    for linea in texto.strip("\n").split("\n"):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.left_indent = Cm(0.6)
        run = p.add_run(linea)
        run.font.name = "Consolas"
        run.font.size = Pt(9)
        run.font.color.rgb = RGBColor(0x1D, 0x25, 0x57)
    doc.add_paragraph()


def figura(doc, ruta, pie, ancho=15):
    doc.add_picture(str(ruta), width=Cm(ancho))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(pie)
    r.italic = True
    r.font.size = Pt(9)


def etiqueta(doc, titulo, texto):
    p = doc.add_paragraph()
    r = p.add_run(titulo + " ")
    r.bold = True
    r.font.color.rgb = NAVY
    p.add_run(texto)
    return p


def pendiente(doc, texto):
    """Párrafo resaltado para que la persona lo complete con sus propias palabras."""
    p = doc.add_paragraph()
    r = p.add_run(texto)
    r.italic = True
    r.font.color.rgb = RGBColor(0x92, 0x40, 0x0E)
    r.font.highlight_color = 7  # amarillo
    return p


def tabla_pruebas(doc, d, concepto):
    p = d["pruebas"][concepto]
    tabla(doc, ["Caso de prueba", "Resultado"],
          [[c["nombre"], "✔ Aprobada" if c["ok"] else "✘ " + c["error"]] for c in p["casos"]], anchos=[12.5, 3.5])


def seccion_libreria_dll(doc, d):
    doc.add_heading("5. Librería propia y DLL", 1)
    doc.add_paragraph(
        "El profesor pidió que todos los cálculos del sitio se hicieran con una librería propia y que esa librería pudiera "
        "usarse desde otros lenguajes. Esta sección describe cómo se cumplió.")

    doc.add_heading("5.1 Todos los cálculos en la librería", 2)
    doc.add_paragraph(
        "Antes, varias páginas tenían sus propias funciones o usaban math.js. Ahora las 49 páginas solo leen los datos, "
        "llaman a Estadistica.* y dibujan el resultado con ECharts o Chart.js; math.js y el complemento de regresión de "
        "ECharts ya no se usan. Además de los 14 conceptos, la librería incluye:")
    tabla(doc, ["Grupo", "Funciones", "Páginas"], [
        ["Medidas adicionales", "sesgo, curtosis, minimo, maximo, mediaPonderada, varianzaPonderada", "sesgo, curtosis, distribuciones, series"],
        ["Combinatoria", "factorial, combinaciones, permutaciones", "binomial, hipergeométrica, cartas"],
        ["Distribuciones", "PMF/PDF, FDA y momentos de Bernoulli, binomial, binomial negativa, geométrica, hipergeométrica, "
                           "Poisson, uniforme, normal, exponencial y gamma", "las 10 de distribuciones"],
        ["Simulación", "crearGenerador (con semilla), muestra*, barajar, tirarDados", "distribuciones y juegos"],
        ["Juegos de azar", "valorEsperado, ventajaCasa, distribucionSumaDados, manosPoker, clasificarManoPoker", "ruleta, dados, cartas, comparar"],
        ["Matrices", "suma, resta, multiplicación, transpuesta, determinante, inversa, división (A·B⁻¹)", "páginas de matrices"],
        ["Regresión", "minimosCuadrados, regresionLineal, ajustePlano", "mínimos cuadrados, parábola, plano, series"],
    ], anchos=[3.2, 8.3, 4.5])
    doc.add_paragraph(
        "Al mover los cálculos se encontraron y corrigieron errores: la página de división de matrices multiplicaba A × B en "
        "lugar de calcular A · B⁻¹, la página de curtosis fallaba al mostrar la fórmula y la media de la distribución gamma "
        "salía infinita por un intervalo sin límite superior.")

    doc.add_heading("5.2 La librería como DLL", 2)
    doc.add_paragraph(
        "Una DLL (biblioteca de enlace dinámico) contiene funciones compiladas que cualquier programa puede cargar. Como casi "
        "todos los lenguajes saben llamar funciones escritas en C, la librería se reescribió en C (dll/estadistica.c y "
        "dll/estadistica.h) con las mismas funciones y la misma lógica que la versión JavaScript.")
    doc.add_paragraph("Reglas de la interfaz:")
    for txt in (
        "Los arreglos se pasan como puntero y longitud, por ejemplo est_media(const double *x, int n).",
        "Las matrices se pasan como un arreglo plano por renglones: A[i·columnas + j].",
        "Las funciones que devuelven un número regresan NaN si hay un error; las que llenan arreglos devuelven 0 si todo "
        "salió bien o un código de error. est_mensaje_error() explica el último error.",
        "Convención de llamada cdecl. El generador de números aleatorios es el mismo que en JavaScript, así que con la "
        "misma semilla k-medias da los mismos grupos."):
        doc.add_paragraph(txt, style="List Bullet")
    doc.add_paragraph(
        "Se compiló con el compilador de C de Zig (python dll/compilar.py), que desde Windows genera la DLL de 64 y de 32 "
        "bits y también las versiones para Linux (.so) y macOS (.dylib). Un programa de 64 bits necesita la DLL de 64 bits.")
    tabla(doc, ["Lenguaje", "Cómo se carga la DLL", "Probado"], [
        ["C / C++", "#include \"estadistica.h\" y enlazar estadistica.lib", "Sí"],
        ["Python", "ctypes (incluido en Python)", "Sí, coincide con NumPy"],
        ["C#", "[DllImport] con CallingConvention.Cdecl", "Sí, 64 y 32 bits"],
        ["Java 22+", "java.lang.foreign (sin librerías extra)", "Sí"],
        ["Node.js", "paquete koffi", "No (requiere npm install koffi)"],
        ["Excel VBA", "Declare PtrSafe Function … Lib \"estadistica.dll\"", "No (requiere Excel de 64 bits)"],
    ], anchos=[3, 8.5, 4.5])
    doc.add_paragraph("Ejemplo en Python:")
    codigo(doc, """from estadistica_dll import Estadistica
e = Estadistica()                      # carga bin/win-x64/estadistica.dll
e.media([2, 4, 4, 4, 5, 5, 7, 9])      # 5.0
e.binomial_pmf(3, 10, 0.3)             # 0.26682793""")
    doc.add_paragraph("Ejemplo en C#:")
    codigo(doc, """[DllImport("estadistica.dll", CallingConvention = CallingConvention.Cdecl)]
static extern double est_media(double[] x, int n);

double m = est_media(new double[] { 2, 4, 4, 4, 5, 5, 7, 9 }, 8);   // 5""")
    dll = d["dll"]
    partes = []
    if dll["c"]:
        partes.append(" y ".join(f"{ok} de {t} pruebas en C con la DLL de {'64' if k == 'win-x64' else '32'} bits"
                                  for k, (t, ok) in sorted(dll["c"].items())))
    if dll["comparacion"]:
        t, ok = dll["comparacion"]
        partes.append(f"{ok} de {t} resultados idénticos entre la DLL y la versión JavaScript con los mismos datos")
    if partes:
        doc.add_paragraph("Verificación: " + "; ".join(partes) + ".")

    doc.add_heading("5.3 Código tomado de otras fuentes", 2)
    doc.add_paragraph(
        "La mayor parte de la librería aplica fórmulas estándar de los libros de la materia. Los algoritmos siguientes se "
        "tomaron de otros autores; en el código cada uno tiene un comentario FUENTE y la lista completa está en FUENTES.md.")
    tabla(doc, ["Función", "Qué se tomó", "Fuente"], [
        ["normalFDA", "Aproximación polinomial de Φ(z)", "Abramowitz y Stegun (1964), fórmula 26.2.17"],
        ["funcionGamma", "Aproximación de Lanczos y fórmula de reflexión", "Lanczos (1964); coeficientes de Wikipedia"],
        ["muestraGamma", "Generador de variables gamma", "Marsaglia y Tsang (2000)"],
        ["muestraNormal", "Transformación de Box–Muller", "Box y Muller (1958)"],
        ["muestraPoisson", "Producto de uniformes hasta e^−λ", "Knuth (1997), TAOCP Vol. 2"],
        ["barajar", "Barajado de Fisher–Yates", "Durstenfeld (1964)"],
        ["crearGenerador", "Generador mulberry32 (copiado)", "Tommy Ettinger, dominio público"],
        ["kMedias", "Inicialización k-means++", "Arthur y Vassilvitskii (2007)"],
        ["percentil", "Interpolación lineal tipo 7", "Hyndman y Fan (1996)"],
        ["histograma", "Regla de Sturges", "Sturges (1926)"],
        ["cajaBigote", "Criterio 1.5 × RIC", "Tukey (1977)"],
    ], anchos=[3.2, 6.3, 6.5])
    doc.add_paragraph(
        "Las librerías externas (ECharts, Chart.js, MathJax, SheetJS, axios y moment.js) se usan solo para dibujar gráficas, "
        "mostrar fórmulas, leer archivos de Excel y manejar fechas; ninguna hace cálculos de probabilidad.")


def construir(d, rutas):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.59), Cm(27.94)
    for lado in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(sec, lado, Cm(2.5))

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
    normal.paragraph_format.space_after = Pt(6)
    for nivel, tam in ((1, 16), (2, 13), (3, 11.5)):
        st = doc.styles[f"Heading {nivel}"]
        st.font.name = "Calibri"
        st.font.size = Pt(tam)
        st.font.bold = True
        st.font.color.rgb = NAVY
        st.paragraph_format.space_before = Pt(14 if nivel == 1 else 10)
        st.paragraph_format.space_after = Pt(6)
        st.paragraph_format.keep_with_next = True

    # ------------------------------------------------ portada
    for _ in range(5):
        doc.add_paragraph()
    t = doc.add_paragraph()
    t.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = t.add_run("Reporte del proyecto de Probabilidad y Estadística")
    r.bold, r.font.size, r.font.color.rgb = True, Pt(24), NAVY
    s = doc.add_paragraph()
    s.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = s.add_run("Implementación y pruebas de 14 conceptos de estadística aplicados a juegos de azar")
    r.font.size = Pt(13)
    for _ in range(4):
        doc.add_paragraph()
    for campo in ("Alumno: [Nombre completo]", "Matrícula: [Matrícula]", "Materia: Probabilidad y Estadística",
                  "Profesor(a): [Nombre]", "Fecha: 8 de diciembre de 2026"):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run(campo).font.size = Pt(12)
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)

    # ------------------------------------------------ 1. introducción
    doc.add_heading("1. Introducción", 1)
    doc.add_paragraph(
        "Este reporte documenta el código y las pruebas de 14 conceptos de estadística: media, mediana, moda, histograma, "
        "varianza, desviación estándar, covarianza, correlación, matriz de correlación, percentiles (cuartiles y deciles), "
        "diagrama de caja y bigote, gráficos XY, ajuste de curvas y análisis de clusters. Todos se implementaron en "
        "JavaScript dentro de un sitio web interactivo cuyo tema son los juegos de azar (dados, ruleta, cartas y apuestas).")
    doc.add_paragraph(
        "Para cada concepto se presenta su definición, la fórmula usada, la función que lo implementa, los casos de prueba "
        "automáticos y un ejemplo resuelto con su gráfica. Los resultados del reporte se generaron ejecutando el mismo código "
        "del proyecto, por lo que coinciden con lo que muestra el sitio.")
    doc.add_paragraph(
        "Además de los 14 conceptos, todos los demás cálculos del sitio (sesgo, curtosis, distribuciones de probabilidad, "
        "simulaciones, juegos, matrices y regresión) se reunieron en la misma librería propia, y la librería se escribió "
        "también en C y se compiló como DLL para que pueda usarse desde cualquier lenguaje de programación común. Los "
        "algoritmos que no son de autoría propia se documentan con su fuente.")

    doc.add_heading("2. Objetivos", 1)
    for obj in (
        "Programar cada concepto como una función reutilizable y probada.",
        "Verificar los resultados contra valores de referencia calculados con NumPy.",
        "Mostrar cada concepto en una página con calculadora y gráfica.",
        "Interpretar los resultados en el contexto de los juegos de azar.",
        "Reunir todos los cálculos del sitio en una librería propia, sin usar librerías externas para calcular.",
        "Compilar la librería como DLL y comprobar que funciona desde Python, C#, Java y C/C++.",
        "Citar la fuente de todo algoritmo o código tomado de libros o de internet."):
        doc.add_paragraph(obj, style="List Bullet")

    # ------------------------------------------------ 3. metodología
    doc.add_heading("3. Metodología", 1)
    doc.add_heading("3.1 Arquitectura del código", 2)
    tabla(doc, ["Archivo", "Función"], [
        ["assets/estadistica.js", "Librería propia: los 14 conceptos y todas las funciones de probabilidad del sitio (sin dependencias)."],
        ["tests/casos.js", f"{sum(p['total'] for p in d['pruebas'].values())} casos de prueba, agrupados por concepto."],
        ["tests/estadistica.test.js", "Ejecuta las pruebas en consola con node --test."],
        ["pruebas.html", "Ejecuta las mismas pruebas en el navegador y muestra la tabla de resultados."],
        ["*.html (una por concepto)", "Calculadora, gráfica (ECharts o Chart.js) y explicación de cada concepto."],
        ["dll/estadistica.c, .h", "La misma librería escrita en C, compilada como estadistica.dll."],
        ["dll/ejemplos/", "Uso de la DLL desde Python, C#, Java, C++, Node.js y Excel VBA."],
        ["FUENTES.md", "Fuentes de los algoritmos tomados de otros autores y de las librerías externas."],
    ], anchos=[5, 11])
    doc.add_paragraph(
        "La librería funciona tanto en el navegador como en Node.js, así que las páginas y las pruebas usan exactamente el "
        "mismo código. Varianza, desviación estándar y covarianza se calculan de forma poblacional (división entre n) y "
        "aceptan la opción { muestral: true } para dividir entre n − 1.")
    doc.add_heading("3.2 Estrategia de pruebas", 2)
    doc.add_paragraph("Cada concepto tiene entre 3 y 5 pruebas de tres tipos:")
    for txt in (
        "Valores de referencia: resultados comparados con NumPy (np.mean, np.var, np.cov, np.corrcoef, np.percentile, "
        "np.histogram, np.polyfit) y SciPy (distribuciones) con tolerancia de 1×10⁻⁹.",
        "Propiedades matemáticas: por ejemplo, cov(x, x) = var(x), r = ±1 en relaciones lineales perfectas, la matriz de "
        "correlación es simétrica con unos en la diagonal y la inercia de k-medias no aumenta al subir k.",
        "Casos límite: arreglos vacíos, valores no numéricos, tamaños distintos y parámetros fuera de rango deben producir un error."):
        doc.add_paragraph(txt, style="List Bullet")
    doc.add_paragraph("Para ejecutar las pruebas:")
    codigo(doc, "npm test          # equivale a: node --test")

    # ------------------------------------------------ 4. conceptos
    doc.add_heading("4. Conceptos", 1)
    A, dd, xy = d["A"], d["dados"], d["xy"]

    doc.add_heading("4.1 Media", 2)
    etiqueta(doc, "Definición.", "Promedio aritmético: la suma de los datos dividida entre su número. Es la medida de tendencia central más usada, pero es sensible a valores extremos.")
    formula(doc, "x̄ = (Σ xᵢ) / n")
    etiqueta(doc, "Implementación:", "media(datos)")
    codigo(doc, """function media(datos) {
    validar(datos);
    return suma(datos) / datos.length;
}""")
    etiqueta(doc, "Ejemplo.", f"Para las {dd['n']} sumas de dos dados de la muestra, x̄ = {fmt(dd['media'])}. El valor teórico para dos dados es 7.")
    tabla_pruebas(doc, d, "Media")

    doc.add_heading("4.2 Mediana", 2)
    etiqueta(doc, "Definición.", "Valor central de los datos ordenados. Si n es par, es el promedio de los dos valores centrales. No se ve afectada por valores extremos.")
    formula(doc, "Me = x₍₍ₙ₊₁₎/₂₎ (n impar);   Me = (x₍ₙ/₂₎ + x₍ₙ/₂₊₁₎) / 2 (n par)")
    etiqueta(doc, "Implementación:", "mediana(datos) ordena una copia del arreglo, sin modificar el original.")
    etiqueta(doc, "Ejemplo.", f"Mediana de [2, 4, 4, 4, 5, 5, 7, 9] = {fmt(A['mediana'])}; de las sumas de dados = {fmt(dd['mediana'])}.")
    tabla_pruebas(doc, d, "Mediana")

    doc.add_heading("4.3 Moda", 2)
    etiqueta(doc, "Definición.", "Valor con mayor frecuencia. Puede haber varias modas (bimodal, multimodal) o ninguna, si todos los valores se repiten igual.")
    etiqueta(doc, "Implementación:", "moda(datos) cuenta frecuencias con un Map y devuelve { modas, frecuencia, sinModa }.")
    etiqueta(doc, "Ejemplo.", f"En las sumas de dados la moda es {dd['moda']['modas'][0]} (aparece {dd['moda']['frecuencia']} veces). En teoría, la suma más probable con dos dados es 7 (6 de 36 combinaciones); en una muestra de 60 lanzamientos el azar puede mover la moda.")
    figura(doc, rutas["centrales"], "Figura 1. Media, mediana y moda de 60 sumas de dos dados.")
    tabla_pruebas(doc, d, "Moda")

    doc.add_heading("4.4 Histograma", 2)
    h = dd["histograma"]
    etiqueta(doc, "Definición.", "Gráfica de barras contiguas que muestra cuántos datos caen en cada clase (intervalo) de igual ancho.")
    formula(doc, "k = ⌈1 + log₂ n⌉ (Sturges),   ancho = (máx − mín) / k")
    etiqueta(doc, "Implementación:", "histograma(datos, { clases }) devuelve, para cada clase, sus límites, marca, frecuencia, frecuencia relativa y acumulada. La última clase es cerrada para incluir el máximo.")
    etiqueta(doc, "Ejemplo.", f"Con n = {dd['n']}, Sturges da k = {len(h['clases'])} clases de ancho {fmt(h['ancho'])}.")
    tabla(doc, ["Clase", "Frecuencia", "Relativa", "Acumulada"],
          [[f"[{fmt(c['desde'], 2)}, {fmt(c['hasta'], 2)}{']' if i == len(h['clases']) - 1 else ')'}", c["frecuencia"],
            f"{c['relativa'] * 100:.1f} %", c["acumulada"]] for i, c in enumerate(h["clases"])], anchos=[5, 3.5, 3.5, 3.5])
    figura(doc, rutas["histograma"], "Figura 2. Histograma de las sumas de dos dados.")
    tabla_pruebas(doc, d, "Histograma")

    doc.add_heading("4.5 Varianza", 2)
    etiqueta(doc, "Definición.", "Promedio de los cuadrados de las desviaciones respecto a la media. Mide la dispersión en unidades al cuadrado.")
    formula(doc, "σ² = Σ (xᵢ − x̄)² / n        s² = Σ (xᵢ − x̄)² / (n − 1)")
    etiqueta(doc, "Implementación:", "varianza(datos, { muestral })")
    codigo(doc, """function varianza(datos, opciones = {}) {
    const muestral = !!opciones.muestral;
    validar(datos, muestral ? 2 : 1);
    const m = media(datos);
    const ss = datos.reduce((acc, v) => acc + (v - m) ** 2, 0);
    return ss / (datos.length - (muestral ? 1 : 0));
}""")
    etiqueta(doc, "Ejemplo.", f"Para [2, 4, 4, 4, 5, 5, 7, 9]: σ² = {fmt(A['varianza'])} y s² = {fmt(A['varianzaMuestral'])}.")
    tabla_pruebas(doc, d, "Varianza")

    doc.add_heading("4.6 Desviación estándar", 2)
    etiqueta(doc, "Definición.", "Raíz cuadrada de la varianza; mide la dispersión en las mismas unidades que los datos.")
    formula(doc, "σ = √σ²")
    etiqueta(doc, "Implementación:", "desviacionEstandar(datos, opciones) = Math.sqrt(varianza(datos, opciones)).")
    etiqueta(doc, "Ejemplo.", f"σ = {fmt(A['desviacion'])}, s = {fmt(A['desviacionMuestral'])}. Para las sumas de dados σ = {fmt(dd['desviacion'])} (teórica: 2.415).")
    figura(doc, rutas["dispersion"], "Figura 3. Datos [2, 4, 4, 4, 5, 5, 7, 9] con la franja media ± σ.")
    tabla_pruebas(doc, d, "Desviación estándar")

    doc.add_heading("4.7 Covarianza", 2)
    etiqueta(doc, "Definición.", "Mide si dos variables varían juntas: positiva si tienden a crecer a la vez, negativa si una crece cuando la otra baja. Depende de las unidades.")
    formula(doc, "Cov(X, Y) = Σ (xᵢ − x̄)(yᵢ − ȳ) / n")
    etiqueta(doc, "Implementación:", "covarianza(x, y, { muestral }) valida que x e y tengan el mismo tamaño.")
    etiqueta(doc, "Ejemplo.", f"Horas jugadas contra dinero perdido de 10 jugadores: Cov = {fmt(xy['covarianza'])} (muestral {fmt(xy['covarianzaMuestral'])}). Es positiva: quien juega más horas pierde más.")
    tabla_pruebas(doc, d, "Covarianza")

    doc.add_heading("4.8 Correlación", 2)
    etiqueta(doc, "Definición.", "Coeficiente de Pearson: la covarianza estandarizada, entre −1 y 1. Mide la fuerza de la relación lineal.")
    formula(doc, "r = Cov(X, Y) / (σₓ · σᵧ)")
    etiqueta(doc, "Implementación:", "correlacion(x, y); lanza un error si alguna variable es constante (σ = 0).")
    etiqueta(doc, "Ejemplo.", f"r = {fmt(xy['correlacion'])} (r² = {fmt(xy['correlacion'] ** 2)}): correlación {xy['interpretacion']}. Correlación no implica causalidad, aunque aquí la relación es lógica: más horas implican más apuestas.")
    figura(doc, rutas["xy"], "Figura 4. Gráfico XY de horas contra pérdida. Los puntos verdes suman a la covarianza y los rojos restan.")
    tabla_pruebas(doc, d, "Correlación")

    doc.add_heading("4.9 Matriz de correlación", 2)
    m = d["matriz"]
    etiqueta(doc, "Definición.", "Matriz cuadrada con la correlación de cada par de variables. Es simétrica y su diagonal vale 1.")
    etiqueta(doc, "Implementación:", "matrizCorrelacion(columnas) recibe un arreglo de variables y aplica correlacion a cada par.")
    etiqueta(doc, "Ejemplo.", "Cinco variables de 12 jugadores de un casino:")
    tabla(doc, [""] + m["nombres"], [[m["nombres"][i]] + [f"{v:.3f}" for v in fila] for i, fila in enumerate(m["valores"])])
    figura(doc, rutas["matriz"], "Figura 5. Mapa de calor de la matriz de correlación.", ancho=12)
    doc.add_paragraph("Horas, apuestas, pérdida y victorias están casi perfectamente correlacionadas (r > 0.99). La edad es la variable menos relacionada con las demás.")
    tabla_pruebas(doc, d, "Matriz de correlación")

    doc.add_heading("4.10 Percentiles: cuartiles y deciles", 2)
    etiqueta(doc, "Definición.", "El percentil p es el valor que deja por debajo al p % de los datos. Los cuartiles son P25, P50 y P75; los deciles, P10 a P90.")
    formula(doc, "pos = 1 + (n − 1)·p/100,   Pₚ = x₍⌊pos⌋₎ + (pos − ⌊pos⌋)·(x₍⌊pos⌋+1₎ − x₍⌊pos⌋₎)")
    etiqueta(doc, "Implementación:", "percentil(datos, p) usa interpolación lineal, el mismo método que Excel (PERCENTIL.INC) y NumPy. cuartiles() y deciles() lo llaman con los porcentajes correspondientes.")
    q = dd["cuartiles"]
    etiqueta(doc, "Ejemplo.", f"Sumas de dados: Q1 = {fmt(q[0])}, Q2 = {fmt(q[1])}, Q3 = {fmt(q[2])}.")
    figura(doc, rutas["deciles"], "Figura 6. Deciles de las sumas de dos dados.")
    tabla_pruebas(doc, d, "Percentiles")

    doc.add_heading("4.11 Diagrama de caja y bigote", 2)
    c = d["caja"]["resumen"]
    etiqueta(doc, "Definición.", "Resume una variable con mínimo, Q1, mediana, Q3 y máximo. Los bigotes llegan al último dato dentro de [Q1 − 1.5·RIC, Q3 + 1.5·RIC] y lo que queda fuera son atípicos (criterio de Tukey).")
    etiqueta(doc, "Implementación:", "cajaBigote(datos) devuelve los cinco números, el RIC, los límites, los bigotes y la lista de atípicos.")
    etiqueta(doc, "Ejemplo.", f"Ganancia de 15 jugadores tras 100 apuestas de 1 en ruleta europea: Q1 = {fmt(c['q1'])}, mediana = {fmt(c['mediana'])}, Q3 = {fmt(c['q3'])}, RIC = {fmt(c['ric'])}. El jugador que ganó {fmt(c['atipicos'][0])} es atípico porque supera {fmt(c['limiteSuperior'])}.")
    figura(doc, rutas["caja"], "Figura 7. Caja y bigote con un valor atípico.")
    tabla_pruebas(doc, d, "Caja y bigote")

    doc.add_heading("4.12 Gráficos XY", 2)
    etiqueta(doc, "Definición.", "Representan pares (x, y) en el plano cartesiano: de dispersión para ver relaciones entre variables y de líneas cuando x es una secuencia (tiempo, rondas).")
    etiqueta(doc, "Implementación:", "datosXY(x, y) valida los datos, forma los pares ordenados por x y calcula los rangos de cada eje. parsearTabla(texto) lee columnas pegadas desde Excel. La página graficosxy.html permite varias series y elegir dispersión, líneas o área.")
    etiqueta(doc, "Ejemplo.", "La Figura 4 es un gráfico XY de dispersión con la recta de tendencia.")
    tabla_pruebas(doc, d, "Gráficos XY")

    doc.add_heading("4.13 Ajuste de curvas", 2)
    aj = d["ajuste"]
    etiqueta(doc, "Definición.", "Método de mínimos cuadrados: se busca el polinomio que minimiza la suma de los errores al cuadrado. R² mide la proporción de la variación explicada.")
    formula(doc, "(XᵀX)·a = Xᵀy,     R² = 1 − Σ(yᵢ − ŷᵢ)² / Σ(yᵢ − ȳ)²")
    etiqueta(doc, "Implementación:", "ajustePolinomial(x, y, grado) arma las ecuaciones normales y las resuelve por eliminación gaussiana con pivoteo parcial (resolverSistema).")
    etiqueta(doc, "Ejemplo.", "Con x dados se vuelven a tirar los que no salieron 6; y es el número esperado de rondas hasta que todos son 6.")
    tabla(doc, ["Grado", "Ecuación", "R²", "ŷ(7)"],
          [[a["grado"], a["ecuacion"], f"{a['r2']:.5f}", f"{a['prediccion7']:.2f}"] for a in aj["ajustes"]], anchos=[1.6, 9, 2.4, 2.4])
    doc.add_paragraph("La parábola ya explica el 99.8 % de la variación. Subir el grado aumenta R², pero puede sobreajustar y extrapolar mal (compara la predicción para 7 dados).")
    figura(doc, rutas["ajuste"], "Figura 8. Ajustes de grado 1, 2 y 3.")
    tabla_pruebas(doc, d, "Ajuste de curvas")

    doc.add_heading("4.14 Análisis de clusters", 2)
    cl = d["clusters"]
    etiqueta(doc, "Definición.", "Agrupa observaciones parecidas sin etiquetas previas. Se usó k-medias: asignar cada punto al centro más cercano, recalcular los centros como promedios y repetir hasta que nada cambie.")
    formula(doc, "Inercia = Σ ‖xᵢ − c₍ₐ₍ᵢ₎₎‖²")
    etiqueta(doc, "Implementación:", "kMedias(puntos, k, { semilla }) con inicialización k-means++ y un generador pseudoaleatorio con semilla (mulberry32) para que los resultados sean reproducibles. codo(puntos, kMax) calcula la inercia para cada k.")
    etiqueta(doc, "Ejemplo.", f"32 jugadores descritos por apuesta promedio y sesiones al mes, con variables estandarizadas (z-score) y k = 3. Convergió en {cl['iteraciones']} iteraciones:")
    nombres = {0: "", 1: "", 2: ""}
    tabla(doc, ["Grupo", "Jugadores", "Apuesta promedio", "Sesiones / mes"],
          [[f"Grupo {j + 1}", cl["tamanos"][j], f"{cl['centros'][j][0]:.2f}", f"{cl['centros'][j][1]:.2f}"] for j in range(3)], anchos=[3, 3, 5, 5])
    doc.add_paragraph("Se distinguen tres perfiles: jugadores casuales (apuestas bajas y pocas sesiones), frecuentes (muchas sesiones) y de apuestas altas. En la gráfica del codo, la inercia deja de bajar mucho a partir de k = 3.")
    figura(doc, rutas["clusters"], "Figura 9. Grupos encontrados (las X son los centros) y método del codo.")
    tabla_pruebas(doc, d, "Análisis de clusters")

    # ------------------------------------------------ 5. librería y DLL
    seccion_libreria_dll(doc, d)

    # ------------------------------------------------ 6. resultados
    doc.add_heading("6. Resultados de las pruebas", 1)
    total = sum(p["total"] for p in d["pruebas"].values())
    ok = sum(p["aprobadas"] for p in d["pruebas"].values())
    doc.add_paragraph(f"Se ejecutaron {total} pruebas automáticas y aprobaron {ok}.")
    tabla(doc, ["#", "Concepto", "Pruebas", "Aprobadas"],
          [[i + 1, k, v["total"], v["aprobadas"]] for i, (k, v) in enumerate(d["pruebas"].items())] + [["", "Total", total, ok]],
          anchos=[1.2, 8, 3, 3])
    dll = d["dll"]
    if dll["c"] or dll["comparacion"]:
        doc.add_paragraph("Pruebas de la DLL:")
        filas = [[f"Pruebas en C ({'64' if k == 'win-x64' else '32'} bits)", t, o] for k, (t, o) in sorted(dll["c"].items())]
        if dll["comparacion"]:
            filas.append(["Misma respuesta que la versión JavaScript", *dll["comparacion"]])
        tabla(doc, ["Verificación", "Casos", "Correctos"], filas, anchos=[10, 3, 3])

    # ------------------------------------------------ 6. conclusiones
    doc.add_heading("7. Conclusiones", 1)
    doc.add_paragraph(
        "Los 14 conceptos quedaron implementados en una sola librería y verificados con pruebas automáticas cuyos valores "
        "esperados coinciden con NumPy. Tener las mismas funciones en las páginas y en las pruebas garantiza que lo que el "
        "usuario ve en el sitio es el código probado.")
    doc.add_paragraph(
        "Aplicados a juegos de azar, los conceptos muestran la misma idea desde varios ángulos: la media y la desviación "
        "describen el resultado típico y su variabilidad, la caja y bigote detecta al jugador con suerte excepcional, la "
        "correlación confirma que más tiempo de juego implica más pérdida, y el análisis de clusters separa perfiles de jugadores.")
    doc.add_paragraph(
        "Reunir todos los cálculos en una librería propia hizo que las páginas solo se encarguen de leer datos y dibujar, "
        "y permitió encontrar errores que estaban escondidos en el código de cada página (por ejemplo, la división de "
        "matrices que en realidad multiplicaba). Compilar la misma lógica como DLL demuestra que la librería no depende "
        "del navegador: con la interfaz en C se puede usar desde casi cualquier lenguaje y da exactamente los mismos resultados.")
    doc.add_heading("7.1 Reflexión personal", 2)
    for parrafo in (
        "Este proyecto me ayudó a entender que saber una fórmula no es lo mismo que saber programarla. Al escribir cada "
        "función tuve que decidir detalles que en clase pasan desapercibidos, como dividir entre n o entre n − 1 en la "
        "varianza, o qué método de interpolación usar en los percentiles, y comprobar con NumPy que mis resultados fueran "
        "correctos me dio mucha más confianza en lo que estaba haciendo.",
        "Lo que más trabajo me costó fue el ajuste de curvas y el análisis de clusters, porque no basta con aplicar una "
        "fórmula: hay que armar y resolver un sistema de ecuaciones, o repetir un proceso hasta que los grupos dejen de "
        "cambiar. Lo resolví dividiendo cada problema en funciones pequeñas y probando cada una por separado. También "
        "aprendí que reunir todos los cálculos en una sola librería hace más fácil encontrar errores, y que convertirla en "
        "DLL permite reutilizar el mismo trabajo desde otros lenguajes.",
        "Ver los conceptos aplicados a juegos de azar me hizo notar algo importante: aunque una persona tenga una racha de "
        "suerte, el valor esperado siempre favorece a la casa. Como mejora, me gustaría agregar más pruebas con datos reales "
        "y crear una versión de la librería que se pueda instalar directamente con pip o npm."):
        doc.add_paragraph(parrafo)

    doc.add_heading("8. Referencias", 1)
    for ref in (
        "Montgomery, D. C. y Runger, G. C. (2018). Applied Statistics and Probability for Engineers (7.ª ed.). Wiley.",
        "Walpole, R. E., Myers, R. H., Myers, S. L. y Ye, K. (2012). Probabilidad y estadística para ingeniería y ciencias (9.ª ed.). Pearson.",
        "Tukey, J. W. (1977). Exploratory Data Analysis. Addison-Wesley.",
        "Arthur, D. y Vassilvitskii, S. (2007). k-means++: The advantages of careful seeding. Proceedings of SODA, 1027–1035.",
        "Harris, C. R. et al. (2020). Array programming with NumPy. Nature, 585, 357–362.",
        "Virtanen, P. et al. (2020). SciPy 1.0: Fundamental algorithms for scientific computing in Python. Nature Methods, 17, 261–272.",
        "Abramowitz, M. y Stegun, I. A. (1964). Handbook of Mathematical Functions, fórmula 26.2.17. National Bureau of Standards.",
        "Lanczos, C. (1964). A precision approximation of the gamma function. SIAM Journal on Numerical Analysis, Serie B, 1, 86–96. Coeficientes tomados de https://en.wikipedia.org/wiki/Lanczos_approximation",
        "Marsaglia, G. y Tsang, W. W. (2000). A simple method for generating gamma variables. ACM Transactions on Mathematical Software, 26(3), 363–372.",
        "Box, G. E. P. y Muller, M. E. (1958). A note on the generation of random normal deviates. Annals of Mathematical Statistics, 29(2), 610–611.",
        "Knuth, D. E. (1997). The Art of Computer Programming, Vol. 2 (3.ª ed.), sección 3.4.1. Addison-Wesley.",
        "Durstenfeld, R. (1964). Algorithm 235: Random permutation. Communications of the ACM, 7(7), 420.",
        "Ettinger, T. Generador mulberry32 (dominio público): https://gist.github.com/tommyettinger/46a874533244883189143505d203312c",
        "Hyndman, R. J. y Fan, Y. (1996). Sample quantiles in statistical packages. The American Statistician, 50(4), 361–365.",
        "Sturges, H. A. (1926). The choice of a class interval. Journal of the American Statistical Association, 21(153), 65–66.",
        "Documentación de Apache ECharts: https://echarts.apache.org/",
        "Documentación de Chart.js: https://www.chartjs.org/",
        "Zig, compilador usado para generar la DLL: https://ziglang.org/"):
        doc.add_paragraph(ref, style="List Number")

    doc.core_properties.author = ""
    doc.core_properties.title = "Reporte del proyecto de Probabilidad y Estadística"
    doc.save(SALIDA)


def exportar_pdf():
    """Convierte el .docx a PDF con Microsoft Word (solo Windows con Word instalado).
    El PDF es el que se muestra en reporte.html; si no hay Word, se conserva el PDF anterior."""
    pdf = SALIDA.with_suffix(".pdf")
    script = (
        "$w = New-Object -ComObject Word.Application; $w.Visible = $false; "
        f"$d = $w.Documents.Open('{SALIDA}', $false, $true); "
        f"$d.SaveAs([ref] '{pdf}', [ref] 17); $d.Close([ref] 0); $w.Quit()"
    )
    try:
        subprocess.run(["powershell", "-NoProfile", "-Command", script], check=True, capture_output=True, timeout=180)
        return pdf if pdf.exists() else None
    except Exception:
        return None


if __name__ == "__main__":
    datos = cargar_datos()
    construir(datos, figuras(datos))
    print("Reporte generado en", SALIDA)
    pdf = exportar_pdf()
    print("PDF generado en", pdf) if pdf else print("No se pudo generar el PDF (se necesita Microsoft Word).")
