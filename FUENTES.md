# Fuentes y créditos

Todo el código de cálculo del proyecto vive en la **librería propia**:

- `assets/estadistica.js`: versión JavaScript, la que usan las páginas.
- `dll/estadistica.c`: versión en C, que se compila como `estadistica.dll`.

Las páginas solo leen datos, llaman a `Estadistica.*` y dibujan.

La mayoría de las funciones aplican fórmulas estándar de cualquier libro de probabilidad y estadística: media, mediana, moda, varianza, covarianza, combinaciones, funciones de probabilidad, valor esperado, matrices y mínimos cuadrados. Se implementaron desde la definición.

Los métodos de la tabla siguiente se tomaron de libros, artículos o sitios de internet. En el código cada uno lleva un comentario `FUENTE:` junto a la función.

## Algoritmos y métodos tomados de otras fuentes

| Función de la librería | Qué se tomó | Fuente |
|---|---|---|
| `normalFDA` | Aproximación polinomial de Φ(z): constantes b1…b5 y p = 0.2316419; error < 7.5·10⁻⁸ | Abramowitz, M. y Stegun, I. A. (1964). *Handbook of Mathematical Functions*, fórmula 26.2.17, p. 932. National Bureau of Standards. |
| `funcionGamma` | Aproximación de Lanczos con g = 7 y 9 coeficientes, más la fórmula de reflexión Γ(z)Γ(1−z) = π/sen(πz) | Coeficientes copiados del ejemplo de Wikipedia, "Lanczos approximation": https://en.wikipedia.org/wiki/Lanczos_approximation. Método original: Lanczos, C. (1964). *SIAM Journal on Numerical Analysis*, Serie B, 1, 86–96. |
| `muestraGamma` | Generador de variables Gamma, con el aumento U^(1/k) para k < 1 | Marsaglia, G. y Tsang, W. W. (2000). "A Simple Method for Generating Gamma Variables". *ACM Transactions on Mathematical Software*, 26(3), 363–372. |
| `muestraNormal` | Transformación de Box–Muller | Box, G. E. P. y Muller, M. E. (1958). "A Note on the Generation of Random Normal Deviates". *Annals of Mathematical Statistics*, 29(2), 610–611. |
| `muestraPoisson` | Multiplicar uniformes hasta bajar de e^−λ | Knuth, D. E. (1997). *The Art of Computer Programming*, Vol. 2, 3.ª ed., sección 3.4.1. Addison-Wesley. |
| `barajar` | Barajado de Fisher–Yates en la versión de Durstenfeld | Durstenfeld, R. (1964). "Algorithm 235: Random permutation". *Communications of the ACM*, 7(7), 420. |
| `crearGenerador` (interno: `generador`) | Generador pseudoaleatorio *mulberry32*: constantes y operaciones copiadas, solo se cambiaron los nombres | Tommy Ettinger, dominio público: https://gist.github.com/tommyettinger/46a874533244883189143505d203312c |
| `kMedias` | Inicialización *k-means++* | Arthur, D. y Vassilvitskii, S. (2007). "k-means++: The Advantages of Careful Seeding". *Proc. 18th ACM-SIAM SODA*, 1027–1035. |
| `kMedias` | Algoritmo de k-medias (iteración de Lloyd) | Lloyd, S. P. (1982). "Least squares quantization in PCM". *IEEE Trans. Information Theory*, 28(2), 129–137. |
| `histograma` | Regla de Sturges para el número de clases | Sturges, H. A. (1926). "The Choice of a Class Interval". *JASA*, 21(153), 65–66. |
| `percentil`, `cuartiles`, `deciles` | Interpolación lineal, "tipo 7"; da el mismo resultado que Excel PERCENTIL.INC y NumPy | Hyndman, R. J. y Fan, Y. (1996). "Sample Quantiles in Statistical Packages". *The American Statistician*, 50(4), 361–365. |
| `cajaBigote` | Bigotes y datos atípicos con 1.5 × RIC | Tukey, J. W. (1977). *Exploratory Data Analysis*. Addison-Wesley. |
| `resolverSistema`, `inversa`, `determinante` | Eliminación de Gauss y Gauss–Jordan con pivoteo parcial | Burden, R. L. y Faires, J. D. *Análisis numérico*, cap. 6 (método estándar). |
| `manosPoker` | Conteo de cada jugada de póker con combinaciones | Conteo clásico, comprobable en https://en.wikipedia.org/wiki/Poker_probability |
| `comparar.html` (datos) | Probabilidad de ganar en la línea de pase de craps: 244/495 | https://en.wikipedia.org/wiki/Craps (probabilidades de la apuesta "Pass line") |

Los valores esperados de las pruebas (`tests/casos.js`) se calcularon aparte con **NumPy** y **SciPy** de Python, para comprobar que la librería da los mismos resultados.

## Librerías externas (solo para gráficas, fórmulas e importar archivos)

Ninguna de estas librerías hace cálculos de probabilidad en el proyecto.

| Librería | Uso en el proyecto | Licencia | Sitio |
|---|---|---|---|
| Apache ECharts 5 (+ echarts-gl) | Gráficas: histograma, caja y bigote, dispersión, mapa de calor, 3D | Apache-2.0 | https://echarts.apache.org |
| Chart.js | Gráficas de las distribuciones y de los juegos | MIT | https://www.chartjs.org |
| MathJax 2.7.7 | Mostrar fórmulas en notación matemática | Apache-2.0 | https://www.mathjax.org |
| SheetJS (xlsx) | Leer archivos de Excel que sube el usuario | Apache-2.0 | https://sheetjs.com |
| axios | Descargar los datos de las series de tiempo | MIT | https://axios-http.com |
| moment.js | Formatear fechas en las series de tiempo | MIT | https://momentjs.com |

Se cargan desde los CDN públicos jsDelivr (https://www.jsdelivr.com) y cdnjs (https://cdnjs.com).

**math.js ya no se usa:** las inversas, los sistemas de ecuaciones, la media, la desviación, el mínimo y el máximo que hacía ahora los calcula la librería propia. Tampoco se usa el plugin *ecStat* de ECharts para la regresión.

## Imágenes externas

Estas páginas muestran imágenes que se cargan directamente de otros sitios. No son de autoría propia:

| Página | Imagen | Origen |
|---|---|---|
| `datos.html` | Ejemplo de histograma | https://www.aiteco.com/webgestion/wp-content/uploads/ejemplo-histograma.jpg |
| `datos.html` | Diagrama de caja | https://tudashboard.com/wp-content/uploads/2021/07/diagrama-de-caja.jpg |
| `Varianza.html` | Ejemplo gráfico de la varianza | Miniatura de Google Imágenes (encrypted-tbn0.gstatic.com); sitio original desconocido |
| `desviacionestandar.html` | Ejemplo gráfico de la desviación estándar | Miniatura de Google Imágenes (encrypted-tbn0.gstatic.com); sitio original desconocido |

> Recomendación: en las dos miniaturas de Google no se conoce al autor. Conviene buscar la página original para citarla, o cambiarlas por una gráfica hecha con la librería propia.

## Herramientas de compilación de la DLL

- **Zig 0.17** (https://ziglang.org, licencia MIT). Se usa solo como compilador de C (`zig cc`) para generar `estadistica.dll` de 64 y 32 bits. Se instaló con `pip install ziglang`.
