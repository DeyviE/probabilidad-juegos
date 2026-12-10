"""
Comprueba que la DLL (C) y assets/estadistica.js (JavaScript) den los mismos resultados.
Necesita Node.js para ejecutar la versión JS.

    python comparar_con_js.py
"""
import json
import os
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, 'ejemplos', 'python'))
from estadistica_dll import Estadistica  # noqa: E402

A = [2, 4, 4, 4, 5, 5, 7, 9, 12.5, -3, 0.25]
X, Y = [1, 2, 3, 4, 5, 6.5], [2, 4, 5, 4, 5, 9]
PTS = [[1, 1], [1.5, 2], [2, 1], [1, 1.8], [10, 10], [10.5, 11], [11, 10], [10, 10.7], [5, 5], [6, 4.5]]

JS = r"""
const E = require(process.argv[1]);
const [A, X, Y, PTS] = JSON.parse(process.argv[2]);
const h = E.histograma(A);
const k = E.kMedias(PTS, 3, { semilla: 11 });
console.log(JSON.stringify({
  media: E.media(A), mediana: E.mediana(A), moda: E.moda([1, 3, 3, 7, 7, 2]).modas,
  histograma: h.clases.map(c => c.frecuencia),
  varianza: E.varianza(A), varianzaM: E.varianza(A, { muestral: true }),
  covarianza: E.covarianza(X, Y, { muestral: true }), correlacion: E.correlacion(X, Y),
  matriz: E.matrizCorrelacion([X, Y, X.map(v => v * v)]),
  percentil: E.percentil(A, 37), cuartiles: E.cuartiles(A), deciles: E.deciles(A),
  caja: E.cajaBigote(A).atipicos,
  polinomio: E.ajustePolinomial(X, Y, 3).coeficientes,
  kmedias: k.asignaciones, inercia: k.inercia,
  sesgo: E.sesgo(A), curtosis: E.curtosis(A).curtosis,
  binomial: E.binomialPMF(4, 12, 0.35), poisson: E.poissonFDA(6, 4.2),
  hiper: E.hipergeometricaPMF(2, 40, 10, 8), normal: E.normalFDA(1.3, 2, 0.7),
  gamma: E.funcionGamma(3.7), dados: E.distribucionSumaDados(3, 6)[11],
  inversa: E.inversa([[2, 1, 0], [1, 3, 1], [0, 1, 4]]).flat()
}));
"""


def main():
    js_lib = os.path.join(AQUI, '..', 'assets', 'estadistica.js')
    salida = subprocess.run(['node', '-e', JS, js_lib, json.dumps([A, X, Y, PTS])],
                            capture_output=True, text=True, check=True).stdout
    js = json.loads(salida)
    e = Estadistica()
    c = {
        'media': e.media(A), 'mediana': e.mediana(A), 'moda': e.moda([1, 3, 3, 7, 7, 2])[0],
        'histograma': e.histograma(A)[1],
        'varianza': e.varianza(A), 'varianzaM': e.varianza(A, True),
        'covarianza': e.covarianza(X, Y, True), 'correlacion': e.correlacion(X, Y),
        'matriz': e.matriz_correlacion([X, Y, [v * v for v in X]]),
        'percentil': e.percentil(A, 37), 'cuartiles': e.cuartiles(A), 'deciles': e.deciles(A),
        'caja': e.caja_bigote(A)['atipicos'],
        'polinomio': e.ajuste_polinomial(X, Y, 3)[0],
        'kmedias': None, 'inercia': None,
        'sesgo': e.sesgo(A), 'curtosis': e.curtosis(A),
        'binomial': e.binomial_pmf(4, 12, 0.35), 'poisson': e.lib.est_poisson_fda(6, 4.2),
        'hiper': e.hipergeometrica_pmf(2, 40, 10, 8), 'normal': e.normal_fda(1.3, 2, 0.7),
        'gamma': e.gamma(3.7), 'dados': e.suma_dados(3)[11],
        'inversa': [v for f in e.inversa([[2, 1, 0], [1, 3, 1], [0, 1, 4]]) for v in f],
    }
    km = e.kmedias(PTS, 3, semilla=11)
    c['kmedias'], c['inercia'] = km['asignaciones'], km['inercia']

    def plano(v):
        if isinstance(v, list):
            return [w for x in v for w in plano(x)]
        return [v]

    malos = 0
    for clave in js:
        a, b = plano(js[clave]), plano(c[clave])
        igual = len(a) == len(b) and all(abs(p - q) <= 1e-9 * max(1, abs(p)) for p, q in zip(a, b))
        malos += not igual
        print(f"{'ok   ' if igual else 'DIFIERE'} {clave:12s} JS={js[clave]!s:.60}  DLL={c[clave]!s:.60}")
    print(f'\n{len(js)} comparaciones, {len(js) - malos} iguales')
    sys.exit(1 if malos else 0)


if __name__ == '__main__':
    main()
