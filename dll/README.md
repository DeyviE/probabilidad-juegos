# Librería propia como DLL

`estadistica.c` es la versión en C de la librería del proyecto (`assets/estadistica.js`). Tiene las mismas funciones y da los mismos resultados. Se compila como:

| Carpeta | Archivo | Para |
|---|---|---|
| `bin/win-x64/` | `estadistica.dll` (+ `estadistica.lib` para enlazar desde C/C++) | Windows de 64 bits: Python, Java, .NET, Excel 64 bits, Node… |
| `bin/win-x86/` | `estadistica.dll` (+ `.lib`) | Programas de Windows de 32 bits |
| `bin/linux-x64/`, `bin/linux-arm64/` | `libestadistica.so` | Linux |
| `bin/macos-x64/`, `bin/macos-arm64/` | `libestadistica.dylib` | macOS Intel y Apple Silicon |

Un programa de 64 bits necesita la DLL de 64 bits, y uno de 32 bits la de 32. Si se mezclan, el programa marca un error al cargarla, por ejemplo *"%1 is not a valid Win32 application"*.

## Archivos

```
dll/
├── estadistica.h        ← interfaz: lista de funciones y cómo se llaman
├── estadistica.c        ← implementación
├── compilar.py          ← compila para todas las plataformas
├── pruebas.c            ← 41 pruebas en C con los valores de NumPy/SciPy
├── comparar_con_js.py   ← verifica que la DLL y la versión JS den lo mismo
├── bin/                 ← DLL y bibliotecas ya compiladas
└── ejemplos/
    ├── python/          ← ctypes (incluido en Python)
    ├── csharp/          ← P/Invoke (.NET Framework o .NET 6+)
    ├── java/            ← java.lang.foreign (Java 22+, sin JNA)
    ├── cpp/             ← C++ con el encabezado
    ├── node/            ← Node.js con el paquete koffi
    └── vba/             ← Excel (VBA de 64 bits)
```

## Cómo se usa la interfaz

- **Arreglos:** puntero + longitud, por ejemplo `est_media(const double *x, int n)`.
- **Matrices:** arreglo plano por renglones: `A[i*columnas + j]`.
- **Funciones que devuelven un número:** regresan `NaN` si hay un error, por ejemplo una probabilidad fuera de [0, 1].
- **Funciones que llenan arreglos:** devuelven `0` si todo salió bien o un código `EST_ERR_*` si no. El arreglo de salida lo reserva quien llama.
- **Detalle del error:** `est_ultimo_error()` da el código y `est_mensaje_error()` el texto.
- **Convención de llamada:** `cdecl`.
- **Varianza y desviación:** `muestral = 0` divide entre n, `muestral = 1` entre n − 1.

| Concepto | Función |
|---|---|
| Media, mediana, moda | `est_media`, `est_mediana`, `est_moda` |
| Histograma | `est_histograma`, `est_clases_sturges` |
| Varianza, desviación estándar | `est_varianza`, `est_desviacion_estandar` |
| Covarianza, correlación, matriz de correlación | `est_covarianza`, `est_correlacion`, `est_matriz_correlacion` |
| Percentiles, cuartiles, deciles | `est_percentil`, `est_cuartiles`, `est_deciles` |
| Caja y bigote | `est_caja_bigote` |
| Gráficos XY | `est_datos_xy` |
| Ajuste de curvas | `est_ajuste_polinomial`, `est_regresion_lineal`, `est_ajuste_plano`, `est_minimos_cuadrados` |
| Clusters | `est_kmedias` |
| Sesgo, curtosis, datos agrupados | `est_sesgo`, `est_curtosis`, `est_media_ponderada`, `est_varianza_ponderada` |
| Combinatoria | `est_factorial`, `est_combinaciones`, `est_permutaciones` |
| Distribuciones | `est_*_pmf`, `est_*_fda`, `est_*_pdf`, `est_gamma`, `est_momentos` |
| Simulación | `est_semilla`, `est_aleatorio`, `est_muestra_*`, `est_barajar` |
| Juegos | `est_valor_esperado`, `est_suma_dados` |
| Matrices | `est_matriz_suma`, `_resta`, `_multiplicar`, `_transpuesta`, `_determinante`, `_inversa`, `_division` |

## Compilar

Se necesita Python y el compilador de C de Zig, que se instala con pip:

```powershell
pip install ziglang
python compilar.py            # todas las plataformas
python compilar.py win-x64    # solo una
```

Con Visual Studio también se puede compilar solo para Windows, desde "x64 Native Tools Command Prompt":

```powershell
cl /O2 /LD /DESTADISTICA_EXPORTS estadistica.c /Fe:estadistica.dll
```

## Probar

```powershell
# Pruebas en C (41 casos, DLL de 64 y de 32 bits)
python compilar.py pruebas

# Misma respuesta que la versión JavaScript (25 comparaciones)
python comparar_con_js.py
```

Resultados en esta computadora:

| Lenguaje | Resultado |
|---|---|
| C, 64 y 32 bits | 41/41 |
| `comparar_con_js.py` | 25/25 iguales |
| Python (`ejemplos/python/ejemplo.py`, coincide con NumPy) | correcto |
| C#, 64 y 32 bits | correcto |
| Java 22 | correcto |
| C++ | correcto |

**No probados aquí:** los ejemplos de Node (requiere `npm install koffi`) y de VBA (requiere Excel de 64 bits). Las versiones de Linux y macOS se compilaron pero no se ejecutaron, porque esta computadora es Windows.

## Ejemplos rápidos

**Python**
```python
from estadistica_dll import Estadistica
e = Estadistica()
e.media([2, 4, 4, 4, 5, 5, 7, 9])          # 5.0
e.binomial_pmf(3, 10, 0.3)                  # 0.2668…
```

**C#**
```csharp
[DllImport("estadistica.dll", CallingConvention = CallingConvention.Cdecl)]
static extern double est_media(double[] x, int n);
```

**Java 22+**
```java
var media = Linker.nativeLinker().downcallHandle(lib.find("est_media").orElseThrow(),
        FunctionDescriptor.of(JAVA_DOUBLE, ADDRESS, JAVA_INT));
```

**Otros lenguajes**
- **Go:** con `cgo` e `#include "estadistica.h"`.
- **Rust:** con `extern "C"` y `#[link(name = "estadistica")]`.
- **R:** con un pequeño contenedor `.Call` en C.
- **MATLAB:** con `loadlibrary('estadistica.dll','estadistica.h')`.
- **Delphi / Pascal:** con `external 'estadistica.dll' cdecl`.
