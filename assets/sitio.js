/*
 * Navegación común del sitio.
 * Inserta la barra superior, el submenú de la sección actual y el pie de página
 * en todas las páginas, reemplazando los menús antiguos de cada archivo.
 */
(function () {
    const RUTA_SCRIPT = (document.currentScript && document.currentScript.src) || 'assets/sitio.js';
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
            '<div class="ps-footer__inner"><span>Proyecto de Probabilidad y Estadística · Juegos de azar</span>' +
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
