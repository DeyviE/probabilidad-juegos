// Calcula con assets/estadistica.js todos los resultados que aparecen en el reporte
// y ejecuta las pruebas de tests/casos.js. Imprime un JSON que usa generar_reporte.py.
const E = require('../assets/estadistica.js');
const casos = require('../tests/casos.js');

const DADOS = [10, 10, 6, 6, 4, 8, 7, 5, 12, 3, 6, 5, 6, 8, 2, 3, 2, 2, 3, 11, 6, 7, 7, 7, 7, 5, 3, 8, 3, 11, 9, 10, 3, 7, 10, 5, 9, 6, 6, 7, 12, 5, 12, 8, 6, 9, 8, 7, 8, 8, 3, 12, 5, 6, 9, 8, 8, 11, 4, 6];
const A = [2, 4, 4, 4, 5, 5, 7, 9];
const HORAS = [1, 2, 2, 3, 4, 5, 5, 6, 7, 8];
const PERDIDA = [12, 20, 28, 35, 41, 55, 49, 66, 70, 86];
const CASINO = E.parsearTabla(`horas,apuestas,perdida,edad,victorias
1,8,10,22,4
2,15,22,35,6
3,22,30,41,9
2,14,18,28,7
5,40,55,50,15
4,31,38,33,12
6,48,70,45,18
1,6,7,19,3
3,25,27,60,8
7,55,80,38,20
5,36,52,26,14
8,63,95,55,24`);
const GANANCIAS = [-4, 2, -6, 0, -2, -8, 4, -2, -10, -4, 6, -2, -6, 0, 26];
const AJ_X = [1, 2, 3, 4, 5, 6], AJ_Y = [6.0, 8.7, 10.6, 11.9, 13.0, 13.9];
const JUGADORES = E.parsearTabla(`a,s
9.3,2.5
7.1,2.0
10.0,1.8
8.3,2.0
8.9,1.8
7.8,2.1
8.2,1.5
9.3,1.2
6.2,1.2
9.5,1.8
6.5,1.3
8.6,1.4
19.9,8.9
20.2,7.5
25.0,7.3
24.8,10.0
22.9,6.1
17.7,7.7
23.6,8.4
23.1,7.3
22.1,7.2
25.6,7.4
25.4,10.9
26.9,5.6
87.3,4.4
60.6,5.1
70.2,3.3
63.7,2.8
70.5,5.3
66.7,4.5
88.8,2.5
72.6,3.6`).columnas;

const z = c => { const m = E.media(c), s = E.desviacionEstandar(c); return c.map(v => (v - m) / s); };
const zx = z(JUGADORES[0]), zy = z(JUGADORES[1]);
const km = E.kMedias(zx.map((v, i) => [v, zy[i]]), 3, { semilla: 42 });
const centros = [0, 1, 2].map(j => {
    const idx = km.asignaciones.map((a, i) => (a === j ? i : -1)).filter(i => i >= 0);
    return [E.media(idx.map(i => JUGADORES[0][i])), E.media(idx.map(i => JUGADORES[1][i]))];
});

const ajustes = [1, 2, 3].map(g => {
    const a = E.ajustePolinomial(AJ_X, AJ_Y, g);
    return { grado: g, coeficientes: a.coeficientes, r2: a.r2, ecuacion: a.ecuacion, prediccion7: a.predecir(7) };
});

// Pruebas
const pruebas = {};
casos.forEach(c => {
    pruebas[c.concepto] = pruebas[c.concepto] || { total: 0, aprobadas: 0, casos: [] };
    let ok = true, error = null;
    try { c.prueba(E); } catch (e) { ok = false; error = e.message; }
    pruebas[c.concepto].total++;
    if (ok) pruebas[c.concepto].aprobadas++;
    pruebas[c.concepto].casos.push({ nombre: c.nombre, ok, error });
});

console.log(JSON.stringify({
    A: { datos: A, media: E.media(A), mediana: E.mediana(A), moda: E.moda(A), varianza: E.varianza(A), varianzaMuestral: E.varianza(A, { muestral: true }), desviacion: E.desviacionEstandar(A), desviacionMuestral: E.desviacionEstandar(A, { muestral: true }) },
    dados: { datos: DADOS, n: DADOS.length, media: E.media(DADOS), mediana: E.mediana(DADOS), moda: E.moda(DADOS), desviacion: E.desviacionEstandar(DADOS), histograma: E.histograma(DADOS), histograma11: E.histograma(DADOS, { clases: 11 }), cuartiles: E.cuartiles(DADOS), deciles: E.deciles(DADOS) },
    xy: { x: HORAS, y: PERDIDA, covarianza: E.covarianza(HORAS, PERDIDA), covarianzaMuestral: E.covarianza(HORAS, PERDIDA, { muestral: true }), correlacion: E.correlacion(HORAS, PERDIDA), interpretacion: E.interpretarCorrelacion(E.correlacion(HORAS, PERDIDA)), recta: E.ajustePolinomial(HORAS, PERDIDA, 1).coeficientes, puntos: E.datosXY(HORAS, PERDIDA) },
    matriz: { nombres: CASINO.encabezados, columnas: CASINO.columnas, valores: E.matrizCorrelacion(CASINO.columnas) },
    caja: { datos: GANANCIAS, resumen: E.cajaBigote(GANANCIAS) },
    ajuste: { x: AJ_X, y: AJ_Y, ajustes },
    clusters: { x: JUGADORES[0], y: JUGADORES[1], asignaciones: km.asignaciones, centros, tamanos: km.tamanos, inercia: km.inercia, iteraciones: km.iteraciones, codo: E.codo(zx.map((v, i) => [v, zy[i]]), 8, { semilla: 42 }) },
    pruebas
}));
