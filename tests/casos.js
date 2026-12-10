/*
 * Casos de prueba de la librería: los 14 conceptos y las funciones adicionales
 * (sesgo, curtosis, combinatoria, distribuciones, simulación, juegos, matrices, regresión).
 * Los valores esperados se verificaron con NumPy (np.mean, np.median, np.var, np.std,
 * np.cov, np.corrcoef, np.percentile, np.histogram y np.polyfit).
 *
 * Este archivo lo usan:
 *   - tests/estadistica.test.js  →  node --test   (pruebas automáticas en consola)
 *   - pruebas.html               →  en el navegador (tabla de resultados)
 */
(function (raiz, fabrica) {
    if (typeof module === 'object' && module.exports) module.exports = fabrica();
    else raiz.CASOS_PRUEBA = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // ---------- Aserciones mínimas (sin dependencias) ----------
    const TOL = 1e-9;
    function cerca(real, esperado, tol = TOL, msg = '') {
        if (Math.abs(real - esperado) > tol) throw new Error(`${msg}esperado ${esperado}, se obtuvo ${real}`);
    }
    function igualArreglo(real, esperado, tol = TOL) {
        if (real.length !== esperado.length) throw new Error(`tamaño esperado ${esperado.length}, se obtuvo ${real.length}`);
        esperado.forEach((v, i) => cerca(real[i], v, tol, `[${i}] `));
    }
    function igual(real, esperado) {
        if (JSON.stringify(real) !== JSON.stringify(esperado)) {
            throw new Error(`esperado ${JSON.stringify(esperado)}, se obtuvo ${JSON.stringify(real)}`);
        }
    }
    function lanza(fn) {
        try { fn(); } catch (e) { return; }
        throw new Error('se esperaba un error y no ocurrió');
    }

    // ---------- Datos de prueba ----------
    const A = [2, 4, 4, 4, 5, 5, 7, 9];          // ejemplo clásico: media 5, σ = 2
    const X = [1, 2, 3, 4, 5], Y = [2, 4, 5, 4, 5];
    const UNO_A_DIEZ = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const CON_ATIPICO = [1, 2, 3, 4, 5, 6, 7, 8, 9, 30];
    const PX = [0, 1, 2, 3, 4], PY = [1.1, 1.9, 5.2, 9.8, 17.1];
    const DOS_GRUPOS = [[1, 1], [1.5, 2], [2, 1], [1, 1.8], [10, 10], [10.5, 11], [11, 10], [10, 10.7]];

    // ---------- Casos ----------
    return [
        // 1. Media
        { concepto: 'Media', nombre: 'media de [2,4,4,4,5,5,7,9] = 5', prueba: E => cerca(E.media(A), 5) },
        { concepto: 'Media', nombre: 'media con negativos y decimales', prueba: E => cerca(E.media([-1.5, 0, 1.5, 4]), 1) },
        { concepto: 'Media', nombre: 'error con arreglo vacío', prueba: E => lanza(() => E.media([])) },
        { concepto: 'Media', nombre: 'error con valor no numérico', prueba: E => lanza(() => E.media([1, NaN])) },

        // 2. Mediana
        { concepto: 'Mediana', nombre: 'n par: promedio de los centrales = 4.5', prueba: E => cerca(E.mediana(A), 4.5) },
        { concepto: 'Mediana', nombre: 'n impar: dato central', prueba: E => cerca(E.mediana([9, 1, 5]), 5) },
        { concepto: 'Mediana', nombre: 'no modifica el arreglo original', prueba: E => { const d = [3, 1, 2]; E.mediana(d); igual(d, [3, 1, 2]); } },

        // 3. Moda
        { concepto: 'Moda', nombre: 'unimodal: 4 se repite 3 veces', prueba: E => { const m = E.moda(A); igual(m.modas, [4]); igual(m.frecuencia, 3); } },
        { concepto: 'Moda', nombre: 'bimodal: [1,1,2,2,3] → 1 y 2', prueba: E => igual(E.moda([1, 1, 2, 2, 3]).modas, [1, 2]) },
        { concepto: 'Moda', nombre: 'sin moda si todos se repiten igual', prueba: E => igual(E.moda([1, 2, 3]).sinModa, true) },

        // 4. Histograma
        { concepto: 'Histograma', nombre: 'regla de Sturges: n = 10 → 5 clases', prueba: E => igual(E.histograma(UNO_A_DIEZ).clases.length, 5) },
        { concepto: 'Histograma', nombre: 'frecuencias iguales a np.histogram(bins=5)', prueba: E => igual(E.histograma([1, 2, 2, 3, 3, 3, 4, 4, 4, 4], { clases: 5 }).clases.map(c => c.frecuencia), [1, 2, 0, 3, 4]) },
        { concepto: 'Histograma', nombre: 'límites de clase [1, 1.6, …, 4]', prueba: E => igualArreglo(E.histograma([1, 2, 2, 3, 3, 3, 4, 4, 4, 4], { clases: 5 }).clases.map(c => c.desde).concat(4), [1, 1.6, 2.2, 2.8, 3.4, 4]) },
        { concepto: 'Histograma', nombre: 'frecuencia acumulada final = n y relativas suman 1', prueba: E => { const h = E.histograma(A); igual(h.clases.at(-1).acumulada, A.length); cerca(h.clases.reduce((s, c) => s + c.relativa, 0), 1); } },
        { concepto: 'Histograma', nombre: 'todos los datos iguales → 1 clase', prueba: E => igual(E.histograma([7, 7, 7]).clases.map(c => c.frecuencia), [3]) },

        // 5. Varianza
        { concepto: 'Varianza', nombre: 'poblacional = 4', prueba: E => cerca(E.varianza(A), 4) },
        { concepto: 'Varianza', nombre: 'muestral = 32/7', prueba: E => cerca(E.varianza(A, { muestral: true }), 32 / 7) },
        { concepto: 'Varianza', nombre: 'datos constantes → 0', prueba: E => cerca(E.varianza([3, 3, 3]), 0) },
        { concepto: 'Varianza', nombre: 'muestral con un solo dato → error', prueba: E => lanza(() => E.varianza([5], { muestral: true })) },

        // 6. Desviación estándar
        { concepto: 'Desviación estándar', nombre: 'poblacional = 2', prueba: E => cerca(E.desviacionEstandar(A), 2) },
        { concepto: 'Desviación estándar', nombre: 'muestral = 2.138089935', prueba: E => cerca(E.desviacionEstandar(A, { muestral: true }), 2.138089935299395) },
        { concepto: 'Desviación estándar', nombre: 'no cambia al sumar una constante', prueba: E => cerca(E.desviacionEstandar(A.map(v => v + 100)), 2) },

        // 7. Covarianza
        { concepto: 'Covarianza', nombre: 'poblacional = 1.2', prueba: E => cerca(E.covarianza(X, Y), 1.2) },
        { concepto: 'Covarianza', nombre: 'muestral = 1.5 (np.cov)', prueba: E => cerca(E.covarianza(X, Y, { muestral: true }), 1.5) },
        { concepto: 'Covarianza', nombre: 'cov(x, x) = varianza(x)', prueba: E => cerca(E.covarianza(A, A), E.varianza(A)) },
        { concepto: 'Covarianza', nombre: 'tamaños distintos → error', prueba: E => lanza(() => E.covarianza([1, 2], [1, 2, 3])) },

        // 8. Correlación
        { concepto: 'Correlación', nombre: 'r = 0.774596669 (np.corrcoef)', prueba: E => cerca(E.correlacion(X, Y), 0.7745966692414834) },
        { concepto: 'Correlación', nombre: 'relación lineal perfecta → r = 1', prueba: E => cerca(E.correlacion(X, X.map(v => 3 * v + 2)), 1) },
        { concepto: 'Correlación', nombre: 'relación inversa perfecta → r = −1', prueba: E => cerca(E.correlacion(X, X.map(v => -2 * v)), -1) },
        { concepto: 'Correlación', nombre: 'variable constante → error', prueba: E => lanza(() => E.correlacion(X, [1, 1, 1, 1, 1])) },

        // 9. Matriz de correlación
        { concepto: 'Matriz de correlación', nombre: 'diagonal de unos y simétrica', prueba: E => {
            const M = E.matrizCorrelacion([[170, 160, 180, 175, 165, 185], [65, 55, 80, 70, 60, 90], [30, 25, 40, 35, 28, 45]]);
            M.forEach((f, i) => { cerca(f[i], 1); f.forEach((v, j) => cerca(v, M[j][i])); });
        } },
        { concepto: 'Matriz de correlación', nombre: 'valores iguales a np.corrcoef', prueba: E => {
            const M = E.matrizCorrelacion([[170, 160, 180, 175, 165, 185], [65, 55, 80, 70, 60, 90], [30, 25, 40, 35, 28, 45]]);
            cerca(M[0][1], 0.98390407, 1e-8); cerca(M[0][2], 0.98820717, 1e-8); cerca(M[1][2], 0.99557423, 1e-8);
        } },
        { concepto: 'Matriz de correlación', nombre: 'una sola variable → error', prueba: E => lanza(() => E.matrizCorrelacion([[1, 2, 3]])) },

        // 10. Percentiles (cuartiles y deciles)
        { concepto: 'Percentiles', nombre: 'cuartiles de 1..10 = 3.25, 5.5, 7.75', prueba: E => igualArreglo(E.cuartiles(UNO_A_DIEZ), [3.25, 5.5, 7.75]) },
        { concepto: 'Percentiles', nombre: 'deciles de 1..10 = 1.9, 2.8, …, 9.1', prueba: E => igualArreglo(E.deciles(UNO_A_DIEZ), [1.9, 2.8, 3.7, 4.6, 5.5, 6.4, 7.3, 8.2, 9.1]) },
        { concepto: 'Percentiles', nombre: 'P0 = mínimo, P100 = máximo, P50 = mediana', prueba: E => { cerca(E.percentil(A, 0), 2); cerca(E.percentil(A, 100), 9); cerca(E.percentil(A, 50), E.mediana(A)); } },
        { concepto: 'Percentiles', nombre: 'percentil fuera de 0–100 → error', prueba: E => lanza(() => E.percentil(A, 120)) },

        // 11. Caja y bigote
        { concepto: 'Caja y bigote', nombre: 'Q1 = 3.25, mediana = 5.5, Q3 = 7.75, RIC = 4.5', prueba: E => { const c = E.cajaBigote(CON_ATIPICO); igualArreglo([c.q1, c.mediana, c.q3, c.ric], [3.25, 5.5, 7.75, 4.5]); } },
        { concepto: 'Caja y bigote', nombre: '30 es atípico (> Q3 + 1.5·RIC = 14.5)', prueba: E => { const c = E.cajaBigote(CON_ATIPICO); cerca(c.limiteSuperior, 14.5); igual(c.atipicos, [30]); } },
        { concepto: 'Caja y bigote', nombre: 'bigotes llegan al último dato no atípico (1 y 9)', prueba: E => { const c = E.cajaBigote(CON_ATIPICO); igual([c.bigoteInferior, c.bigoteSuperior], [1, 9]); } },
        { concepto: 'Caja y bigote', nombre: 'sin atípicos en 1..10', prueba: E => igual(E.cajaBigote(UNO_A_DIEZ).atipicos, []) },

        // 12. Gráficos XY
        { concepto: 'Gráficos XY', nombre: 'une x e y en pares ordenados por x', prueba: E => igual(E.datosXY([3, 1, 2], [30, 10, 20]).puntos, [[1, 10], [2, 20], [3, 30]]) },
        { concepto: 'Gráficos XY', nombre: 'calcula los rangos de cada eje', prueba: E => { const d = E.datosXY(X, Y); igual(d.rangoX, [1, 5]); igual(d.rangoY, [2, 5]); } },
        { concepto: 'Gráficos XY', nombre: 'x e y de distinto tamaño → error', prueba: E => lanza(() => E.datosXY([1, 2, 3], [1, 2])) },
        { concepto: 'Gráficos XY', nombre: 'lee una tabla de dos columnas con encabezado', prueba: E => { const t = E.parsearTabla('horas,perdida\n1,10\n2,25\n3,31'); igual(t.encabezados, ['horas', 'perdida']); igual(t.columnas, [[1, 2, 3], [10, 25, 31]]); } },

        // 13. Ajuste de curvas
        { concepto: 'Ajuste de curvas', nombre: 'recta exacta y = 2x + 1 → R² = 1', prueba: E => { const a = E.ajustePolinomial(X, X.map(v => 2 * v + 1), 1); igualArreglo(a.coeficientes, [1, 2], 1e-9); cerca(a.r2, 1); } },
        { concepto: 'Ajuste de curvas', nombre: 'recta con ruido = np.polyfit(grado 1)', prueba: E => { const a = E.ajustePolinomial(PX, PY, 1); igualArreglo(a.coeficientes, [-0.96, 3.99], 1e-9); cerca(a.r2, 0.9154322975366286, 1e-9); } },
        { concepto: 'Ajuste de curvas', nombre: 'parábola con ruido = np.polyfit(grado 2)', prueba: E => { const a = E.ajustePolinomial(PX, PY, 2); igualArreglo(a.coeficientes, [1.08285714, -0.09571429, 1.02142857], 1e-7); cerca(a.r2, 0.9994216975149423, 1e-9); } },
        { concepto: 'Ajuste de curvas', nombre: 'menos puntos que coeficientes → error', prueba: E => lanza(() => E.ajustePolinomial([1, 2], [1, 4], 2)) },

        // 14. Análisis de clusters
        { concepto: 'Análisis de clusters', nombre: 'separa dos grupos bien definidos', prueba: E => {
            const r = E.kMedias(DOS_GRUPOS, 2, { semilla: 7 });
            const g1 = r.asignaciones.slice(0, 4), g2 = r.asignaciones.slice(4);
            if (new Set(g1).size !== 1 || new Set(g2).size !== 1 || g1[0] === g2[0]) throw new Error('los grupos no se separaron: ' + r.asignaciones);
        } },
        { concepto: 'Análisis de clusters', nombre: 'centroides = promedio de cada grupo', prueba: E => {
            const r = E.kMedias(DOS_GRUPOS, 2, { semilla: 7 });
            const c = r.centroides.slice().sort((a, b) => a[0] - b[0]);
            igualArreglo(c[0], [1.375, 1.45]); igualArreglo(c[1], [10.375, 10.425]);
        } },
        { concepto: 'Análisis de clusters', nombre: 'misma semilla → mismo resultado', prueba: E => igual(E.kMedias(DOS_GRUPOS, 3, { semilla: 3 }).asignaciones, E.kMedias(DOS_GRUPOS, 3, { semilla: 3 }).asignaciones) },
        { concepto: 'Análisis de clusters', nombre: 'la inercia baja al aumentar k (codo)', prueba: E => { const c = E.codo(DOS_GRUPOS, 4); for (let i = 1; i < c.length; i++) if (c[i].inercia > c[i - 1].inercia + 1e-9) throw new Error('la inercia subió en k = ' + c[i].k); } },
        { concepto: 'Análisis de clusters', nombre: 'k mayor que el número de puntos → error', prueba: E => lanza(() => E.kMedias(DOS_GRUPOS, 20)) },

        // ===== Funciones adicionales de la librería (valores verificados con Python/SciPy) =====
        { concepto: 'Sesgo y curtosis', nombre: 'sesgo de A = 0.65625 (scipy.stats.skew)', prueba: E => cerca(E.sesgo(A), 0.65625) },
        { concepto: 'Sesgo y curtosis', nombre: 'curtosis de A = 2.78125, exceso −0.21875', prueba: E => { const c = E.curtosis(A); cerca(c.curtosis, 2.78125); cerca(c.exceso, -0.21875); } },
        { concepto: 'Sesgo y curtosis', nombre: 'datos simétricos → sesgo 0', prueba: E => cerca(E.sesgo(UNO_A_DIEZ), 0, 1e-12) },
        { concepto: 'Sesgo y curtosis', nombre: 'todos iguales → error', prueba: E => lanza(() => E.sesgo([3, 3, 3])) },

        { concepto: 'Combinatoria', nombre: '5! = 120 y 0! = 1', prueba: E => { igual(E.factorial(5), 120); igual(E.factorial(0), 1); } },
        { concepto: 'Combinatoria', nombre: 'C(52, 5) = 2 598 960', prueba: E => igual(E.combinaciones(52, 5), 2598960) },
        { concepto: 'Combinatoria', nombre: 'P(10, 3) = 720', prueba: E => igual(E.permutaciones(10, 3), 720) },
        { concepto: 'Combinatoria', nombre: 'factorial de un negativo → error', prueba: E => lanza(() => E.factorial(-1)) },

        { concepto: 'Distribuciones discretas', nombre: 'Binomial P(X=3 | n=10, p=0.3) = 0.266828', prueba: E => cerca(E.binomialPMF(3, 10, 0.3), 0.266827932, 1e-9) },
        { concepto: 'Distribuciones discretas', nombre: 'Binomial: las probabilidades suman 1', prueba: E => cerca(E.binomialFDA(20, 20, 0.37), 1, 1e-12) },
        { concepto: 'Distribuciones discretas', nombre: 'Poisson P(X=2 | λ=3) = 0.224042', prueba: E => cerca(E.poissonPMF(2, 3), 0.22404180765538775, 1e-12) },
        { concepto: 'Distribuciones discretas', nombre: 'Poisson P(X≤2 | λ=3) = 0.423190', prueba: E => cerca(E.poissonFDA(2, 3), 0.42319008112684353, 1e-12) },
        { concepto: 'Distribuciones discretas', nombre: 'Hipergeométrica: 1 as en 5 cartas = 0.299474', prueba: E => cerca(E.hipergeometricaPMF(1, 52, 4, 5), 0.2994736356080894, 1e-12) },
        { concepto: 'Distribuciones discretas', nombre: 'Binomial negativa P(X=5 | r=3, p=0.4) = 0.13824', prueba: E => cerca(E.binomialNegativaPMF(5, 3, 0.4), 0.13824, 1e-12) },
        { concepto: 'Distribuciones discretas', nombre: 'Geométrica P(X=3 | p=0.5) = 0.125', prueba: E => cerca(E.geometricaPMF(3, 0.5), 0.125) },
        { concepto: 'Distribuciones discretas', nombre: 'momentos teóricos (binomial, geométrica, uniforme)', prueba: E => {
            const b = E.binomialMomentos(10, 0.3); cerca(b.media, 3); cerca(b.varianza, 2.1);
            const g = E.geometricaMomentos(0.25); cerca(g.media, 4); cerca(g.varianza, 12);
            const u = E.uniformeDiscretaMomentos(1, 6); cerca(u.media, 3.5); cerca(u.varianza, 35 / 12);
        } },
        { concepto: 'Distribuciones discretas', nombre: 'p fuera de [0, 1] → error', prueba: E => lanza(() => E.binomialPMF(1, 5, 1.2)) },

        { concepto: 'Distribuciones continuas', nombre: 'Normal Φ(1.96) ≈ 0.975 (A&S 26.2.17)', prueba: E => cerca(E.normalFDA(1.96), 0.9750021048517796, 1e-7) },
        { concepto: 'Distribuciones continuas', nombre: 'Normal Φ(−1) ≈ 0.158655', prueba: E => cerca(E.normalFDA(-1), 0.15865525393145713, 1e-7) },
        { concepto: 'Distribuciones continuas', nombre: 'Normal f(0) = 1/√(2π)', prueba: E => cerca(E.normalPDF(0), 1 / Math.sqrt(2 * Math.PI)) },
        { concepto: 'Distribuciones continuas', nombre: 'Exponencial F(1 | λ=2) = 1 − e⁻²', prueba: E => cerca(E.exponencialFDA(1, 2), 1 - Math.exp(-2)) },
        { concepto: 'Distribuciones continuas', nombre: 'Γ(5) = 24 y Γ(4.5) = 11.6317', prueba: E => { cerca(E.funcionGamma(5), 24, 1e-10); cerca(E.funcionGamma(4.5), 11.631728396567446, 1e-10); } },
        { concepto: 'Distribuciones continuas', nombre: 'Gamma f(2 | k=2, θ=1) = 2e⁻²', prueba: E => cerca(E.gammaPDF(2, 2, 1), 2 * Math.exp(-2), 1e-12) },

        { concepto: 'Simulación', nombre: 'misma semilla → misma secuencia', prueba: E => {
            const a = E.crearGenerador(9), b = E.crearGenerador(9);
            igual(E.tirarDados(10, 6, a), E.tirarDados(10, 6, b));
        } },
        { concepto: 'Simulación', nombre: 'media de 20 000 Poisson(4) ≈ 4', prueba: E => { const g = E.crearGenerador(1); let s = 0; for (let i = 0; i < 20000; i++) s += E.muestraPoisson(4, g); cerca(s / 20000, 4, 0.05); } },
        { concepto: 'Simulación', nombre: 'media de 20 000 Gamma(2, 3) ≈ 6', prueba: E => { const g = E.crearGenerador(2); let s = 0; for (let i = 0; i < 20000; i++) s += E.muestraGamma(2, 3, g); cerca(s / 20000, 6, 0.1); } },
        { concepto: 'Simulación', nombre: 'Normal(10, 2): media ≈ 10 y σ ≈ 2', prueba: E => { const g = E.crearGenerador(3); const v = Array.from({ length: 20000 }, () => E.muestraNormal(10, 2, g)); cerca(E.media(v), 10, 0.05); cerca(E.desviacionEstandar(v), 2, 0.05); } },
        { concepto: 'Simulación', nombre: 'barajar conserva los mismos elementos', prueba: E => igual(E.barajar([1, 2, 3, 4, 5], E.crearGenerador(4)).sort(), [1, 2, 3, 4, 5]) },
        { concepto: 'Simulación', nombre: 'hipergeométrica nunca saca más éxitos que K', prueba: E => { const g = E.crearGenerador(5); for (let i = 0; i < 500; i++) if (E.muestraHipergeometrica(10, 3, 6, g).exitos > 3) throw new Error('más de K éxitos'); } },

        { concepto: 'Juegos de azar', nombre: 'ruleta europea a un número: EV = −1/37', prueba: E => cerca(E.valorEsperado(1 / 37, 35), -1 / 37) },
        { concepto: 'Juegos de azar', nombre: 'dos dados: P(suma = 7) = 6/36', prueba: E => cerca(E.distribucionSumaDados(2)[7], 6 / 36) },
        { concepto: 'Juegos de azar', nombre: 'tres dados: las probabilidades suman 1', prueba: E => cerca(E.distribucionSumaDados(3).reduce((a, b) => a + b, 0), 1, 1e-12) },
        { concepto: 'Juegos de azar', nombre: 'manos de póker suman C(52, 5)', prueba: E => igual(E.manosPoker().reduce((a, m) => a + m.casos, 0), 2598960) },
        { concepto: 'Juegos de azar', nombre: 'P(full) = 3744 / 2 598 960', prueba: E => igual(E.manosPoker().find(m => m.nombre === 'Full').casos, 3744) },
        { concepto: 'Juegos de azar', nombre: 'clasifica escalera baja A-2-3-4-5 y full', prueba: E => {
            const c = (v, p) => v.map((x, i) => ({ valor: x, palo: p[i] }));
            igual(E.clasificarManoPoker(c([14, 2, 3, 4, 5], [0, 1, 2, 3, 0])), 'Escalera');
            igual(E.clasificarManoPoker(c([9, 9, 9, 4, 4], [0, 1, 2, 3, 0])), 'Full');
        } },

        { concepto: 'Matrices', nombre: 'suma, resta y producto 2×2', prueba: E => {
            igual(E.sumaMatrices([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[6, 8], [10, 12]]);
            igual(E.restaMatrices([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[-4, -4], [-4, -4]]);
            igual(E.multiplicarMatrices([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]]);
        } },
        { concepto: 'Matrices', nombre: 'transpuesta de 2×3', prueba: E => igual(E.transpuesta([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]]) },
        { concepto: 'Matrices', nombre: 'determinante 3×3 = −9 (np.linalg.det)', prueba: E => cerca(E.determinante([[2, 1, 3], [0, -1, 4], [1, 2, 0]]), -9, 1e-12) },
        { concepto: 'Matrices', nombre: 'inversa = np.linalg.inv', prueba: E => { const I = E.inversa([[4, 7], [2, 6]]); igualArreglo(I[0], [0.6, -0.7], 1e-12); igualArreglo(I[1], [-0.2, 0.4], 1e-12); } },
        { concepto: 'Matrices', nombre: 'A / B = A · B⁻¹', prueba: E => { const D = E.divisionMatrices([[2, 4], [6, 8]], [[2, 0], [0, 4]]); igualArreglo(D[0], [1, 1]); igualArreglo(D[1], [3, 2]); } },
        { concepto: 'Matrices', nombre: 'matriz singular → error al invertir', prueba: E => lanza(() => E.inversa([[1, 2], [2, 4]])) },

        { concepto: 'Regresión', nombre: 'recta y = 2x + 1 exacta', prueba: E => { const r = E.regresionLineal(X, X.map(v => 2 * v + 1)); cerca(r.pendiente, 2); cerca(r.intercepto, 1); cerca(r.r2, 1); } },
        { concepto: 'Regresión', nombre: 'plano z = 2x + 3y + 1 exacto', prueba: E => { const p = E.ajustePlano([0, 1, 0, 1, 2], [0, 0, 1, 1, 3], [1, 3, 4, 6, 14]); cerca(p.a, 2, 1e-9); cerca(p.b, 3, 1e-9); cerca(p.c, 1, 1e-9); } },
        { concepto: 'Regresión', nombre: 'mínimos cuadrados = np.linalg.lstsq', prueba: E => igualArreglo(E.minimosCuadrados(PX.map(x => [x, 1]), PY), [3.99, -0.96], 1e-9) }
    ];
});
