"""
Ejemplo: usar la librería propia (DLL) desde Python y comparar con NumPy.

    python ejemplo.py
"""
from estadistica_dll import Estadistica, ErrorEstadistica

e = Estadistica()
print(e.version())

ganancias = [2, 4, 4, 4, 5, 5, 7, 9]
print('media              ', e.media(ganancias))
print('mediana            ', e.mediana(ganancias))
print('moda               ', e.moda(ganancias))
print('histograma         ', e.histograma(ganancias))
print('varianza (pobl.)   ', e.varianza(ganancias))
print('desviacion (muest.)', e.desviacion_estandar(ganancias, muestral=True))
print('cuartiles          ', e.cuartiles(ganancias))
print('deciles            ', e.deciles(ganancias))
print('caja y bigote      ', e.caja_bigote([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]))
print('sesgo / curtosis   ', e.sesgo(ganancias), e.curtosis(ganancias))

x, y = [1, 2, 3, 4, 5], [2, 4, 5, 4, 5]
print('covarianza         ', e.covarianza(x, y, muestral=True))
print('correlacion        ', e.correlacion(x, y))
print('matriz correlacion ', e.matriz_correlacion([x, y, [5, 4, 3, 2, 1]]))
print('regresion lineal   ', e.regresion_lineal(x, y))
print('parabola           ', e.ajuste_polinomial([0, 1, 2, 3, 4], [1.1, 1.9, 5.2, 9.8, 17.1], 2))
print('k-medias           ', e.kmedias([[1, 1], [1.5, 2], [2, 1], [1, 1.8], [10, 10], [10.5, 11], [11, 10], [10, 10.7]], 2, semilla=7))

print('C(52, 5)           ', e.combinaciones(52, 5))
print('Binomial(3; 10,0.3)', e.binomial_pmf(3, 10, 0.3))
print('Normal Phi(1.96)   ', e.normal_fda(1.96))
print('momentos Poisson(4)', e.momentos('poisson', 4))
print('P(dos dados = 7)   ', e.suma_dados(2)[7])
print('EV ruleta (1/37)   ', e.valor_esperado(1 / 37, 35))
print('inversa            ', e.inversa([[4, 7], [2, 6]]))

try:
    e.binomial_pmf(1, 5, 1.5)
except ErrorEstadistica as err:
    print('error controlado   ', err)

# Comparación con NumPy (si está instalado)
try:
    import numpy as np
    assert abs(e.varianza(ganancias, True) - np.var(ganancias, ddof=1)) < 1e-12
    assert abs(e.percentil(ganancias, 90) - np.percentile(ganancias, 90)) < 1e-12
    assert abs(e.correlacion(x, y) - np.corrcoef(x, y)[0, 1]) < 1e-12
    print('\nLos resultados coinciden con NumPy.')
except ImportError:
    pass
