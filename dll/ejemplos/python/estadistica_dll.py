"""
Envoltura en Python de la librería propia (estadistica.dll / .so / .dylib) usando ctypes,
que viene incluido en Python: no hay que instalar nada.

    from estadistica_dll import Estadistica
    e = Estadistica()
    e.media([1, 2, 3])
"""
import ctypes as C
import os
import platform
import struct
import sys

_BIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'bin')


def _ruta_por_defecto():
    bits = struct.calcsize('P') * 8
    maquina = platform.machine().lower()
    if sys.platform == 'win32':
        return os.path.join(_BIN, 'win-x64' if bits == 64 else 'win-x86', 'estadistica.dll')
    arm = maquina in ('arm64', 'aarch64')
    if sys.platform == 'darwin':
        return os.path.join(_BIN, 'macos-arm64' if arm else 'macos-x64', 'libestadistica.dylib')
    return os.path.join(_BIN, 'linux-arm64' if arm else 'linux-x64', 'libestadistica.so')


class ErrorEstadistica(Exception):
    pass


D, I, P_D, P_I = C.c_double, C.c_int, C.POINTER(C.c_double), C.POINTER(C.c_int)


class Estadistica:
    def __init__(self, ruta=None):
        self.lib = C.CDLL(os.path.abspath(ruta or _ruta_por_defecto()))
        firmas = {
            'est_version': (C.c_char_p, []), 'est_mensaje_error': (C.c_char_p, []), 'est_ultimo_error': (I, []),
            'est_media': (D, [P_D, I]), 'est_mediana': (D, [P_D, I]), 'est_moda': (I, [P_D, I, P_D, P_I]),
            'est_clases_sturges': (I, [I]), 'est_histograma': (I, [P_D, I, I, P_D, P_I]),
            'est_varianza': (D, [P_D, I, I]), 'est_desviacion_estandar': (D, [P_D, I, I]),
            'est_covarianza': (D, [P_D, P_D, I, I]), 'est_correlacion': (D, [P_D, P_D, I]),
            'est_matriz_correlacion': (I, [P_D, I, I, P_D]),
            'est_percentil': (D, [P_D, I, D]), 'est_cuartiles': (I, [P_D, I, P_D]), 'est_deciles': (I, [P_D, I, P_D]),
            'est_caja_bigote': (I, [P_D, I, P_D, P_D]),
            'est_ajuste_polinomial': (I, [P_D, P_D, I, I, P_D, P_D]), 'est_regresion_lineal': (I, [P_D, P_D, I, P_D]),
            'est_kmedias': (I, [P_D, I, I, I, C.c_uint32, I, P_I, P_D, P_D]),
            'est_sesgo': (D, [P_D, I]), 'est_curtosis': (D, [P_D, I]),
            'est_combinaciones': (D, [I, I]), 'est_factorial': (D, [I]),
            'est_binomial_pmf': (D, [I, I, D]), 'est_poisson_pmf': (D, [I, D]), 'est_poisson_fda': (D, [I, D]),
            'est_hipergeometrica_pmf': (D, [I, I, I, I]), 'est_normal_pdf': (D, [D, D, D]), 'est_normal_fda': (D, [D, D, D]),
            'est_exponencial_fda': (D, [D, D]), 'est_gamma': (D, [D]),
            'est_momentos': (I, [C.c_char_p, D, D, D, P_D, P_D]),
            'est_semilla': (None, [C.c_uint32]), 'est_muestra_normal': (D, [D, D]), 'est_muestra_poisson': (I, [D]),
            'est_valor_esperado': (D, [D, D]), 'est_suma_dados': (I, [I, I, P_D]),
            'est_matriz_inversa': (I, [P_D, I, P_D]), 'est_matriz_determinante': (D, [P_D, I]),
        }
        for nombre, (res, args) in firmas.items():
            f = getattr(self.lib, nombre)
            f.restype, f.argtypes = res, args

    # ----- utilidades -----
    @staticmethod
    def _arr(valores):
        valores = [float(v) for v in valores]
        return (D * len(valores))(*valores), len(valores)

    def _revisar_double(self, r):
        if r != r:  # NaN
            raise ErrorEstadistica(self.lib.est_mensaje_error().decode())
        return r

    def _revisar_int(self, codigo):
        if codigo != 0:
            raise ErrorEstadistica(self.lib.est_mensaje_error().decode())

    def version(self):
        return self.lib.est_version().decode()

    # ----- 14 conceptos -----
    def media(self, x):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_media(a, n))

    def mediana(self, x):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_mediana(a, n))

    def moda(self, x):
        a, n = self._arr(x)
        modas, f = (D * n)(), I()
        k = self.lib.est_moda(a, n, modas, C.byref(f))
        if k < 0: raise ErrorEstadistica(self.lib.est_mensaje_error().decode())
        return list(modas[:k]), f.value

    def histograma(self, x, clases=0):
        a, n = self._arr(x)
        k = clases or self.lib.est_clases_sturges(n)
        lim, fr = (D * (k + 1))(), (I * k)()
        k = self.lib.est_histograma(a, n, clases, lim, fr)
        if k < 0: raise ErrorEstadistica(self.lib.est_mensaje_error().decode())
        return list(lim[:k + 1]), list(fr[:k])

    def varianza(self, x, muestral=False):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_varianza(a, n, int(muestral)))

    def desviacion_estandar(self, x, muestral=False):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_desviacion_estandar(a, n, int(muestral)))

    def covarianza(self, x, y, muestral=False):
        a, n = self._arr(x); b, _ = self._arr(y)
        if len(x) != len(y): raise ErrorEstadistica('x e y deben tener el mismo tamaño')
        return self._revisar_double(self.lib.est_covarianza(a, b, n, int(muestral)))

    def correlacion(self, x, y):
        a, n = self._arr(x); b, _ = self._arr(y)
        if len(x) != len(y): raise ErrorEstadistica('x e y deben tener el mismo tamaño')
        return self._revisar_double(self.lib.est_correlacion(a, b, n))

    def matriz_correlacion(self, columnas):
        v, n = len(columnas), len(columnas[0])
        a, _ = self._arr([valor for col in columnas for valor in col])
        salida = (D * (v * v))()
        self._revisar_int(self.lib.est_matriz_correlacion(a, v, n, salida))
        return [list(salida[i * v:(i + 1) * v]) for i in range(v)]

    def percentil(self, x, p):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_percentil(a, n, p))

    def cuartiles(self, x):
        a, n = self._arr(x); s = (D * 3)(); self._revisar_int(self.lib.est_cuartiles(a, n, s)); return list(s)

    def deciles(self, x):
        a, n = self._arr(x); s = (D * 9)(); self._revisar_int(self.lib.est_deciles(a, n, s)); return list(s)

    def caja_bigote(self, x):
        a, n = self._arr(x)
        s, atip = (D * 10)(), (D * n)()
        k = self.lib.est_caja_bigote(a, n, s, atip)
        if k < 0: raise ErrorEstadistica(self.lib.est_mensaje_error().decode())
        claves = ['minimo', 'q1', 'mediana', 'q3', 'maximo', 'ric', 'limite_inferior', 'limite_superior',
                  'bigote_inferior', 'bigote_superior']
        r = dict(zip(claves, s)); r['atipicos'] = list(atip[:k]); return r

    def ajuste_polinomial(self, x, y, grado):
        a, n = self._arr(x); b, _ = self._arr(y)
        coef, r2 = (D * (grado + 1))(), D()
        self._revisar_int(self.lib.est_ajuste_polinomial(a, b, n, grado, coef, C.byref(r2)))
        return list(coef), r2.value

    def regresion_lineal(self, x, y):
        a, n = self._arr(x); b, _ = self._arr(y); s = (D * 3)()
        self._revisar_int(self.lib.est_regresion_lineal(a, b, n, s))
        return {'pendiente': s[0], 'intercepto': s[1], 'r2': s[2]}

    def kmedias(self, puntos, k, semilla=42, iteraciones=100):
        n, d = len(puntos), len(puntos[0])
        a, _ = self._arr([v for p in puntos for v in p])
        asig, cent, inercia = (I * n)(), (D * (k * d))(), D()
        it = self.lib.est_kmedias(a, n, d, k, semilla, iteraciones, asig, cent, C.byref(inercia))
        if it < 0: raise ErrorEstadistica(self.lib.est_mensaje_error().decode())
        return {'asignaciones': list(asig), 'centroides': [list(cent[j * d:(j + 1) * d]) for j in range(k)],
                'inercia': inercia.value, 'iteraciones': it}

    # ----- adicionales -----
    def sesgo(self, x):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_sesgo(a, n))

    def curtosis(self, x):
        a, n = self._arr(x); return self._revisar_double(self.lib.est_curtosis(a, n))

    def combinaciones(self, n, k): return self._revisar_double(self.lib.est_combinaciones(n, k))
    def binomial_pmf(self, k, n, p): return self._revisar_double(self.lib.est_binomial_pmf(k, n, p))
    def poisson_pmf(self, k, lam): return self._revisar_double(self.lib.est_poisson_pmf(k, lam))
    def hipergeometrica_pmf(self, k, N, K, n): return self._revisar_double(self.lib.est_hipergeometrica_pmf(k, N, K, n))
    def normal_fda(self, x, mu=0, sigma=1): return self._revisar_double(self.lib.est_normal_fda(x, mu, sigma))
    def gamma(self, z): return self._revisar_double(self.lib.est_gamma(z))
    def valor_esperado(self, p, pago): return self._revisar_double(self.lib.est_valor_esperado(p, pago))

    def momentos(self, distribucion, a, b=0, c=0):
        m, v = D(), D()
        self._revisar_int(self.lib.est_momentos(distribucion.encode(), a, b, c, C.byref(m), C.byref(v)))
        return m.value, v.value

    def suma_dados(self, n, caras=6):
        s = (D * (n * caras + 1))()
        self._revisar_int(self.lib.est_suma_dados(n, caras, s))
        return list(s)

    def semilla(self, s): self.lib.est_semilla(s)
    def muestra_normal(self, mu=0, sigma=1): return self.lib.est_muestra_normal(mu, sigma)

    def inversa(self, M):
        n = len(M); a, _ = self._arr([v for f in M for v in f]); r = (D * (n * n))()
        self._revisar_int(self.lib.est_matriz_inversa(a, n, r))
        return [list(r[i * n:(i + 1) * n]) for i in range(n)]
