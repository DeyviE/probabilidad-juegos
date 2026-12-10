// Ejemplo: usar la librería propia (DLL) desde Node.js con koffi (https://koffi.dev, licencia MIT).
// Node no trae FFI incluido, por eso se necesita este paquete:
//   npm install koffi
//   node ejemplo.mjs
//
// Nota: en la página web NO se usa la DLL. El navegador usa assets/estadistica.js, que es la
// misma librería escrita en JavaScript. Este ejemplo solo muestra que la DLL también funciona
// desde Node.
import koffi from 'koffi';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const ruta = process.platform === 'win32'
    ? path.join(aqui, '../../bin', process.arch === 'ia32' ? 'win-x86' : 'win-x64', 'estadistica.dll')
    : process.platform === 'darwin'
        ? path.join(aqui, '../../bin', process.arch === 'arm64' ? 'macos-arm64' : 'macos-x64', 'libestadistica.dylib')
        : path.join(aqui, '../../bin', process.arch === 'arm64' ? 'linux-arm64' : 'linux-x64', 'libestadistica.so');

const lib = koffi.load(ruta);
const est_version = lib.func('const char *est_version()');
const est_media = lib.func('double est_media(double *x, int n)');
const est_desviacion = lib.func('double est_desviacion_estandar(double *x, int n, int muestral)');
const est_cuartiles = lib.func('int est_cuartiles(double *x, int n, _Out_ double *salida)');
const est_binomial_pmf = lib.func('double est_binomial_pmf(int k, int n, double p)');
const est_mensaje_error = lib.func('const char *est_mensaje_error()');

console.log(est_version(), 'desde Node', process.version);
const datos = [2, 4, 4, 4, 5, 5, 7, 9];
console.log('media      ', est_media(datos, datos.length));
console.log('desviación ', est_desviacion(datos, datos.length, 0));
const q = [0, 0, 0];
est_cuartiles(datos, datos.length, q);
console.log('cuartiles  ', q);
console.log('binomial   ', est_binomial_pmf(3, 10, 0.3));
if (Number.isNaN(est_binomial_pmf(1, 5, 1.5))) console.log('error      ', est_mensaje_error());
