// Ejecutar con:  node --test
const { test, describe } = require('node:test');
const Estadistica = require('../assets/estadistica.js');
const casos = require('./casos.js');

const porConcepto = new Map();
casos.forEach(c => {
    if (!porConcepto.has(c.concepto)) porConcepto.set(c.concepto, []);
    porConcepto.get(c.concepto).push(c);
});

porConcepto.forEach((lista, concepto) => {
    describe(concepto, () => {
        lista.forEach(c => test(c.nombre, () => c.prueba(Estadistica)));
    });
});
