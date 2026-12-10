/*
 * Enlaces al código fuente de cada concepto.
 *
 * Al final de cada página agrega una tarjeta con las funciones de la librería propia que
 * usa esa página, con enlaces a GitHub:
 *   - la versión JavaScript (assets/estadistica.js), que es la que calcula en la página;
 *   - la versión en C (dll/estadistica.c), que se compila como DLL;
 *   - el archivo HTML de la página, donde se llama a la librería.
 * Las líneas de cada función se buscan en el momento leyendo los archivos, así los enlaces
 * siguen siendo correctos aunque el código cambie de lugar.
 */
(function () {
    const REPO = 'https://github.com/DeyviE/probabilidad-juegos';
    const RAMA = 'main';
    const JS = 'assets/estadistica.js';
    const C = 'dll/estadistica.c';

    // página → [[función JS, función C (o '')], …]
    const CODIGO = {
        'media.html': [['media', 'est_media']],
        'mediana.html': [['mediana', 'est_mediana']],
        'moda.html': [['moda', 'est_moda'], ['frecuencias', '']],
        'histograma.html': [['histograma', 'est_histograma'], ['', 'est_clases_sturges']],
        'varianza.html': [['media', 'est_media'], ['varianza', 'est_varianza']],
        'desviacionestandar.html': [['varianza', 'est_varianza'], ['desviacionEstandar', 'est_desviacion_estandar']],
        'cuartiles.html': [['percentil', 'est_percentil'], ['cuartiles', 'est_cuartiles'], ['deciles', 'est_deciles'], ['cajaBigote', 'est_caja_bigote']],
        'cajabigote.html': [['cajaBigote', 'est_caja_bigote'], ['cuartiles', 'est_cuartiles'], ['percentil', 'est_percentil'], ['parsearTabla', '']],
        'sesgo.html': [['sesgo', 'est_sesgo'], ['parsearNumeros', '']],
        'curtosis.html': [['curtosis', 'est_curtosis'], ['media', 'est_media'], ['parsearNumeros', '']],
        'covarianza.html': [['covarianza', 'est_covarianza'], ['media', 'est_media']],
        'correlacion.html': [['correlacion', 'est_correlacion'], ['interpretarCorrelacion', ''], ['covarianza', 'est_covarianza']],
        'matrizcorrelacion.html': [['matrizCorrelacion', 'est_matriz_correlacion'], ['correlacion', 'est_correlacion'], ['parsearTabla', '']],
        'graficosxy.html': [['datosXY', 'est_datos_xy'], ['parsearTabla', '']],
        'ajustecurvas.html': [['ajustePolinomial', 'est_ajuste_polinomial'], ['resolverSistema', ''], ['ecuacionPolinomio', 'est_evaluar_polinomio']],
        'clusters.html': [['kMedias', 'est_kmedias'], ['codo', ''], ['generador', 'est_semilla']],

        'distribuionuniforme.html': [['uniformeDiscretaPMF', 'est_uniforme_discreta_pmf'], ['uniformeDiscretaMomentos', 'est_momentos'], ['muestraUniformeDiscreta', 'est_muestra_uniforme_discreta'], ['resumenFrecuencias', '']],
        'distribuciongaussiana.html': [['normalPDF', 'est_normal_pdf'], ['normalFDA', 'est_normal_fda'], ['muestraNormal', 'est_muestra_normal'], ['desviacionEstandar', 'est_desviacion_estandar']],
        'distribucionexponencial.html': [['exponencialPDF', 'est_exponencial_pdf'], ['exponencialFDA', 'est_exponencial_fda'], ['exponencialMomentos', 'est_momentos'], ['muestraExponencial', 'est_muestra_exponencial']],
        'distribuciongama.html': [['funcionGamma', 'est_gamma'], ['gammaPDF', 'est_gamma_pdf'], ['gammaMomentos', 'est_momentos'], ['muestraGamma', 'est_muestra_gamma'], ['mediaPonderada', 'est_media_ponderada']],
        'distrubucionbernoulii.html': [['bernoulliPMF', 'est_bernoulli_pmf'], ['bernoulliMomentos', 'est_momentos'], ['muestraBernoulli', 'est_muestra_bernoulli']],
        'distribucionbinomial.html': [['binomialPMF', 'est_binomial_pmf'], ['combinaciones', 'est_combinaciones'], ['binomialMomentos', 'est_momentos'], ['muestraBinomial', 'est_muestra_binomial'], ['resumenFrecuencias', '']],
        'distribucionbinomialnegativa.html': [['binomialNegativaPMF', 'est_binomial_negativa_pmf'], ['binomialNegativaMomentos', 'est_momentos'], ['muestraBinomialNegativa', 'est_muestra_binomial_negativa']],
        'distribucionpoisson.html': [['poissonPMF', 'est_poisson_pmf'], ['poissonFDA', 'est_poisson_fda'], ['poissonMomentos', 'est_momentos'], ['muestraPoisson', 'est_muestra_poisson']],
        'distribuciongeometrica.html': [['geometricaPMF', 'est_geometrica_pmf'], ['geometricaFDA', 'est_geometrica_fda'], ['geometricaMomentos', 'est_momentos'], ['muestraBernoulli', 'est_muestra_bernoulli'], ['mediaPonderada', 'est_media_ponderada']],
        'distribucionhipergeometrica.html': [['hipergeometricaPMF', 'est_hipergeometrica_pmf'], ['hipergeometricaMomentos', 'est_momentos'], ['muestraHipergeometrica', 'est_muestra_hipergeometrica'], ['combinaciones', 'est_combinaciones']],

        'ruleta.html': [['valorEsperado', 'est_valor_esperado'], ['muestraUniformeDiscreta', 'est_muestra_uniforme_discreta']],
        'dados.html': [['distribucionSumaDados', 'est_suma_dados'], ['tirarDados', ''], ['mediaPonderada', 'est_media_ponderada'], ['varianzaPonderada', 'est_varianza_ponderada']],
        'cartas.html': [['manosPoker', ''], ['clasificarManoPoker', ''], ['barajar', 'est_barajar'], ['hipergeometricaPMF', 'est_hipergeometrica_pmf'], ['combinaciones', 'est_combinaciones']],
        'urna.html': [['barajar', 'est_barajar']],
        'comparar.html': [['valorEsperado', 'est_valor_esperado'], ['combinaciones', 'est_combinaciones'], ['muestraBernoulli', 'est_muestra_bernoulli'], ['media', 'est_media']],

        'sumamatiz.html': [['sumaMatrices', 'est_matriz_suma']],
        'restamatriz.html': [['restaMatrices', 'est_matriz_resta']],
        'multiplicacionmatriz.html': [['multiplicarMatrices', 'est_matriz_multiplicar']],
        'divisionmatriz.html': [['divisionMatrices', 'est_matriz_division'], ['inversa', 'est_matriz_inversa'], ['multiplicarMatrices', 'est_matriz_multiplicar']],
        'transpuesta.html': [['transpuesta', 'est_matriz_transpuesta']],
        'matrizinversa.html': [['inversa', 'est_matriz_inversa'], ['determinante', 'est_matriz_determinante']],

        'minimoscuadrados.html': [['regresionLineal', 'est_regresion_lineal']],
        'parabola.html': [['ajustePolinomial', 'est_ajuste_polinomial'], ['resolverSistema', '']],
        'plano.html': [['ajustePlano', 'est_ajuste_plano'], ['minimosCuadrados', 'est_minimos_cuadrados']],

        'mexicoserie.html': [['regresionLineal', 'est_regresion_lineal'], ['minimosCuadrados', 'est_minimos_cuadrados'], ['media', 'est_media'], ['desviacionEstandar', 'est_desviacion_estandar']],
        'texasserie.html': [['regresionLineal', 'est_regresion_lineal'], ['minimosCuadrados', 'est_minimos_cuadrados'], ['media', 'est_media'], ['desviacionEstandar', 'est_desviacion_estandar']],
        'californiaserie.html': [['regresionLineal', 'est_regresion_lineal'], ['minimosCuadrados', 'est_minimos_cuadrados'], ['media', 'est_media'], ['desviacionEstandar', 'est_desviacion_estandar']]
    };

    // Archivos extra que conviene enlazar en algunas páginas
    const EXTRA = {
        'pruebas.html': [['Casos de prueba (JavaScript)', 'tests/casos.js'], ['Pruebas de la DLL (C)', 'dll/pruebas.c'],
                         ['Comparación DLL vs JavaScript', 'dll/comparar_con_js.py']],
        'reporte.html': [['Generador del reporte (Python)', 'reporte/generar_reporte.py']]
    };

    const pagina = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
    const clave = pagina.toLowerCase();
    if (!CODIGO[clave] && !EXTRA[clave]) return;

    const url = (archivo, desde, hasta) =>
        `${REPO}/blob/${RAMA}/${archivo}` + (desde ? `#L${desde}` + (hasta && hasta !== desde ? `-L${hasta}` : '') : '');

    /** Busca el rango de líneas (1-based) de una función JS, incluyendo su comentario previo. */
    function lineasJS(lineas, nombre) {
        const re = new RegExp(`^(\\s*)(function ${nombre}\\(|const ${nombre} = )`);
        const i = lineas.findIndex(l => re.test(l));
        if (i < 0) return null;
        const sangria = lineas[i].match(re)[1];
        let fin = i;
        if (/^\s*function /.test(lineas[i]) && !lineas[i].trim().endsWith('}')) {
            fin = lineas.findIndex((l, k) => k > i && l === sangria + '}');
            if (fin < 0) fin = i;
        }
        let inicio = i;
        while (inicio > 0 && /^\s*(\/\*\*|\*|\/\/)/.test(lineas[inicio - 1])) inicio--;
        return [inicio + 1, fin + 1];
    }

    /** Busca el rango de líneas de una función de la DLL, incluyendo su comentario previo. */
    function lineasC(lineas, nombre) {
        const re = new RegExp(`EST_CALL ${nombre}\\(`);
        const i = lineas.findIndex(l => re.test(l) && !l.trim().endsWith(';'));
        if (i < 0) return null;
        let fin = lineas.findIndex((l, k) => k >= i && (l === '}' || (k === i && l.trim().endsWith('}'))));
        if (fin < 0) fin = i;
        let inicio = i;
        while (inicio > 0 && /^\s*(\/\*|\*)/.test(lineas[inicio - 1])) inicio--;
        return [inicio + 1, fin + 1];
    }

    const leer = archivo => fetch(archivo).then(r => (r.ok ? r.text() : '')).then(t => t.split(/\r?\n/)).catch(() => []);

    async function montar() {
        const funciones = CODIGO[clave] || [];
        const [js, c] = await Promise.all([leer(JS), leer(C)]);

        const enlace = (archivo, rango, texto) => {
            const lineas = rango ? (rango[0] === rango[1] ? `línea ${rango[0]}` : `líneas ${rango[0]}–${rango[1]}`) : 'ver archivo';
            return `<a href="${url(archivo, rango && rango[0], rango && rango[1])}" target="_blank" rel="noopener">` +
                   `<code>${texto}</code></a><small>${lineas}</small>`;
        };

        const filas = funciones.map(([fjs, fc]) => {
            const celdaJS = fjs ? enlace(JS, js.length ? lineasJS(js, fjs) : null, fjs === 'generador' ? 'generador (mulberry32)' : fjs) : '<span class="ps-codigo__nd">—</span>';
            const celdaC = fc ? enlace(C, c.length ? lineasC(c, fc) : null, fc) : '<span class="ps-codigo__nd">solo en JavaScript</span>';
            return `<tr><td>${celdaJS}</td><td>${celdaC}</td></tr>`;
        }).join('');

        const extras = (EXTRA[clave] || []).map(([texto, archivo]) =>
            `<li><a href="${url(archivo)}" target="_blank" rel="noopener">${texto}</a> <code>${archivo}</code></li>`).join('');

        const seccion = document.createElement('section');
        seccion.className = 'ps-codigo';
        seccion.innerHTML = `
            <div class="ps-codigo__inner">
                <h2>Código fuente de este concepto</h2>
                <p>Los cálculos de esta página los hace la librería propia. Cada enlace abre en GitHub la función usada,
                   en su versión JavaScript (la que corre en la página) y en su versión en C (la que se compila como DLL).</p>
                ${filas ? `<div class="ps-codigo__tabla"><table>
                    <thead><tr><th>JavaScript · <code>${JS}</code></th><th>C / DLL · <code>${C}</code></th></tr></thead>
                    <tbody>${filas}</tbody></table></div>` : ''}
                <ul class="ps-codigo__extra">
                    ${extras}
                    <li><a href="${url(pagina)}" target="_blank" rel="noopener">Código de esta página</a> <code>${pagina}</code></li>
                    <li><a href="${url(JS)}" target="_blank" rel="noopener">Librería completa (JavaScript)</a> ·
                        <a href="${url(C)}" target="_blank" rel="noopener">Librería completa (C)</a> ·
                        <a href="${url('FUENTES.md')}" target="_blank" rel="noopener">Fuentes</a></li>
                </ul>
            </div>`;

        const pie = document.querySelector('footer.ps-footer');
        if (pie) pie.before(seccion); else document.body.appendChild(seccion);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(montar));
    else setTimeout(montar);
})();
