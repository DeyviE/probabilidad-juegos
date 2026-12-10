/*
 * Navegación común del sitio.
 * Inserta la barra superior, el submenú de la sección actual y el pie de página
 * en todas las páginas, reemplazando los menús antiguos de cada archivo.
 */
(function () {
    const RUTA_SCRIPT = (document.currentScript && document.currentScript.src) || 'assets/sitio.js';
    const REPO = 'https://github.com/DeyviE/probabilidad-juegos';
    const SECCIONES = [
        { id: 'inicio', titulo: 'Inicio', href: 'index.html', paginas: [] },
        {
            id: 'estadistica', titulo: 'Estadística', href: 'datos.html',
            paginas: [
                ['datos.html', 'Introducción'],
                ['', 'Una variable'],
                ['media.html', 'Media'],
                ['mediana.html', 'Mediana'],
                ['moda.html', 'Moda'],
                ['histograma.html', 'Histograma'],
                ['Varianza.html', 'Varianza'],
                ['desviacionestandar.html', 'Desviación estándar'],
                ['cuartiles.html', 'Percentiles'],
                ['cajabigote.html', 'Caja y bigote'],
                ['sesgo.html', 'Sesgo'],
                ['curtosis.html', 'Curtosis'],
                ['', 'Varias variables'],
                ['covarianza.html', 'Covarianza'],
                ['correlacion.html', 'Correlación'],
                ['matrizcorrelacion.html', 'Matriz de correlación'],
                ['graficosxy.html', 'Gráficos XY'],
                ['ajustecurvas.html', 'Ajuste de curvas'],
                ['clusters.html', 'Clusters'],
                ['', 'Verificación'],
                ['pruebas.html', 'Pruebas ✔']
            ]
        },
        {
            id: 'distribuciones', titulo: 'Distribuciones', href: 'distribucionBinomial.html',
            paginas: [
                ['', 'Continuas'],
                ['distribuionuniforme.html', 'Uniforme'],
                ['distribucionGaussiana.html', 'Gaussiana'],
                ['distribucionexponencial.html', 'Exponencial'],
                ['distribucionGama.html', 'Gamma'],
                ['', 'Discretas'],
                ['distrubucionBernoulii.html', 'Bernoulli'],
                ['distribucionBinomial.html', 'Binomial'],
                ['distribucionBinomialNegativa.html', 'Binomial negativa'],
                ['distribucionPoisson.html', 'Poisson'],
                ['distribucionGeometrica.html', 'Geométrica'],
                ['distribucionHipergeometrica.html', 'Hipergeométrica']
            ]
        },
        {
            id: 'matrices', titulo: 'Matrices', href: 'matrices.html',
            paginas: [
                ['matrices.html', 'Introducción'],
                ['sumamatiz.html', 'Suma'],
                ['restamatriz.html', 'Resta'],
                ['multiplicacionmatriz.html', 'Multiplicación'],
                ['divisionmatriz.html', 'División'],
                ['transpuesta.html', 'Transpuesta'],
                ['matrizinversa.html', 'Inversa']
            ]
        },
        {
            id: 'algebra', titulo: 'Álgebra lineal', href: 'algebralineal.html',
            paginas: [
                ['algebralineal.html', 'Introducción'],
                ['minimoscuadrados.html', 'Mínimos cuadrados'],
                ['parabola.html', 'Ajuste de parábola'],
                ['plano.html', 'Ajuste de plano']
            ]
        },
        {
            id: 'series', titulo: 'Series de tiempo', href: 'seriestiempo.html',
            paginas: [
                ['seriestiempo.html', 'Introducción'],
                ['mexicoserie.html', 'México'],
                ['texasserie.html', 'Texas'],
                ['californiaserie.html', 'California']
            ]
        },
        {
            id: 'juegos', titulo: 'Juegos de azar', href: 'ruleta.html',
            paginas: [
                ['ruleta.html', 'Ruleta'],
                ['dados.html', 'Dados'],
                ['cartas.html', 'Cartas'],
                ['urna.html', 'Urna de pelotas'],
                ['comparar.html', '¿La casa siempre gana?']
            ]
        },
        { id: 'reporte', titulo: 'Reporte', href: 'reporte.html', paginas: [] }
    ];

    const archivo = decodeURIComponent(location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const seccionActual = SECCIONES.find(s =>
        s.href.toLowerCase() === archivo || s.paginas.some(([href]) => href.toLowerCase() === archivo)
    ) || SECCIONES[0];

    function crear(tag, clase, html) {
        const el = document.createElement(tag);
        if (clase) el.className = clase;
        if (html !== undefined) el.innerHTML = html;
        return el;
    }

    function montar() {
        document.body.classList.add('ps');

        // Quitar menús antiguos (cada página traía el suyo, con enlaces distintos).
        document.querySelectorAll('nav:not(.ps-nav), .nav-container, ul.nav-menu, header.header').forEach(el => el.remove());

        // Barra superior
        const barra = crear('header', 'ps-topbar');
        const interior = crear('div', 'ps-topbar__inner');
        interior.appendChild(crear('a', 'ps-brand',
            '<span class="ps-brand__logo" aria-hidden="true"></span><span>Probabilidad <b>&amp; Azar</b></span>'));
        interior.querySelector('.ps-brand').href = 'index.html';

        const boton = crear('button', 'ps-menu-btn', '<span></span><span></span><span></span>');
        boton.type = 'button';
        boton.setAttribute('aria-label', 'Abrir menú');
        boton.setAttribute('aria-expanded', 'false');
        interior.appendChild(boton);

        const nav = crear('nav', 'ps-nav');
        nav.setAttribute('aria-label', 'Secciones');
        SECCIONES.forEach(s => {
            const a = crear('a', s === seccionActual ? 'is-active' : '', s.titulo);
            a.href = s.href;
            nav.appendChild(a);
        });
        const gh = crear('a', 'ps-github', '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg><span>GitHub</span>');
        gh.href = REPO;
        gh.target = '_blank';
        gh.rel = 'noopener';
        nav.appendChild(gh);
        interior.appendChild(nav);
        barra.appendChild(interior);

        boton.addEventListener('click', () => {
            const abierto = barra.classList.toggle('is-open');
            boton.setAttribute('aria-expanded', String(abierto));
        });

        document.body.insertBefore(barra, document.body.firstChild);

        // Submenú de la sección
        if (seccionActual.paginas.length) {
            const sub = crear('nav', 'ps-nav ps-subnav');
            sub.setAttribute('aria-label', seccionActual.titulo);
            const lista = crear('div', 'ps-subnav__inner');
            seccionActual.paginas.forEach(([href, texto]) => {
                if (!href) {
                    lista.appendChild(crear('span', 'ps-subnav__label', texto));
                    return;
                }
                const a = crear('a', href.toLowerCase() === archivo ? 'is-active' : '', texto);
                a.href = href;
                lista.appendChild(a);
            });
            sub.appendChild(lista);
            barra.after(sub);
        }

        // Pie de página
        const pie = crear('footer', 'ps-footer',
            '<div class="ps-footer__inner"><span>Proyecto de Probabilidad y Estadística · Juegos de azar · ' +
            '<a href="' + REPO + '" target="_blank" rel="noopener">Código fuente en GitHub</a></span>' +
            '<a href="#" class="ps-footer__top">Volver arriba ↑</a></div>');
        document.querySelectorAll('footer.footer').forEach(el => el.remove());
        document.body.appendChild(pie);
        pie.querySelector('.ps-footer__top').addEventListener('click', e => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        // Enlaces al código fuente de cada concepto (assets/codigo.js)
        const codigo = document.createElement('script');
        codigo.src = RUTA_SCRIPT.replace(/sitio\.js(\?.*)?$/, 'codigo.js');
        document.body.appendChild(codigo);

        // Algunos gráficos de ECharts se dibujan antes de que cambie el ancho del contenedor.
        window.dispatchEvent(new Event('resize'));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', montar);
    } else {
        montar();
    }
})();
