/* Funciones de apoyo para las páginas de los conceptos (entrada de datos, resultados y gráficas). */
(function () {
    const $ = id => document.getElementById(id);

    const fmt = (v, d = 4) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) return String(v);
        return Number(v.toFixed(d)).toLocaleString('es-MX', { maximumFractionDigits: d });
    };

    function mostrarError(id, e) {
        $(id).innerHTML = `<p style="color:#c2410c"><b>Revisa los datos:</b> ${e.message || e}</p>`;
    }

    function kpis(id, lista) {
        $(id).innerHTML = lista.map(([etiqueta, valor, clase]) =>
            `<div class="ps-kpi ${clase || ''}"><span>${etiqueta}</span><b>${valor}</b></div>`).join('');
    }

    const graficas = {};
    function grafica(id) {
        if (!graficas[id]) {
            graficas[id] = echarts.init($(id));
            window.addEventListener('resize', () => graficas[id].resize());
        }
        return graficas[id];
    }

    function tabla(encabezados, filas) {
        return `<div class="ps-table-wrap"><table><thead><tr>${encabezados.map(h => `<th>${h}</th>`).join('')}</tr></thead>` +
            `<tbody>${filas.map(f => `<tr>${f.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }

    /** Conecta los botones "Calcular" y "Datos de ejemplo" y calcula al abrir la página. */
    function iniciar({ entrada, ejemplo, calcular }) {
        document.querySelectorAll('[data-accion="calcular"]').forEach(b => b.addEventListener('click', calcular));
        document.querySelectorAll('[data-accion="ejemplo"]').forEach(b => b.addEventListener('click', () => {
            $(entrada).value = ejemplo;
            calcular();
        }));
        if (!$(entrada).value.trim()) $(entrada).value = ejemplo;
        calcular();
    }

    const COLORES = ['#f59e0b', '#3b5bdb', '#16a34a', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];

    window.Pagina = { $, fmt, mostrarError, kpis, grafica, tabla, iniciar, COLORES };
})();
