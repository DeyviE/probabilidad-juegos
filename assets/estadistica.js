/*
 * estadistica.js — Librería de los 14 conceptos del proyecto.
 *
 *  1. media                 8. correlacion
 *  2. mediana               9. matrizCorrelacion
 *  3. moda                 10. percentil, cuartiles, deciles
 *  4. histograma           11. cajaBigote
 *  5. varianza             12. datosXY (gráficos XY)
 *  6. desviacionEstandar   13. ajustePolinomial (ajuste de curvas)
 *  7. covarianza           14. kMedias (análisis de clusters)
 *
 * Además: sesgo, curtosis, combinatoria, distribuciones (PMF/PDF, FDA, momentos y
 * simulación), juegos de azar, matrices y regresión por mínimos cuadrados.
 *
 * Funciona en el navegador (window.Estadistica) y en Node (require), para que las
 * páginas y las pruebas automáticas usen exactamente el mismo código.
 * Hay una versión en C de las mismas funciones (carpeta dll/) que se compila como DLL.
 *
 * Código propio. Las fórmulas y algoritmos tomados de libros o de internet llevan un
 * comentario "FUENTE:" junto a la función, y están listados en FUENTES.md.
 * Varianza, desviación y covarianza son poblacionales (÷ n) salvo que se pida
 * { muestral: true } (÷ n − 1).
 */
(function (raiz, fabrica) {
    if (typeof module === 'object' && module.exports) module.exports = fabrica();
    else raiz.Estadistica = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // ---------- Utilidades ----------

    function validar(datos, minimo = 1, nombre = 'datos') {
        if (!Array.isArray(datos)) throw new TypeError(`${nombre} debe ser un arreglo de números`);
        if (datos.length < minimo) throw new RangeError(`${nombre} necesita al menos ${minimo} valor(es)`);
        datos.forEach((v, i) => {
            if (typeof v !== 'number' || !Number.isFinite(v)) {
                throw new TypeError(`${nombre}[${i}] no es un número válido: ${v}`);
            }
        });
        return datos;
    }

    function validarPares(x, y, minimo = 2) {
        validar(x, minimo, 'x');
        validar(y, minimo, 'y');
        if (x.length !== y.length) throw new RangeError(`x e y deben tener el mismo tamaño (${x.length} ≠ ${y.length})`);
    }

    /** Convierte texto como "1, 2; 3\n4" en [1, 2, 3, 4]. Lanza error si hay algo que no es número. */
    function parsearNumeros(texto) {
        const tokens = String(texto).split(/[\s,;]+/).filter(t => t !== '');
        return tokens.map(t => {
            const v = Number(t);
            if (!Number.isFinite(v)) throw new TypeError(`"${t}" no es un número`);
            return v;
        });
    }

    /** Convierte texto en columnas: cada renglón es una observación, separada por comas, tabuladores o punto y coma. */
    function parsearTabla(texto) {
        const filas = String(texto).split(/\r?\n/).map(f => f.trim()).filter(f => f !== '');
        if (!filas.length) throw new RangeError('No hay datos');
        let encabezados = null;
        const primera = filas[0].split(/[,;\t]+/).map(s => s.trim());
        if (primera.some(c => c !== '' && !Number.isFinite(Number(c)))) {
            encabezados = primera;
            filas.shift();
        }
        const matriz = filas.map(f => parsearNumeros(f));
        const columnas = matriz[0].length;
        matriz.forEach((f, i) => {
            if (f.length !== columnas) throw new RangeError(`El renglón ${i + 1} tiene ${f.length} valores y se esperaban ${columnas}`);
        });
        return {
            encabezados: encabezados || Array.from({ length: columnas }, (_, i) => `Var ${i + 1}`),
            columnas: Array.from({ length: columnas }, (_, j) => matriz.map(f => f[j]))
        };
    }

    const ordenar = datos => datos.slice().sort((a, b) => a - b);
    const suma = datos => datos.reduce((a, b) => a + b, 0);

    // ---------- 1. Media ----------
    function media(datos) {
        validar(datos);
        return suma(datos) / datos.length;
    }

    // ---------- 2. Mediana ----------
    function mediana(datos) {
        validar(datos);
        const o = ordenar(datos);
        const m = Math.floor(o.length / 2);
        return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
    }

    // ---------- 3. Moda ----------
    function frecuencias(datos) {
        const f = new Map();
        datos.forEach(v => f.set(v, (f.get(v) || 0) + 1));
        return f;
    }

    /**
     * Devuelve { modas, frecuencia, sinModa }.
     * sinModa es true cuando hay más de un valor distinto y todos se repiten igual.
     */
    function moda(datos) {
        validar(datos);
        const f = frecuencias(datos);
        const frecuencia = Math.max(...f.values());
        const modas = [...f.entries()].filter(([, c]) => c === frecuencia).map(([v]) => v).sort((a, b) => a - b);
        const sinModa = f.size > 1 && modas.length === f.size;
        return { modas: sinModa ? [] : modas, frecuencia, sinModa };
    }

    // ---------- 4. Histograma ----------
    /**
     * Agrupa los datos en clases de igual ancho. Por defecto usa la regla de Sturges:
     * k = ⌈1 + log2(n)⌉. Las clases son [desde, hasta) salvo la última, que incluye el máximo.
     * FUENTE de la regla: Sturges, H. A. (1926), "The choice of a class interval", JASA 21(153), 65–66.
     */
    function histograma(datos, opciones = {}) {
        validar(datos);
        const n = datos.length;
        const min = Math.min(...datos);
        const max = Math.max(...datos);
        let k = opciones.clases || Math.ceil(1 + Math.log2(n));
        if (!Number.isInteger(k) || k < 1) throw new RangeError('El número de clases debe ser un entero ≥ 1');
        if (max === min) k = 1;
        const ancho = max === min ? 1 : (max - min) / k;
        const conteo = new Array(k).fill(0);
        datos.forEach(v => {
            const i = max === min ? 0 : Math.min(k - 1, Math.floor((v - min) / ancho + 1e-9));
            conteo[i]++;
        });
        let acumulada = 0;
        return {
            ancho,
            clases: conteo.map((frecuencia, i) => {
                acumulada += frecuencia;
                return {
                    desde: min + i * ancho,
                    hasta: i === k - 1 ? max : min + (i + 1) * ancho,
                    marca: min + (i + 0.5) * ancho,
                    frecuencia,
                    relativa: frecuencia / n,
                    acumulada
                };
            })
        };
    }

    // ---------- 5. Varianza ----------
    function varianza(datos, opciones = {}) {
        const muestral = !!opciones.muestral;
        validar(datos, muestral ? 2 : 1);
        const m = media(datos);
        const ss = datos.reduce((acc, v) => acc + (v - m) ** 2, 0);
        return ss / (datos.length - (muestral ? 1 : 0));
    }

    // ---------- 6. Desviación estándar ----------
    function desviacionEstandar(datos, opciones = {}) {
        return Math.sqrt(varianza(datos, opciones));
    }

    // ---------- 7. Covarianza ----------
    function covarianza(x, y, opciones = {}) {
        const muestral = !!opciones.muestral;
        validarPares(x, y, muestral ? 2 : 1);
        const mx = media(x), my = media(y);
        let s = 0;
        for (let i = 0; i < x.length; i++) s += (x[i] - mx) * (y[i] - my);
        return s / (x.length - (muestral ? 1 : 0));
    }

    // ---------- 8. Correlación (Pearson) ----------
    // Fórmula de Pearson, K. (1895). Los rangos de interpretación (0.2 / 0.4 / 0.7 / 0.9) son una
    // convención usual en estadística descriptiva; cada autor usa cortes algo distintos.
    function correlacion(x, y) {
        validarPares(x, y, 2);
        const sx = desviacionEstandar(x), sy = desviacionEstandar(y);
        if (sx === 0 || sy === 0) throw new RangeError('La correlación no está definida si una variable es constante');
        const r = covarianza(x, y) / (sx * sy);
        return Math.max(-1, Math.min(1, r)); // evita 1.0000000002 por redondeo
    }

    function interpretarCorrelacion(r) {
        const a = Math.abs(r);
        const fuerza = a >= 0.9 ? 'muy fuerte' : a >= 0.7 ? 'fuerte' : a >= 0.4 ? 'moderada' : a >= 0.2 ? 'débil' : 'muy débil o nula';
        const sentido = r > 0 ? 'positiva' : r < 0 ? 'negativa' : '';
        return `${fuerza}${a >= 0.2 && sentido ? ' ' + sentido : ''}`;
    }

    // ---------- 9. Matriz de correlación ----------
    function matrizCorrelacion(columnas) {
        if (!Array.isArray(columnas) || columnas.length < 2) throw new RangeError('Se necesitan al menos 2 variables');
        columnas.forEach((c, i) => validar(c, 2, `variable ${i + 1}`));
        return columnas.map((a, i) => columnas.map((b, j) => (i === j ? 1 : correlacion(a, b))));
    }

    // ---------- 10. Percentiles, cuartiles y deciles ----------
    /**
     * Percentil p (0–100) con interpolación lineal entre posiciones (método de Excel PERCENTIL.INC / NumPy).
     * FUENTE del método: "tipo 7" de Hyndman, R. J. y Fan, Y. (1996), The American Statistician 50(4), 361–365.
     */
    function percentil(datos, p) {
        validar(datos);
        if (typeof p !== 'number' || p < 0 || p > 100) throw new RangeError('El percentil debe estar entre 0 y 100');
        const o = ordenar(datos);
        const pos = (o.length - 1) * (p / 100);
        const base = Math.floor(pos);
        const resto = pos - base;
        return base + 1 < o.length ? o[base] + resto * (o[base + 1] - o[base]) : o[base];
    }

    const cuartiles = datos => [25, 50, 75].map(p => percentil(datos, p));
    const deciles = datos => [10, 20, 30, 40, 50, 60, 70, 80, 90].map(p => percentil(datos, p));

    // ---------- 11. Caja y bigote ----------
    /**
     * Resumen para un diagrama de caja con el criterio de Tukey (1.5 × RIC).
     * FUENTE del criterio: Tukey, J. W. (1977), "Exploratory Data Analysis", Addison-Wesley.
     */
    function cajaBigote(datos) {
        validar(datos);
        const [q1, q2, q3] = cuartiles(datos);
        const ric = q3 - q1;
        const limiteInferior = q1 - 1.5 * ric;
        const limiteSuperior = q3 + 1.5 * ric;
        const dentro = datos.filter(v => v >= limiteInferior && v <= limiteSuperior);
        return {
            minimo: Math.min(...datos),
            q1, mediana: q2, q3,
            maximo: Math.max(...datos),
            ric, limiteInferior, limiteSuperior,
            bigoteInferior: Math.min(...dentro),
            bigoteSuperior: Math.max(...dentro),
            atipicos: ordenar(datos.filter(v => v < limiteInferior || v > limiteSuperior))
        };
    }

    // ---------- 12. Gráficos XY ----------
    /** Une x e y en pares [x, y] ordenados por x y calcula los rangos de cada eje. */
    function datosXY(x, y) {
        validarPares(x, y, 1);
        const puntos = x.map((v, i) => [v, y[i]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        return {
            puntos,
            rangoX: [Math.min(...x), Math.max(...x)],
            rangoY: [Math.min(...y), Math.max(...y)]
        };
    }

    // ---------- 13. Ajuste de curvas (mínimos cuadrados) ----------
    /** Resuelve A·x = b por eliminación gaussiana con pivoteo parcial. */
    function resolverSistema(A, b) {
        const n = b.length;
        const M = A.map((fila, i) => [...fila, b[i]]);
        for (let c = 0; c < n; c++) {
            let piv = c;
            for (let f = c + 1; f < n; f++) if (Math.abs(M[f][c]) > Math.abs(M[piv][c])) piv = f;
            if (Math.abs(M[piv][c]) < 1e-12) throw new RangeError('El sistema no tiene solución única (datos insuficientes o repetidos)');
            [M[c], M[piv]] = [M[piv], M[c]];
            for (let f = c + 1; f < n; f++) {
                const factor = M[f][c] / M[c][c];
                for (let j = c; j <= n; j++) M[f][j] -= factor * M[c][j];
            }
        }
        const sol = new Array(n).fill(0);
        for (let f = n - 1; f >= 0; f--) {
            let s = M[f][n];
            for (let j = f + 1; j < n; j++) s -= M[f][j] * sol[j];
            sol[f] = s / M[f][f];
        }
        return sol;
    }

    /**
     * Ajusta y = a0 + a1·x + … + ag·x^g por mínimos cuadrados (ecuaciones normales XᵀX·a = Xᵀy).
     * Devuelve { coeficientes, predecir, r2, ecuacion }.
     */
    function ajustePolinomial(x, y, grado = 1) {
        if (!Number.isInteger(grado) || grado < 1) throw new RangeError('El grado debe ser un entero ≥ 1');
        validarPares(x, y, grado + 1);
        const m = grado + 1;
        const XtX = Array.from({ length: m }, () => new Array(m).fill(0));
        const Xty = new Array(m).fill(0);
        for (let i = 0; i < x.length; i++) {
            const potencias = Array.from({ length: m }, (_, k) => x[i] ** k);
            for (let r = 0; r < m; r++) {
                Xty[r] += potencias[r] * y[i];
                for (let c = 0; c < m; c++) XtX[r][c] += potencias[r] * potencias[c];
            }
        }
        const coeficientes = resolverSistema(XtX, Xty);
        const predecir = v => coeficientes.reduce((acc, a, k) => acc + a * v ** k, 0);
        const my = media(y);
        const ssTot = y.reduce((acc, v) => acc + (v - my) ** 2, 0);
        const ssRes = y.reduce((acc, v, i) => acc + (v - predecir(x[i])) ** 2, 0);
        const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;
        return { grado, coeficientes, predecir, r2, ecuacion: ecuacionPolinomio(coeficientes) };
    }

    function ecuacionPolinomio(coef, decimales = 4) {
        const partes = [];
        for (let k = coef.length - 1; k >= 0; k--) {
            const a = coef[k];
            if (Math.abs(a) < 1e-12 && coef.length > 1) continue;
            const valor = Math.abs(a).toFixed(decimales);
            const termino = k === 0 ? valor : k === 1 ? `${valor}x` : `${valor}x^${k}`;
            partes.push({ signo: a < 0 ? '−' : '+', termino });
        }
        if (!partes.length) return 'y = 0';
        return 'y = ' + partes.map((p, i) => (i === 0 ? (p.signo === '−' ? '−' : '') : ` ${p.signo} `) + p.termino).join('');
    }

    // ---------- 14. Análisis de clusters (k-medias) ----------
    /**
     * Generador pseudoaleatorio con semilla para resultados reproducibles.
     * FUENTE: algoritmo "mulberry32" de Tommy Ettinger (dominio público),
     * https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
     * Se copiaron sus constantes y operaciones; solo se cambiaron los nombres.
     */
    function generador(semilla) {
        let a = semilla >>> 0;
        return function () {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    const distancia2 = (p, q) => p.reduce((acc, v, i) => acc + (v - q[i]) ** 2, 0);

    /**
     * k-medias con inicialización k-means++.
     * FUENTE del método de inicialización: Arthur, D. y Vassilvitskii, S. (2007),
     * "k-means++: The advantages of careful seeding". Implementación propia.
     * puntos: arreglo de vectores [[x1, y1, …], …].
     * Devuelve { centroides, asignaciones, inercia, iteraciones, tamanos }.
     */
    function kMedias(puntos, k, opciones = {}) {
        if (!Array.isArray(puntos) || !puntos.length) throw new RangeError('No hay puntos');
        const d = puntos[0].length;
        puntos.forEach((p, i) => {
            validar(p, 1, `punto ${i + 1}`);
            if (p.length !== d) throw new RangeError(`El punto ${i + 1} tiene ${p.length} dimensiones y se esperaban ${d}`);
        });
        if (!Number.isInteger(k) || k < 1 || k > puntos.length) throw new RangeError(`k debe estar entre 1 y ${puntos.length}`);

        const azar = generador(opciones.semilla ?? 42);
        const maxIter = opciones.iteraciones ?? 100;

        // k-means++: el primer centroide al azar y los siguientes con probabilidad ∝ distancia².
        const centroides = [puntos[Math.floor(azar() * puntos.length)].slice()];
        while (centroides.length < k) {
            const d2 = puntos.map(p => Math.min(...centroides.map(c => distancia2(p, c))));
            const total = suma(d2);
            let r = azar() * total, elegido = 0;
            if (total === 0) elegido = Math.floor(azar() * puntos.length);
            else for (; elegido < puntos.length - 1; elegido++) { r -= d2[elegido]; if (r <= 0) break; }
            centroides.push(puntos[elegido].slice());
        }

        let asignaciones = new Array(puntos.length).fill(-1);
        let iteraciones = 0;
        for (; iteraciones < maxIter; iteraciones++) {
            let cambios = 0;
            const nuevas = puntos.map((p, i) => {
                let mejor = 0, dMejor = Infinity;
                centroides.forEach((c, j) => { const dd = distancia2(p, c); if (dd < dMejor) { dMejor = dd; mejor = j; } });
                if (mejor !== asignaciones[i]) cambios++;
                return mejor;
            });
            asignaciones = nuevas;
            for (let j = 0; j < k; j++) {
                const miembros = puntos.filter((_, i) => asignaciones[i] === j);
                if (miembros.length) centroides[j] = Array.from({ length: d }, (_, t) => media(miembros.map(m => m[t])));
            }
            if (cambios === 0) break;
        }

        const inercia = puntos.reduce((acc, p, i) => acc + distancia2(p, centroides[asignaciones[i]]), 0);
        const tamanos = Array.from({ length: k }, (_, j) => asignaciones.filter(a => a === j).length);
        return { centroides, asignaciones, inercia, iteraciones: iteraciones + 1, tamanos };
    }

    /** Inercia para k = 1..kMax (método del codo). */
    function codo(puntos, kMax, opciones = {}) {
        const limite = Math.min(kMax, puntos.length);
        return Array.from({ length: limite }, (_, i) => ({ k: i + 1, inercia: kMedias(puntos, i + 1, opciones).inercia }));
    }

    // =====================================================================
    //  Medidas adicionales de una variable
    // =====================================================================
    function minimo(datos) { validar(datos); return datos.reduce((a, b) => (b < a ? b : a)); }
    function maximo(datos) { validar(datos); return datos.reduce((a, b) => (b > a ? b : a)); }

    /** Media de datos agrupados: Σ(xᵢ·fᵢ) / Σfᵢ (valores con sus frecuencias o pesos). */
    function mediaPonderada(valores, pesos) {
        validarPares(valores, pesos, 1);
        const total = suma(pesos);
        if (total <= 0) throw new RangeError('La suma de las frecuencias debe ser > 0');
        return valores.reduce((acc, v, i) => acc + v * pesos[i], 0) / total;
    }
    /** Varianza poblacional de datos agrupados: Σfᵢ(xᵢ − x̄)² / Σfᵢ. */
    function varianzaPonderada(valores, pesos) {
        const m = mediaPonderada(valores, pesos);
        return valores.reduce((acc, v, i) => acc + pesos[i] * (v - m) ** 2, 0) / suma(pesos);
    }
    /** Media y varianza de una tabla { valor: frecuencia }; devuelve 0 si está vacía. */
    function resumenFrecuencias(tabla) {
        const valores = [], pesos = [];
        Object.keys(tabla).forEach(k => { const v = Number(k); if (Number.isFinite(v) && tabla[k] > 0) { valores.push(v); pesos.push(tabla[k]); } });
        if (!valores.length) return { n: 0, media: 0, varianza: 0 };
        return { n: suma(pesos), media: mediaPonderada(valores, pesos), varianza: varianzaPonderada(valores, pesos) };
    }

    /** Coeficiente de asimetría de Fisher (poblacional): Σ((x − x̄)/σ)³ / n. */
    function sesgo(datos) {
        validar(datos, 2);
        const m = media(datos), s = desviacionEstandar(datos);
        if (s === 0) throw new RangeError('El sesgo no está definido si todos los datos son iguales');
        return datos.reduce((acc, v) => acc + ((v - m) / s) ** 3, 0) / datos.length;
    }

    /** Curtosis poblacional K = n·Σ(x − x̄)⁴ / (Σ(x − x̄)²)²; exceso = K − 3 (la normal tiene exceso 0). */
    function curtosis(datos) {
        validar(datos, 2);
        const m = media(datos);
        const s2 = datos.reduce((acc, v) => acc + (v - m) ** 2, 0);
        if (s2 === 0) throw new RangeError('La curtosis no está definida si todos los datos son iguales');
        const s4 = datos.reduce((acc, v) => acc + (v - m) ** 4, 0);
        const k = (datos.length * s4) / (s2 * s2);
        return { curtosis: k, exceso: k - 3 };
    }

    // =====================================================================
    //  Combinatoria
    // =====================================================================
    function enteroNoNegativo(n, nombre = 'n') {
        if (!Number.isInteger(n) || n < 0) throw new RangeError(`${nombre} debe ser un entero ≥ 0`);
    }

    /** n! (exacto hasta 170!, después es Infinity en doble precisión). */
    function factorial(n) {
        enteroNoNegativo(n);
        let r = 1;
        for (let i = 2; i <= n; i++) r *= i;
        return r;
    }

    /** ln(n!) sumando logaritmos; evita el desbordamiento de n! para n grande. */
    function lnFactorial(n) {
        enteroNoNegativo(n);
        let r = 0;
        for (let i = 2; i <= n; i++) r += Math.log(i);
        return r;
    }

    /** C(n, k) por producto multiplicativo (no calcula factoriales completos). */
    function combinaciones(n, k) {
        enteroNoNegativo(n);
        if (!Number.isInteger(k) || k < 0 || k > n) return 0;
        k = Math.min(k, n - k);
        let r = 1;
        for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
        return r < 9007199254740992 ? Math.round(r) : r;
    }

    /** P(n, k) = n! / (n − k)! */
    function permutaciones(n, k) {
        enteroNoNegativo(n);
        if (!Number.isInteger(k) || k < 0 || k > n) return 0;
        let r = 1;
        for (let i = 0; i < k; i++) r *= n - i;
        return r;
    }

    /** ln C(n, k), para probabilidades con n grande. */
    function lnCombinaciones(n, k) {
        if (k < 0 || k > n) return -Infinity;
        k = Math.min(k, n - k);
        let r = 0;
        for (let i = 1; i <= k; i++) r += Math.log((n - k + i) / i);
        return r;
    }

    // =====================================================================
    //  Distribuciones de probabilidad
    //  PMF/PDF = probabilidad o densidad · FDA = función de distribución acumulada
    //  *Momentos devuelve { media, varianza } teóricas.
    // =====================================================================
    function validarP(p, abierto = false) {
        if (typeof p !== 'number' || !(abierto ? p > 0 && p <= 1 : p >= 0 && p <= 1)) {
            throw new RangeError(`La probabilidad debe estar en ${abierto ? '(0, 1]' : '[0, 1]'}`);
        }
    }
    function validarPositivo(v, nombre) {
        if (typeof v !== 'number' || !(v > 0) || !Number.isFinite(v)) throw new RangeError(`${nombre} debe ser > 0`);
    }
    /** p^a·(1−p)^b sin problemas con 0^0. */
    function potencias(p, a, b) {
        const lp = a === 0 ? 0 : a * Math.log(p);
        const lq = b === 0 ? 0 : b * Math.log(1 - p);
        return Math.exp(lp + lq);
    }

    // --- Bernoulli ---
    function bernoulliPMF(x, p) { validarP(p); return x === 1 ? p : x === 0 ? 1 - p : 0; }
    function bernoulliMomentos(p) { validarP(p); return { media: p, varianza: p * (1 - p) }; }

    // --- Binomial: k éxitos en n ensayos ---
    function binomialPMF(k, n, p) {
        enteroNoNegativo(n); validarP(p);
        if (!Number.isInteger(k) || k < 0 || k > n) return 0;
        return Math.exp(lnCombinaciones(n, k)) * potencias(p, k, n - k);
    }
    function binomialFDA(k, n, p) {
        let s = 0;
        for (let i = 0; i <= Math.min(Math.floor(k), n); i++) s += binomialPMF(i, n, p);
        return Math.min(1, s);
    }
    function binomialMomentos(n, p) { enteroNoNegativo(n); validarP(p); return { media: n * p, varianza: n * p * (1 - p) }; }

    // --- Binomial negativa: el r-ésimo éxito ocurre en el ensayo k (k ≥ r) ---
    function binomialNegativaPMF(k, r, p) {
        if (!Number.isInteger(r) || r < 1) throw new RangeError('r debe ser un entero ≥ 1');
        validarP(p, true);
        if (!Number.isInteger(k) || k < r) return 0;
        return Math.exp(lnCombinaciones(k - 1, r - 1)) * potencias(p, r, k - r);
    }
    function binomialNegativaMomentos(r, p) { validarP(p, true); return { media: r / p, varianza: (r * (1 - p)) / (p * p) }; }

    // --- Geométrica: el primer éxito ocurre en el ensayo k (k ≥ 1) ---
    function geometricaPMF(k, p) { validarP(p, true); return Number.isInteger(k) && k >= 1 ? potencias(p, 1, k - 1) : 0; }
    function geometricaFDA(k, p) { validarP(p, true); return k < 1 ? 0 : 1 - Math.pow(1 - p, Math.floor(k)); }
    function geometricaMomentos(p) { validarP(p, true); return { media: 1 / p, varianza: (1 - p) / (p * p) }; }

    // --- Hipergeométrica: k éxitos al sacar n de una población N con K éxitos, sin reemplazo ---
    function validarHiper(N, K, n) {
        enteroNoNegativo(N, 'N'); enteroNoNegativo(K, 'K'); enteroNoNegativo(n, 'n');
        if (K > N || n > N) throw new RangeError('Se requiere K ≤ N y n ≤ N');
    }
    function hipergeometricaPMF(k, N, K, n) {
        validarHiper(N, K, n);
        if (!Number.isInteger(k) || k < Math.max(0, n - (N - K)) || k > Math.min(n, K)) return 0;
        return Math.exp(lnCombinaciones(K, k) + lnCombinaciones(N - K, n - k) - lnCombinaciones(N, n));
    }
    function hipergeometricaMomentos(N, K, n) {
        validarHiper(N, K, n);
        const p = K / N;
        return { media: n * p, varianza: N > 1 ? n * p * (1 - p) * (N - n) / (N - 1) : 0 };
    }

    // --- Poisson ---
    function poissonPMF(k, lambda) {
        validarPositivo(lambda, 'λ');
        if (!Number.isInteger(k) || k < 0) return 0;
        return Math.exp(-lambda + k * Math.log(lambda) - lnFactorial(k));
    }
    function poissonFDA(k, lambda) {
        let s = 0;
        for (let i = 0; i <= Math.floor(k); i++) s += poissonPMF(i, lambda);
        return Math.min(1, s);
    }
    function poissonMomentos(lambda) { validarPositivo(lambda, 'λ'); return { media: lambda, varianza: lambda }; }

    // --- Uniforme discreta en {a, …, b} ---
    function validarAB(a, b) {
        if (!Number.isInteger(a) || !Number.isInteger(b) || b < a) throw new RangeError('Se requieren enteros a ≤ b');
    }
    function uniformeDiscretaPMF(x, a, b) { validarAB(a, b); return Number.isInteger(x) && x >= a && x <= b ? 1 / (b - a + 1) : 0; }
    function uniformeDiscretaMomentos(a, b) { validarAB(a, b); return { media: (a + b) / 2, varianza: ((b - a + 1) ** 2 - 1) / 12 }; }

    // --- Normal ---
    function normalPDF(x, mu = 0, sigma = 1) {
        validarPositivo(sigma, 'σ');
        return Math.exp(-((x - mu) ** 2) / (2 * sigma * sigma)) / (sigma * Math.sqrt(2 * Math.PI));
    }
    /**
     * Φ((x − μ)/σ).
     * FUENTE: aproximación 26.2.17 de Abramowitz, M. y Stegun, I. A. (1964),
     * "Handbook of Mathematical Functions", p. 932. Error absoluto < 7.5·10⁻⁸.
     * Se copiaron las constantes b1…b5 y p de esa fórmula.
     */
    function normalFDA(x, mu = 0, sigma = 1) {
        validarPositivo(sigma, 'σ');
        const z = (x - mu) / sigma;
        const t = 1 / (1 + 0.2316419 * Math.abs(z));
        const colaSuperior = 0.3989422804014327 * Math.exp(-z * z / 2) *
            t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
        return z < 0 ? colaSuperior : 1 - colaSuperior;
    }
    function normalMomentos(mu, sigma) { validarPositivo(sigma, 'σ'); return { media: mu, varianza: sigma * sigma }; }

    // --- Exponencial ---
    function exponencialPDF(x, lambda) { validarPositivo(lambda, 'λ'); return x < 0 ? 0 : lambda * Math.exp(-lambda * x); }
    function exponencialFDA(x, lambda) { validarPositivo(lambda, 'λ'); return x < 0 ? 0 : 1 - Math.exp(-lambda * x); }
    function exponencialMomentos(lambda) { validarPositivo(lambda, 'λ'); return { media: 1 / lambda, varianza: 1 / (lambda * lambda) }; }

    // --- Gamma (forma k, escala θ) ---
    /**
     * Función Γ(z) por la aproximación de Lanczos (g = 7, 9 coeficientes) y la
     * fórmula de reflexión para z < 0.5.
     * FUENTE: coeficientes tomados de Wikipedia, "Lanczos approximation" (ejemplo en Python),
     * https://en.wikipedia.org/wiki/Lanczos_approximation — basados en Lanczos, C. (1964),
     * SIAM J. Numerical Analysis, Serie B, 1, 86–96.
     */
    const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
        -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    function funcionGamma(z) {
        if (Number.isInteger(z) && z <= 0) throw new RangeError('Γ(z) no está definida para enteros ≤ 0');
        if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * funcionGamma(1 - z));
        z -= 1;
        let x = LANCZOS[0];
        for (let i = 1; i < 9; i++) x += LANCZOS[i] / (z + i);
        const t = z + 7.5;
        return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
    }
    function gammaPDF(x, k, theta) {
        validarPositivo(k, 'k'); validarPositivo(theta, 'θ');
        if (x <= 0) return 0;
        return Math.pow(x, k - 1) * Math.exp(-x / theta) / (Math.pow(theta, k) * funcionGamma(k));
    }
    function gammaMomentos(k, theta) { validarPositivo(k, 'k'); validarPositivo(theta, 'θ'); return { media: k * theta, varianza: k * theta * theta }; }

    // =====================================================================
    //  Simulación (variables aleatorias)
    //  Todas aceptan `azar`: una función que devuelve un número uniforme en [0, 1).
    //  Por defecto es Math.random; con crearGenerador(semilla) se obtienen resultados repetibles.
    // =====================================================================
    const AZAR = () => Math.random();
    const crearGenerador = semilla => generador(semilla);

    function muestraBernoulli(p, azar = AZAR) { validarP(p); return azar() < p ? 1 : 0; }
    function muestraBinomial(n, p, azar = AZAR) {
        enteroNoNegativo(n); validarP(p);
        let k = 0;
        for (let i = 0; i < n; i++) if (azar() < p) k++;
        return k;
    }
    /** Número de ensayo en que ocurre el primer éxito. */
    function muestraGeometrica(p, azar = AZAR) {
        validarP(p, true);
        let k = 1;
        while (azar() >= p) k++;
        return k;
    }
    /** Número de ensayo en que ocurre el r-ésimo éxito. */
    function muestraBinomialNegativa(r, p, azar = AZAR) {
        validarP(p, true);
        let ensayos = 0, exitos = 0;
        while (exitos < r) { ensayos++; if (azar() < p) exitos++; }
        return ensayos;
    }
    /** Saca n elementos sin reemplazo de una urna con K éxitos y N − K fracasos. Devuelve { exitos, muestra } (1 = éxito). */
    function muestraHipergeometrica(N, K, n, azar = AZAR) {
        validarHiper(N, K, n);
        let quedanExitos = K, quedan = N;
        const muestra = [];
        for (let i = 0; i < n; i++) {
            const exito = azar() * quedan < quedanExitos ? 1 : 0;
            muestra.push(exito);
            quedanExitos -= exito;
            quedan--;
        }
        return { exitos: suma(muestra), muestra };
    }
    /**
     * FUENTE: algoritmo de Knuth, D. E., "The Art of Computer Programming", Vol. 2,
     * sección 3.4.1 (multiplicar uniformes hasta bajar de e^−λ). Implementación propia.
     */
    function muestraPoisson(lambda, azar = AZAR) {
        validarPositivo(lambda, 'λ');
        const L = Math.exp(-lambda);
        let k = 0, prod = azar();
        while (prod > L) { k++; prod *= azar(); }
        return k;
    }
    function muestraUniformeDiscreta(a, b, azar = AZAR) { validarAB(a, b); return a + Math.floor(azar() * (b - a + 1)); }
    /**
     * FUENTE: transformación de Box, G. E. P. y Muller, M. E. (1958),
     * Annals of Mathematical Statistics, 29(2), 610–611. Implementación propia.
     */
    function muestraNormal(mu = 0, sigma = 1, azar = AZAR) {
        validarPositivo(sigma, 'σ');
        let u = 0, v = 0;
        while (u === 0) u = azar();
        while (v === 0) v = azar();
        return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    /** Método de la transformada inversa: X = −ln(1 − U) / λ. */
    function muestraExponencial(lambda, azar = AZAR) { validarPositivo(lambda, 'λ'); return -Math.log(1 - azar()) / lambda; }
    /**
     * FUENTE: Marsaglia, G. y Tsang, W. W. (2000), "A Simple Method for Generating Gamma
     * Variables", ACM Transactions on Mathematical Software, 26(3), 363–372.
     * Para k < 1 se usa el aumento X = Gamma(k + 1)·U^(1/k) del mismo artículo.
     */
    function muestraGamma(k, theta = 1, azar = AZAR) {
        validarPositivo(k, 'k'); validarPositivo(theta, 'θ');
        if (k < 1) return muestraGamma(k + 1, theta, azar) * Math.pow(azar(), 1 / k);
        const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
        for (;;) {
            let x, v;
            do { x = muestraNormal(0, 1, azar); v = 1 + c * x; } while (v <= 0);
            v = v * v * v;
            const u = azar();
            if (u < 1 - 0.0331 * x ** 4) return d * v * theta;
            if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * theta;
        }
    }
    /**
     * Devuelve una copia del arreglo en orden aleatorio.
     * FUENTE: algoritmo de Fisher–Yates en la versión de Durstenfeld, R. (1964),
     * Communications of the ACM, 7(7), 420. Implementación propia.
     */
    function barajar(arreglo, azar = AZAR) {
        const a = arreglo.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(azar() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    function tirarDados(n, caras = 6, azar = AZAR) {
        enteroNoNegativo(n);
        return Array.from({ length: n }, () => muestraUniformeDiscreta(1, caras, azar));
    }

    // =====================================================================
    //  Juegos de azar
    // =====================================================================
    /** Valor esperado de apostar 1: gana `pago` con probabilidad p y pierde 1 con probabilidad 1 − p. */
    function valorEsperado(p, pago) { validarP(p); return p * pago - (1 - p); }
    /** Ventaja de la casa = pérdida esperada por unidad apostada. */
    function ventajaCasa(p, pago) { return -valorEsperado(p, pago); }

    /** Probabilidad exacta de cada suma de n dados de c caras (convolución). Índice = suma. */
    function distribucionSumaDados(n, caras = 6) {
        if (!Number.isInteger(n) || n < 1) throw new RangeError('n debe ser un entero ≥ 1');
        if (!Number.isInteger(caras) || caras < 2) throw new RangeError('caras debe ser un entero ≥ 2');
        let dist = [1];
        for (let d = 0; d < n; d++) {
            const nueva = new Array(dist.length + caras).fill(0);
            dist.forEach((p, s) => { for (let k = 1; k <= caras; k++) nueva[s + k] += p / caras; });
            dist = nueva;
        }
        return dist;
    }

    /** Número de manos de póker de 5 cartas de cada tipo, calculado con combinaciones. */
    function manosPoker() {
        const C = combinaciones;
        const escalerasColor = 10 * 4;                         // 10 escaleras × 4 palos (incluye las reales)
        const lista = [
            ['Escalera real', 4],
            ['Escalera de color', escalerasColor - 4],
            ['Póker', 13 * C(4, 4) * 48],
            ['Full', 13 * C(4, 3) * 12 * C(4, 2)],
            ['Color', 4 * C(13, 5) - escalerasColor],
            ['Escalera', 10 * 4 ** 5 - escalerasColor],
            ['Trío', 13 * C(4, 3) * C(12, 2) * 4 * 4],
            ['Doble par', C(13, 2) * C(4, 2) ** 2 * 44],
            ['Par', 13 * C(4, 2) * C(12, 3) * 4 ** 3],
            ['Carta alta', (C(13, 5) - 10) * (4 ** 5 - 4)]
        ];
        const total = C(52, 5);
        return lista.map(([nombre, casos]) => ({ nombre, casos, probabilidad: casos / total }));
    }

    /** Clasifica una mano de 5 cartas { valor: 2..14 (A = 14), palo: 0..3 }. */
    function clasificarManoPoker(mano) {
        if (!Array.isArray(mano) || mano.length !== 5) throw new RangeError('La mano debe tener 5 cartas');
        const valores = mano.map(c => c.valor).sort((a, b) => a - b);
        const color = mano.every(c => c.palo === mano[0].palo);
        const distintos = new Set(valores).size === 5;
        const escalera = distintos && (valores[4] - valores[0] === 4 || valores.join() === '2,3,4,5,14');
        const rep = [...frecuencias(valores).values()].sort((a, b) => b - a);
        if (escalera && color) return valores[0] === 10 ? 'Escalera real' : 'Escalera de color';
        if (rep[0] === 4) return 'Póker';
        if (rep[0] === 3 && rep[1] === 2) return 'Full';
        if (color) return 'Color';
        if (escalera) return 'Escalera';
        if (rep[0] === 3) return 'Trío';
        if (rep[0] === 2 && rep[1] === 2) return 'Doble par';
        if (rep[0] === 2) return 'Par';
        return 'Carta alta';
    }

    // =====================================================================
    //  Matrices
    // =====================================================================
    function validarMatriz(M, nombre = 'matriz') {
        if (!Array.isArray(M) || !M.length || !Array.isArray(M[0]) || !M[0].length) throw new TypeError(`${nombre} debe ser un arreglo de filas`);
        const c = M[0].length;
        M.forEach((f, i) => {
            if (!Array.isArray(f) || f.length !== c) throw new RangeError(`la fila ${i + 1} de ${nombre} no tiene ${c} columnas`);
            validar(f, 1, `${nombre}[${i}]`);
        });
        return [M.length, c];
    }
    function mismaForma(A, B) {
        const [fa, ca] = validarMatriz(A, 'A'), [fb, cb] = validarMatriz(B, 'B');
        if (fa !== fb || ca !== cb) throw new RangeError(`A es ${fa}×${ca} y B es ${fb}×${cb}: deben tener el mismo tamaño`);
    }
    function sumaMatrices(A, B) { mismaForma(A, B); return A.map((f, i) => f.map((v, j) => v + B[i][j])); }
    function restaMatrices(A, B) { mismaForma(A, B); return A.map((f, i) => f.map((v, j) => v - B[i][j])); }
    function multiplicarMatrices(A, B) {
        const [fa, ca] = validarMatriz(A, 'A'), [fb, cb] = validarMatriz(B, 'B');
        if (ca !== fb) throw new RangeError(`columnas de A (${ca}) ≠ filas de B (${fb})`);
        return Array.from({ length: fa }, (_, i) => Array.from({ length: cb }, (_, j) => {
            let s = 0;
            for (let k = 0; k < ca; k++) s += A[i][k] * B[k][j];
            return s;
        }));
    }
    function transpuesta(M) { const [f, c] = validarMatriz(M); return Array.from({ length: c }, (_, j) => Array.from({ length: f }, (_, i) => M[i][j])); }
    function identidad(n) { enteroNoNegativo(n); return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))); }
    function cuadrada(M) {
        const [f, c] = validarMatriz(M);
        if (f !== c) throw new RangeError(`la matriz debe ser cuadrada (es ${f}×${c})`);
        return f;
    }
    /** Determinante por eliminación gaussiana con pivoteo parcial. */
    function determinante(M) {
        const n = cuadrada(M);
        const A = M.map(f => f.slice());
        let det = 1;
        for (let c = 0; c < n; c++) {
            let piv = c;
            for (let f = c + 1; f < n; f++) if (Math.abs(A[f][c]) > Math.abs(A[piv][c])) piv = f;
            if (A[piv][c] === 0) return 0;
            if (piv !== c) { [A[c], A[piv]] = [A[piv], A[c]]; det = -det; }
            det *= A[c][c];
            for (let f = c + 1; f < n; f++) {
                const factor = A[f][c] / A[c][c];
                for (let j = c; j < n; j++) A[f][j] -= factor * A[c][j];
            }
        }
        return det;
    }
    /** Inversa por el método de Gauss–Jordan con pivoteo parcial. */
    function inversa(M) {
        const n = cuadrada(M);
        const A = M.map((f, i) => [...f, ...identidad(n)[i]]);
        for (let c = 0; c < n; c++) {
            let piv = c;
            for (let f = c + 1; f < n; f++) if (Math.abs(A[f][c]) > Math.abs(A[piv][c])) piv = f;
            if (Math.abs(A[piv][c]) < 1e-12) throw new RangeError('la matriz no tiene inversa (determinante = 0)');
            [A[c], A[piv]] = [A[piv], A[c]];
            const p = A[c][c];
            for (let j = 0; j < 2 * n; j++) A[c][j] /= p;
            for (let f = 0; f < n; f++) {
                if (f === c) continue;
                const factor = A[f][c];
                for (let j = 0; j < 2 * n; j++) A[f][j] -= factor * A[c][j];
            }
        }
        return A.map(f => f.slice(n));
    }
    /** "División" de matrices: A / B = A · B⁻¹. */
    function divisionMatrices(A, B) { return multiplicarMatrices(A, inversa(B)); }

    // =====================================================================
    //  Regresión por mínimos cuadrados
    // =====================================================================
    /**
     * Resuelve min ‖X·b − y‖² con las ecuaciones normales (XᵀX)b = Xᵀy.
     * X: filas de observaciones (no agrega columna de unos). Si XᵀX es singular se usa una
     * regularización mínima (λ = 10⁻⁸·traza) para obtener una solución estable.
     */
    function minimosCuadrados(X, y) {
        const [n, m] = validarMatriz(X, 'X');
        validar(y, n, 'y');
        if (y.length !== n) throw new RangeError('X e y deben tener el mismo número de observaciones');
        const XtX = Array.from({ length: m }, () => new Array(m).fill(0));
        const Xty = new Array(m).fill(0);
        for (let i = 0; i < n; i++) {
            for (let r = 0; r < m; r++) {
                Xty[r] += X[i][r] * y[i];
                for (let c = 0; c < m; c++) XtX[r][c] += X[i][r] * X[i][c];
            }
        }
        try {
            return resolverSistema(XtX, Xty);
        } catch (e) {
            const traza = XtX.reduce((s, f, i) => s + f[i], 0) || 1;
            return resolverSistema(XtX.map((f, i) => f.map((v, j) => v + (i === j ? 1e-8 * traza : 0))), Xty);
        }
    }

    /** Recta y = m·x + b con sus sumas intermedias (Σx, Σy, Σxy, Σx²) para mostrar el procedimiento. */
    function regresionLineal(x, y) {
        validarPares(x, y, 2);
        const n = x.length;
        let sx = 0, sy = 0, sxy = 0, sxx = 0;
        for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxy += x[i] * y[i]; sxx += x[i] * x[i]; }
        const den = n * sxx - sx * sx;
        if (den === 0) throw new RangeError('todos los x son iguales: la pendiente no está definida');
        const pendiente = (n * sxy - sx * sy) / den;
        const intercepto = (sy - pendiente * sx) / n;
        const my = sy / n;
        const ssTot = y.reduce((a, v) => a + (v - my) ** 2, 0);
        const ssRes = y.reduce((a, v, i) => a + (v - (pendiente * x[i] + intercepto)) ** 2, 0);
        return { pendiente, intercepto, r2: ssTot === 0 ? 1 : 1 - ssRes / ssTot, sumas: { n, sx, sy, sxy, sxx } };
    }

    /** Plano z = a·x + b·y + c por mínimos cuadrados. */
    function ajustePlano(x, y, z) {
        validarPares(x, y, 3); validarPares(x, z, 3);
        const [a, b, c] = minimosCuadrados(x.map((v, i) => [v, y[i], 1]), z);
        const mz = media(z);
        const ssTot = z.reduce((s, v) => s + (v - mz) ** 2, 0);
        const ssRes = z.reduce((s, v, i) => s + (v - (a * x[i] + b * y[i] + c)) ** 2, 0);
        return { a, b, c, r2: ssTot === 0 ? 1 : 1 - ssRes / ssTot };
    }

    return {
        // Entrada de datos
        parsearNumeros, parsearTabla, frecuencias,
        // Los 14 conceptos
        media, mediana, moda, histograma, varianza, desviacionEstandar,
        covarianza, correlacion, interpretarCorrelacion, matrizCorrelacion,
        percentil, cuartiles, deciles, cajaBigote, datosXY,
        ajustePolinomial, ecuacionPolinomio, resolverSistema,
        kMedias, codo,
        // Medidas adicionales
        minimo, maximo, sesgo, curtosis, mediaPonderada, varianzaPonderada, resumenFrecuencias,
        // Combinatoria
        factorial, lnFactorial, combinaciones, permutaciones,
        // Distribuciones
        bernoulliPMF, bernoulliMomentos,
        binomialPMF, binomialFDA, binomialMomentos,
        binomialNegativaPMF, binomialNegativaMomentos,
        geometricaPMF, geometricaFDA, geometricaMomentos,
        hipergeometricaPMF, hipergeometricaMomentos,
        poissonPMF, poissonFDA, poissonMomentos,
        uniformeDiscretaPMF, uniformeDiscretaMomentos,
        normalPDF, normalFDA, normalMomentos,
        exponencialPDF, exponencialFDA, exponencialMomentos,
        funcionGamma, gammaPDF, gammaMomentos,
        // Simulación
        crearGenerador, muestraBernoulli, muestraBinomial, muestraGeometrica, muestraBinomialNegativa,
        muestraHipergeometrica, muestraPoisson, muestraUniformeDiscreta, muestraNormal,
        muestraExponencial, muestraGamma, barajar, tirarDados,
        // Juegos de azar
        valorEsperado, ventajaCasa, distribucionSumaDados, manosPoker, clasificarManoPoker,
        // Matrices
        sumaMatrices, restaMatrices, multiplicarMatrices, transpuesta, identidad, determinante, inversa, divisionMatrices,
        // Regresión
        minimosCuadrados, regresionLineal, ajustePlano
    };
});
