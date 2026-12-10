/*
 * estadistica.c — Implementación en C de la librería propia (misma lógica que
 * assets/estadistica.js). Se compila como DLL (Windows) o biblioteca compartida (.so).
 *
 * Código propio. Los algoritmos tomados de libros o de internet llevan un comentario
 * "FUENTE:" y están listados en FUENTES.md.
 */
#define ESTADISTICA_EXPORTS
#include "estadistica.h"

#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

/* ===================================================================== */
/*  Manejo de errores                                                     */
/* ===================================================================== */
static _Thread_local int ultimo_error = EST_OK;
static _Thread_local const char *ultimo_mensaje = "sin error";

static double error_nan(int codigo, const char *mensaje) {
    ultimo_error = codigo;
    ultimo_mensaje = mensaje;
    return NAN;
}
static int error_int(int codigo, const char *mensaje) {
    ultimo_error = codigo;
    ultimo_mensaje = mensaje;
    return codigo;
}
static void ok(void) { ultimo_error = EST_OK; ultimo_mensaje = "sin error"; }

EST_API const char *EST_CALL est_version(void) { return "estadistica 1.0.0"; }
EST_API int EST_CALL est_ultimo_error(void) { return ultimo_error; }
EST_API const char *EST_CALL est_mensaje_error(void) { return ultimo_mensaje; }

/* Verifica que haya al menos `minimo` datos finitos. */
static int datos_validos(const double *x, int n, int minimo) {
    if (!x || n < minimo || n < 1) return 0;
    for (int i = 0; i < n; i++) if (!isfinite(x[i])) return 0;
    return 1;
}
#define VALIDAR_NAN(x, n, m) do { if (!datos_validos((x), (n), (m))) return error_nan(EST_ERR_DATOS, "faltan datos o hay un valor que no es numero"); } while (0)
#define VALIDAR_INT(x, n, m) do { if (!datos_validos((x), (n), (m))) return error_int(EST_ERR_DATOS, "faltan datos o hay un valor que no es numero"); } while (0)

static int comparar_double(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}
/* Copia ordenada (quien llama libera). */
static double *copia_ordenada(const double *x, int n) {
    double *o = (double *)malloc(sizeof(double) * (size_t)n);
    if (!o) return NULL;
    memcpy(o, x, sizeof(double) * (size_t)n);
    qsort(o, (size_t)n, sizeof(double), comparar_double);
    return o;
}
static double suma(const double *x, int n) {
    double s = 0;
    for (int i = 0; i < n; i++) s += x[i];
    return s;
}

/* ===================================================================== */
/*  1–3. Media, mediana y moda                                            */
/* ===================================================================== */
EST_API double EST_CALL est_media(const double *x, int n) {
    VALIDAR_NAN(x, n, 1);
    ok();
    return suma(x, n) / n;
}

EST_API double EST_CALL est_mediana(const double *x, int n) {
    VALIDAR_NAN(x, n, 1);
    double *o = copia_ordenada(x, n);
    if (!o) return error_nan(EST_ERR_MEMORIA, "sin memoria");
    int m = n / 2;
    double r = (n % 2) ? o[m] : (o[m - 1] + o[m]) / 2;
    free(o);
    ok();
    return r;
}

EST_API int EST_CALL est_moda(const double *x, int n, double *modas, int *frecuencia) {
    if (!datos_validos(x, n, 1) || !modas) { error_int(EST_ERR_DATOS, "faltan datos"); return -1; }
    double *o = copia_ordenada(x, n);
    if (!o) { error_int(EST_ERR_MEMORIA, "sin memoria"); return -1; }
    int maxf = 0, distintos = 0;
    for (int i = 0; i < n;) {                       /* frecuencia máxima */
        int j = i;
        while (j < n && o[j] == o[i]) j++;
        if (j - i > maxf) maxf = j - i;
        distintos++;
        i = j;
    }
    int cuantas = 0;
    for (int i = 0; i < n;) {                       /* valores con esa frecuencia */
        int j = i;
        while (j < n && o[j] == o[i]) j++;
        if (j - i == maxf) modas[cuantas++] = o[i];
        i = j;
    }
    free(o);
    if (frecuencia) *frecuencia = maxf;
    ok();
    return (distintos > 1 && cuantas == distintos) ? 0 : cuantas;   /* 0 = sin moda */
}

/* ===================================================================== */
/*  4. Histograma                                                         */
/*  FUENTE de la regla: Sturges, H. A. (1926), JASA 21(153), 65–66.       */
/* ===================================================================== */
EST_API int EST_CALL est_clases_sturges(int n) {
    if (n < 1) return 1;
    return (int)ceil(1 + log2((double)n));
}

EST_API int EST_CALL est_histograma(const double *x, int n, int clases, double *limites, int *frecuencias) {
    if (!datos_validos(x, n, 1) || !limites || !frecuencias) { error_int(EST_ERR_DATOS, "faltan datos"); return -1; }
    if (clases < 0) { error_int(EST_ERR_PARAMETRO, "el numero de clases debe ser >= 1"); return -1; }
    double min = x[0], max = x[0];
    for (int i = 1; i < n; i++) { if (x[i] < min) min = x[i]; if (x[i] > max) max = x[i]; }
    int k = clases ? clases : est_clases_sturges(n);
    if (max == min) k = 1;
    double ancho = (max == min) ? 1 : (max - min) / k;
    for (int i = 0; i < k; i++) frecuencias[i] = 0;
    for (int i = 0; i < n; i++) {
        int c = (max == min) ? 0 : (int)floor((x[i] - min) / ancho + 1e-9);
        if (c > k - 1) c = k - 1;
        frecuencias[c]++;
    }
    for (int i = 0; i < k; i++) limites[i] = min + i * ancho;
    limites[k] = max;
    ok();
    return k;
}

/* ===================================================================== */
/*  5–8. Varianza, desviación, covarianza y correlación                   */
/* ===================================================================== */
EST_API double EST_CALL est_varianza(const double *x, int n, int muestral) {
    VALIDAR_NAN(x, n, muestral ? 2 : 1);
    double m = suma(x, n) / n, ss = 0;
    for (int i = 0; i < n; i++) ss += (x[i] - m) * (x[i] - m);
    ok();
    return ss / (n - (muestral ? 1 : 0));
}

EST_API double EST_CALL est_desviacion_estandar(const double *x, int n, int muestral) {
    double v = est_varianza(x, n, muestral);
    return isnan(v) ? v : sqrt(v);
}

EST_API double EST_CALL est_covarianza(const double *x, const double *y, int n, int muestral) {
    VALIDAR_NAN(x, n, muestral ? 2 : 1);
    VALIDAR_NAN(y, n, muestral ? 2 : 1);
    double mx = suma(x, n) / n, my = suma(y, n) / n, s = 0;
    for (int i = 0; i < n; i++) s += (x[i] - mx) * (y[i] - my);
    ok();
    return s / (n - (muestral ? 1 : 0));
}

/* Fórmula de Pearson, K. (1895). */
EST_API double EST_CALL est_correlacion(const double *x, const double *y, int n) {
    VALIDAR_NAN(x, n, 2);
    VALIDAR_NAN(y, n, 2);
    double sx = est_desviacion_estandar(x, n, 0), sy = est_desviacion_estandar(y, n, 0);
    if (sx == 0 || sy == 0) return error_nan(EST_ERR_INDEFINIDO, "la correlacion no esta definida si una variable es constante");
    double r = est_covarianza(x, y, n, 0) / (sx * sy);
    if (r > 1) r = 1;
    if (r < -1) r = -1;
    ok();
    return r;
}

/* ===================================================================== */
/*  9. Matriz de correlación                                              */
/* ===================================================================== */
EST_API int EST_CALL est_matriz_correlacion(const double *datos, int variables, int n, double *salida) {
    if (!datos || !salida || variables < 2) return error_int(EST_ERR_DATOS, "se necesitan al menos 2 variables");
    for (int i = 0; i < variables; i++) {
        for (int j = 0; j < variables; j++) {
            if (i == j) { salida[i * variables + j] = 1; continue; }
            double r = est_correlacion(datos + (size_t)i * n, datos + (size_t)j * n, n);
            if (isnan(r)) return ultimo_error;
            salida[i * variables + j] = r;
        }
    }
    ok();
    return EST_OK;
}

/* ===================================================================== */
/*  10. Percentiles                                                       */
/*  FUENTE: método "tipo 7" de Hyndman y Fan (1996), The American         */
/*  Statistician 50(4), 361–365 (igual que Excel PERCENTIL.INC y NumPy).  */
/* ===================================================================== */
static double percentil_ordenado(const double *o, int n, double p) {
    double pos = (n - 1) * (p / 100.0);
    int base = (int)floor(pos);
    double resto = pos - base;
    return (base + 1 < n) ? o[base] + resto * (o[base + 1] - o[base]) : o[base];
}

EST_API double EST_CALL est_percentil(const double *x, int n, double p) {
    VALIDAR_NAN(x, n, 1);
    if (!(p >= 0 && p <= 100)) return error_nan(EST_ERR_PARAMETRO, "el percentil debe estar entre 0 y 100");
    double *o = copia_ordenada(x, n);
    if (!o) return error_nan(EST_ERR_MEMORIA, "sin memoria");
    double r = percentil_ordenado(o, n, p);
    free(o);
    ok();
    return r;
}

static int varios_percentiles(const double *x, int n, const double *ps, int cuantos, double *salida) {
    VALIDAR_INT(x, n, 1);
    if (!salida) return error_int(EST_ERR_DATOS, "salida nula");
    double *o = copia_ordenada(x, n);
    if (!o) return error_int(EST_ERR_MEMORIA, "sin memoria");
    for (int i = 0; i < cuantos; i++) salida[i] = percentil_ordenado(o, n, ps[i]);
    free(o);
    ok();
    return EST_OK;
}

EST_API int EST_CALL est_cuartiles(const double *x, int n, double salida[3]) {
    static const double ps[3] = {25, 50, 75};
    return varios_percentiles(x, n, ps, 3, salida);
}

EST_API int EST_CALL est_deciles(const double *x, int n, double salida[9]) {
    static const double ps[9] = {10, 20, 30, 40, 50, 60, 70, 80, 90};
    return varios_percentiles(x, n, ps, 9, salida);
}

/* ===================================================================== */
/*  11. Caja y bigote                                                     */
/*  FUENTE del criterio 1.5·RIC: Tukey, J. W. (1977), Exploratory Data    */
/*  Analysis, Addison-Wesley.                                             */
/* ===================================================================== */
EST_API int EST_CALL est_caja_bigote(const double *x, int n, double salida[10], double *atipicos) {
    if (!datos_validos(x, n, 1) || !salida) { error_int(EST_ERR_DATOS, "faltan datos"); return -1; }
    double *o = copia_ordenada(x, n);
    if (!o) { error_int(EST_ERR_MEMORIA, "sin memoria"); return -1; }
    double q1 = percentil_ordenado(o, n, 25), q2 = percentil_ordenado(o, n, 50), q3 = percentil_ordenado(o, n, 75);
    double ric = q3 - q1, li = q1 - 1.5 * ric, ls = q3 + 1.5 * ric;
    double bi = INFINITY, bs = -INFINITY;
    int cuantos = 0;
    for (int i = 0; i < n; i++) {
        if (o[i] >= li && o[i] <= ls) { if (o[i] < bi) bi = o[i]; if (o[i] > bs) bs = o[i]; }
        else { if (atipicos) atipicos[cuantos] = o[i]; cuantos++; }
    }
    salida[0] = o[0]; salida[1] = q1; salida[2] = q2; salida[3] = q3; salida[4] = o[n - 1];
    salida[5] = ric; salida[6] = li; salida[7] = ls; salida[8] = bi; salida[9] = bs;
    free(o);
    ok();
    return cuantos;
}

/* ===================================================================== */
/*  12. Gráficos XY                                                       */
/* ===================================================================== */
typedef struct { double x, y; } Par;
static int comparar_par(const void *a, const void *b) {
    const Par *p = (const Par *)a, *q = (const Par *)b;
    if (p->x != q->x) return (p->x > q->x) - (p->x < q->x);
    return (p->y > q->y) - (p->y < q->y);
}

EST_API int EST_CALL est_datos_xy(const double *x, const double *y, int n, double *xs, double *ys, double rangos[4]) {
    VALIDAR_INT(x, n, 1);
    VALIDAR_INT(y, n, 1);
    if (!xs || !ys || !rangos) return error_int(EST_ERR_DATOS, "salida nula");
    Par *p = (Par *)malloc(sizeof(Par) * (size_t)n);
    if (!p) return error_int(EST_ERR_MEMORIA, "sin memoria");
    for (int i = 0; i < n; i++) { p[i].x = x[i]; p[i].y = y[i]; }
    qsort(p, (size_t)n, sizeof(Par), comparar_par);
    rangos[0] = rangos[1] = p[0].x;
    rangos[2] = rangos[3] = p[0].y;
    for (int i = 0; i < n; i++) {
        xs[i] = p[i].x; ys[i] = p[i].y;
        if (p[i].y < rangos[2]) rangos[2] = p[i].y;
        if (p[i].y > rangos[3]) rangos[3] = p[i].y;
    }
    rangos[1] = p[n - 1].x;
    free(p);
    ok();
    return EST_OK;
}

/* ===================================================================== */
/*  13. Ajuste de curvas y mínimos cuadrados                              */
/* ===================================================================== */
/* Resuelve M·sol = b (M es m×m, se modifica) por eliminación gaussiana con pivoteo parcial. */
static int resolver_sistema(double *M, double *b, int m, double *sol) {
    for (int c = 0; c < m; c++) {
        int piv = c;
        for (int f = c + 1; f < m; f++) if (fabs(M[f * m + c]) > fabs(M[piv * m + c])) piv = f;
        if (fabs(M[piv * m + c]) < 1e-12) return EST_ERR_SINGULAR;
        if (piv != c) {
            for (int j = 0; j < m; j++) { double t = M[c * m + j]; M[c * m + j] = M[piv * m + j]; M[piv * m + j] = t; }
            double t = b[c]; b[c] = b[piv]; b[piv] = t;
        }
        for (int f = c + 1; f < m; f++) {
            double factor = M[f * m + c] / M[c * m + c];
            for (int j = c; j < m; j++) M[f * m + j] -= factor * M[c * m + j];
            b[f] -= factor * b[c];
        }
    }
    for (int f = m - 1; f >= 0; f--) {
        double s = b[f];
        for (int j = f + 1; j < m; j++) s -= M[f * m + j] * sol[j];
        sol[f] = s / M[f * m + f];
    }
    return EST_OK;
}

/* Arma y resuelve las ecuaciones normales (XᵀX)b = Xᵀy. */
static int ecuaciones_normales(const double *X, const double *y, int n, int m, double *b, int regularizar) {
    double *XtX = (double *)calloc((size_t)m * m, sizeof(double));
    double *Xty = (double *)calloc((size_t)m, sizeof(double));
    if (!XtX || !Xty) { free(XtX); free(Xty); return EST_ERR_MEMORIA; }
    for (int i = 0; i < n; i++)
        for (int r = 0; r < m; r++) {
            Xty[r] += X[i * m + r] * y[i];
            for (int c = 0; c < m; c++) XtX[r * m + c] += X[i * m + r] * X[i * m + c];
        }
    double *copia = (double *)malloc(sizeof(double) * (size_t)m * m);
    double *bcopia = (double *)malloc(sizeof(double) * (size_t)m);
    int res = EST_ERR_MEMORIA;
    if (copia && bcopia) {
        memcpy(copia, XtX, sizeof(double) * (size_t)m * m);
        memcpy(bcopia, Xty, sizeof(double) * (size_t)m);
        res = resolver_sistema(copia, bcopia, m, b);
        if (res == EST_ERR_SINGULAR && regularizar) {
            /* Regularización mínima λ = 1e-8·traza, igual que la versión JS. */
            double traza = 0;
            for (int i = 0; i < m; i++) traza += XtX[i * m + i];
            if (traza == 0) traza = 1;
            for (int i = 0; i < m; i++) XtX[i * m + i] += 1e-8 * traza;
            res = resolver_sistema(XtX, Xty, m, b);
        }
    }
    free(copia); free(bcopia); free(XtX); free(Xty);
    return res;
}

EST_API int EST_CALL est_minimos_cuadrados(const double *X, const double *y, int n, int m, double *b) {
    if (m < 1) return error_int(EST_ERR_PARAMETRO, "m debe ser >= 1");
    VALIDAR_INT(X, n * m, 1);
    VALIDAR_INT(y, n, 1);
    if (!b) return error_int(EST_ERR_DATOS, "salida nula");
    int r = ecuaciones_normales(X, y, n, m, b, 1);
    if (r) return error_int(r, "no se pudo resolver el sistema");
    ok();
    return EST_OK;
}

EST_API double EST_CALL est_evaluar_polinomio(const double *coef, int grado, double x) {
    if (!coef || grado < 0) return error_nan(EST_ERR_DATOS, "coeficientes nulos");
    double r = 0;
    for (int k = grado; k >= 0; k--) r = r * x + coef[k];   /* método de Horner */
    return r;
}

static double r2_de(const double *y, const double *pred, int n) {
    double my = suma(y, n) / n, tot = 0, res = 0;
    for (int i = 0; i < n; i++) { tot += (y[i] - my) * (y[i] - my); res += (y[i] - pred[i]) * (y[i] - pred[i]); }
    return tot == 0 ? 1 : 1 - res / tot;
}

EST_API int EST_CALL est_ajuste_polinomial(const double *x, const double *y, int n, int grado, double *coef, double *r2) {
    if (grado < 1) return error_int(EST_ERR_PARAMETRO, "el grado debe ser >= 1");
    VALIDAR_INT(x, n, grado + 1);
    VALIDAR_INT(y, n, grado + 1);
    if (!coef) return error_int(EST_ERR_DATOS, "salida nula");
    int m = grado + 1;
    double *X = (double *)malloc(sizeof(double) * (size_t)n * m);
    if (!X) return error_int(EST_ERR_MEMORIA, "sin memoria");
    for (int i = 0; i < n; i++) for (int k = 0; k < m; k++) X[i * m + k] = pow(x[i], k);
    int res = ecuaciones_normales(X, y, n, m, coef, 0);
    free(X);
    if (res) return error_int(res, "el sistema no tiene solucion unica (datos insuficientes o repetidos)");
    if (r2) {
        double *pred = (double *)malloc(sizeof(double) * (size_t)n);
        if (!pred) return error_int(EST_ERR_MEMORIA, "sin memoria");
        for (int i = 0; i < n; i++) pred[i] = est_evaluar_polinomio(coef, grado, x[i]);
        *r2 = r2_de(y, pred, n);
        free(pred);
    }
    ok();
    return EST_OK;
}

EST_API int EST_CALL est_regresion_lineal(const double *x, const double *y, int n, double salida[3]) {
    VALIDAR_INT(x, n, 2);
    VALIDAR_INT(y, n, 2);
    if (!salida) return error_int(EST_ERR_DATOS, "salida nula");
    double sx = 0, sy = 0, sxy = 0, sxx = 0;
    for (int i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxy += x[i] * y[i]; sxx += x[i] * x[i]; }
    double den = n * sxx - sx * sx;
    if (den == 0) return error_int(EST_ERR_INDEFINIDO, "todos los x son iguales: la pendiente no esta definida");
    double m = (n * sxy - sx * sy) / den, b = (sy - m * sx) / n;
    double my = sy / n, tot = 0, res = 0;
    for (int i = 0; i < n; i++) { tot += (y[i] - my) * (y[i] - my); res += (y[i] - (m * x[i] + b)) * (y[i] - (m * x[i] + b)); }
    salida[0] = m; salida[1] = b; salida[2] = tot == 0 ? 1 : 1 - res / tot;
    ok();
    return EST_OK;
}

EST_API int EST_CALL est_ajuste_plano(const double *x, const double *y, const double *z, int n, double salida[4]) {
    VALIDAR_INT(x, n, 3);
    VALIDAR_INT(y, n, 3);
    VALIDAR_INT(z, n, 3);
    if (!salida) return error_int(EST_ERR_DATOS, "salida nula");
    double *X = (double *)malloc(sizeof(double) * (size_t)n * 3), *pred = (double *)malloc(sizeof(double) * (size_t)n);
    if (!X || !pred) { free(X); free(pred); return error_int(EST_ERR_MEMORIA, "sin memoria"); }
    for (int i = 0; i < n; i++) { X[i * 3] = x[i]; X[i * 3 + 1] = y[i]; X[i * 3 + 2] = 1; }
    int r = ecuaciones_normales(X, z, n, 3, salida, 1);
    if (!r) {
        for (int i = 0; i < n; i++) pred[i] = salida[0] * x[i] + salida[1] * y[i] + salida[2];
        salida[3] = r2_de(z, pred, n);
    }
    free(X); free(pred);
    if (r) return error_int(r, "no se pudo resolver el sistema");
    ok();
    return EST_OK;
}

/* ===================================================================== */
/*  Generador pseudoaleatorio                                             */
/*  FUENTE: "mulberry32" de Tommy Ettinger (dominio público),             */
/*  https://gist.github.com/tommyettinger/46a874533244883189143505d203312c */
/* ===================================================================== */
typedef struct { uint32_t a; } Generador;

static double siguiente(Generador *g) {
    g->a += 0x6D2B79F5u;
    uint32_t t = g->a;
    t = (t ^ (t >> 15)) * (t | 1u);
    t ^= t + (t ^ (t >> 7)) * (t | 61u);
    return (double)(t ^ (t >> 14)) / 4294967296.0;
}

static _Thread_local Generador global = {42u};

EST_API void EST_CALL est_semilla(uint32_t semilla) { global.a = semilla; }
EST_API double EST_CALL est_aleatorio(void) { return siguiente(&global); }

/* ===================================================================== */
/*  14. k-medias                                                          */
/*  FUENTE de la inicialización k-means++: Arthur y Vassilvitskii (2007). */
/*  Sigue los mismos pasos que la versión JS, así la misma semilla da el  */
/*  mismo resultado en el navegador y en la DLL.                          */
/* ===================================================================== */
static double distancia2(const double *p, const double *q, int d) {
    double s = 0;
    for (int t = 0; t < d; t++) s += (p[t] - q[t]) * (p[t] - q[t]);
    return s;
}

EST_API int EST_CALL est_kmedias(const double *puntos, int n, int d, int k, uint32_t semilla, int max_iter,
                                 int *asig, double *cent, double *inercia) {
    if (d < 1 || !datos_validos(puntos, n * d, 1) || !asig || !cent) { error_int(EST_ERR_DATOS, "faltan puntos"); return -1; }
    if (k < 1 || k > n) { error_int(EST_ERR_PARAMETRO, "k debe estar entre 1 y el numero de puntos"); return -1; }
    if (max_iter <= 0) max_iter = 100;
    Generador g = {semilla};
    double *d2 = (double *)malloc(sizeof(double) * (size_t)n);
    double *sumas = (double *)malloc(sizeof(double) * (size_t)k * d);
    int *cuenta = (int *)malloc(sizeof(int) * (size_t)k);
    if (!d2 || !sumas || !cuenta) { free(d2); free(sumas); free(cuenta); error_int(EST_ERR_MEMORIA, "sin memoria"); return -1; }

    int primero = (int)floor(siguiente(&g) * n);
    memcpy(cent, puntos + (size_t)primero * d, sizeof(double) * (size_t)d);
    for (int c = 1; c < k; c++) {
        double total = 0;
        for (int i = 0; i < n; i++) {
            double mejor = INFINITY;
            for (int j = 0; j < c; j++) { double dd = distancia2(puntos + (size_t)i * d, cent + (size_t)j * d, d); if (dd < mejor) mejor = dd; }
            d2[i] = mejor;
            total += mejor;
        }
        double r = siguiente(&g) * total;
        int elegido = 0;
        if (total == 0) elegido = (int)floor(siguiente(&g) * n);
        else for (; elegido < n - 1; elegido++) { r -= d2[elegido]; if (r <= 0) break; }
        memcpy(cent + (size_t)c * d, puntos + (size_t)elegido * d, sizeof(double) * (size_t)d);
    }

    for (int i = 0; i < n; i++) asig[i] = -1;
    int iter = 0;
    for (; iter < max_iter; iter++) {
        int cambios = 0;
        for (int i = 0; i < n; i++) {
            int mejor = 0;
            double dMejor = INFINITY;
            for (int j = 0; j < k; j++) { double dd = distancia2(puntos + (size_t)i * d, cent + (size_t)j * d, d); if (dd < dMejor) { dMejor = dd; mejor = j; } }
            if (mejor != asig[i]) cambios++;
            asig[i] = mejor;
        }
        for (int j = 0; j < k * d; j++) sumas[j] = 0;
        for (int j = 0; j < k; j++) cuenta[j] = 0;
        for (int i = 0; i < n; i++) {
            cuenta[asig[i]]++;
            for (int t = 0; t < d; t++) sumas[asig[i] * d + t] += puntos[(size_t)i * d + t];
        }
        for (int j = 0; j < k; j++) if (cuenta[j]) for (int t = 0; t < d; t++) cent[j * d + t] = sumas[j * d + t] / cuenta[j];
        if (cambios == 0) break;
    }
    if (inercia) {
        double s = 0;
        for (int i = 0; i < n; i++) s += distancia2(puntos + (size_t)i * d, cent + (size_t)asig[i] * d, d);
        *inercia = s;
    }
    free(d2); free(sumas); free(cuenta);
    ok();
    return iter + 1;
}

/* ===================================================================== */
/*  Medidas adicionales                                                   */
/* ===================================================================== */
EST_API double EST_CALL est_minimo(const double *x, int n) {
    VALIDAR_NAN(x, n, 1);
    double m = x[0];
    for (int i = 1; i < n; i++) if (x[i] < m) m = x[i];
    ok();
    return m;
}
EST_API double EST_CALL est_maximo(const double *x, int n) {
    VALIDAR_NAN(x, n, 1);
    double m = x[0];
    for (int i = 1; i < n; i++) if (x[i] > m) m = x[i];
    ok();
    return m;
}

/* Coeficiente de asimetría de Fisher (poblacional). */
EST_API double EST_CALL est_sesgo(const double *x, int n) {
    VALIDAR_NAN(x, n, 2);
    double m = suma(x, n) / n, s = est_desviacion_estandar(x, n, 0), r = 0;
    if (s == 0) return error_nan(EST_ERR_INDEFINIDO, "el sesgo no esta definido si todos los datos son iguales");
    for (int i = 0; i < n; i++) { double z = (x[i] - m) / s; r += z * z * z; }
    ok();
    return r / n;
}

/* Curtosis K = n·Σ(x − x̄)⁴ / (Σ(x − x̄)²)². */
EST_API double EST_CALL est_curtosis(const double *x, int n) {
    VALIDAR_NAN(x, n, 2);
    double m = suma(x, n) / n, s2 = 0, s4 = 0;
    for (int i = 0; i < n; i++) { double d = (x[i] - m) * (x[i] - m); s2 += d; s4 += d * d; }
    if (s2 == 0) return error_nan(EST_ERR_INDEFINIDO, "la curtosis no esta definida si todos los datos son iguales");
    ok();
    return n * s4 / (s2 * s2);
}

EST_API double EST_CALL est_media_ponderada(const double *x, const double *w, int n) {
    VALIDAR_NAN(x, n, 1);
    VALIDAR_NAN(w, n, 1);
    double t = suma(w, n), s = 0;
    if (t <= 0) return error_nan(EST_ERR_PARAMETRO, "la suma de las frecuencias debe ser > 0");
    for (int i = 0; i < n; i++) s += x[i] * w[i];
    ok();
    return s / t;
}
EST_API double EST_CALL est_varianza_ponderada(const double *x, const double *w, int n) {
    double m = est_media_ponderada(x, w, n), s = 0;
    if (isnan(m)) return m;
    for (int i = 0; i < n; i++) s += w[i] * (x[i] - m) * (x[i] - m);
    return s / suma(w, n);
}

/* ===================================================================== */
/*  Combinatoria                                                          */
/* ===================================================================== */
EST_API double EST_CALL est_factorial(int n) {
    if (n < 0) return error_nan(EST_ERR_PARAMETRO, "n debe ser un entero >= 0");
    double r = 1;
    for (int i = 2; i <= n; i++) r *= i;
    ok();
    return r;
}
static double ln_factorial(int n) {
    double r = 0;
    for (int i = 2; i <= n; i++) r += log((double)i);
    return r;
}
EST_API double EST_CALL est_combinaciones(int n, int k) {
    if (n < 0) return error_nan(EST_ERR_PARAMETRO, "n debe ser un entero >= 0");
    ok();
    if (k < 0 || k > n) return 0;
    if (k > n - k) k = n - k;
    double r = 1;
    for (int i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return r < 9007199254740992.0 ? round(r) : r;
}
EST_API double EST_CALL est_permutaciones(int n, int k) {
    if (n < 0) return error_nan(EST_ERR_PARAMETRO, "n debe ser un entero >= 0");
    ok();
    if (k < 0 || k > n) return 0;
    double r = 1;
    for (int i = 0; i < k; i++) r *= n - i;
    return r;
}
static double ln_combinaciones(int n, int k) {
    if (k < 0 || k > n) return -INFINITY;
    if (k > n - k) k = n - k;
    double r = 0;
    for (int i = 1; i <= k; i++) r += log((double)(n - k + i) / i);
    return r;
}
/* p^a·(1−p)^b sin problemas con 0^0. */
static double potencias(double p, int a, int b) {
    double lp = a == 0 ? 0 : a * log(p), lq = b == 0 ? 0 : b * log(1 - p);
    return exp(lp + lq);
}

/* ===================================================================== */
/*  Distribuciones                                                        */
/* ===================================================================== */
#define P_VALIDA(p) ((p) >= 0 && (p) <= 1)
#define P_ABIERTA(p) ((p) > 0 && (p) <= 1)
#define ERR_P() error_nan(EST_ERR_PARAMETRO, "la probabilidad debe estar en [0, 1]")
#define ERR_POS(nombre) error_nan(EST_ERR_PARAMETRO, nombre " debe ser > 0")

EST_API double EST_CALL est_bernoulli_pmf(int x, double p) {
    if (!P_VALIDA(p)) return ERR_P();
    ok();
    return x == 1 ? p : x == 0 ? 1 - p : 0;
}
EST_API double EST_CALL est_binomial_pmf(int k, int n, double p) {
    if (n < 0) return error_nan(EST_ERR_PARAMETRO, "n debe ser >= 0");
    if (!P_VALIDA(p)) return ERR_P();
    ok();
    if (k < 0 || k > n) return 0;
    return exp(ln_combinaciones(n, k)) * potencias(p, k, n - k);
}
EST_API double EST_CALL est_binomial_fda(int k, int n, double p) {
    double s = 0;
    for (int i = 0; i <= k && i <= n; i++) { double v = est_binomial_pmf(i, n, p); if (isnan(v)) return v; s += v; }
    return s > 1 ? 1 : s;
}
EST_API double EST_CALL est_binomial_negativa_pmf(int k, int r, double p) {
    if (r < 1) return error_nan(EST_ERR_PARAMETRO, "r debe ser >= 1");
    if (!P_ABIERTA(p)) return error_nan(EST_ERR_PARAMETRO, "la probabilidad debe estar en (0, 1]");
    ok();
    if (k < r) return 0;
    return exp(ln_combinaciones(k - 1, r - 1)) * potencias(p, r, k - r);
}
EST_API double EST_CALL est_geometrica_pmf(int k, double p) {
    if (!P_ABIERTA(p)) return error_nan(EST_ERR_PARAMETRO, "la probabilidad debe estar en (0, 1]");
    ok();
    return k >= 1 ? potencias(p, 1, k - 1) : 0;
}
EST_API double EST_CALL est_geometrica_fda(int k, double p) {
    if (!P_ABIERTA(p)) return error_nan(EST_ERR_PARAMETRO, "la probabilidad debe estar en (0, 1]");
    ok();
    return k < 1 ? 0 : 1 - pow(1 - p, k);
}
EST_API double EST_CALL est_hipergeometrica_pmf(int k, int N, int K, int n) {
    if (N < 0 || K < 0 || n < 0 || K > N || n > N) return error_nan(EST_ERR_PARAMETRO, "se requiere 0 <= K <= N y 0 <= n <= N");
    ok();
    int minimo = n - (N - K) > 0 ? n - (N - K) : 0, maximo = n < K ? n : K;
    if (k < minimo || k > maximo) return 0;
    return exp(ln_combinaciones(K, k) + ln_combinaciones(N - K, n - k) - ln_combinaciones(N, n));
}
EST_API double EST_CALL est_poisson_pmf(int k, double lambda) {
    if (!(lambda > 0) || !isfinite(lambda)) return ERR_POS("lambda");
    ok();
    if (k < 0) return 0;
    return exp(-lambda + k * log(lambda) - ln_factorial(k));
}
EST_API double EST_CALL est_poisson_fda(int k, double lambda) {
    double s = 0;
    for (int i = 0; i <= k; i++) { double v = est_poisson_pmf(i, lambda); if (isnan(v)) return v; s += v; }
    return s > 1 ? 1 : s;
}
EST_API double EST_CALL est_uniforme_discreta_pmf(int x, int a, int b) {
    if (b < a) return error_nan(EST_ERR_PARAMETRO, "se requiere a <= b");
    ok();
    return (x >= a && x <= b) ? 1.0 / (b - a + 1) : 0;
}
EST_API double EST_CALL est_normal_pdf(double x, double mu, double sigma) {
    if (!(sigma > 0)) return ERR_POS("sigma");
    ok();
    return exp(-(x - mu) * (x - mu) / (2 * sigma * sigma)) / (sigma * sqrt(2 * M_PI));
}
/* FUENTE: Abramowitz y Stegun (1964), Handbook of Mathematical Functions, 26.2.17. */
EST_API double EST_CALL est_normal_fda(double x, double mu, double sigma) {
    if (!(sigma > 0)) return ERR_POS("sigma");
    double z = (x - mu) / sigma;
    double t = 1 / (1 + 0.2316419 * fabs(z));
    double cola = 0.3989422804014327 * exp(-z * z / 2) *
        t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    ok();
    return z < 0 ? cola : 1 - cola;
}
EST_API double EST_CALL est_exponencial_pdf(double x, double lambda) {
    if (!(lambda > 0)) return ERR_POS("lambda");
    ok();
    return x < 0 ? 0 : lambda * exp(-lambda * x);
}
EST_API double EST_CALL est_exponencial_fda(double x, double lambda) {
    if (!(lambda > 0)) return ERR_POS("lambda");
    ok();
    return x < 0 ? 0 : 1 - exp(-lambda * x);
}
/* FUENTE: aproximación de Lanczos (g = 7, 9 coeficientes) con los coeficientes del ejemplo de
   https://en.wikipedia.org/wiki/Lanczos_approximation, y fórmula de reflexión para z < 0.5. */
static const double LANCZOS[9] = {0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7};
EST_API double EST_CALL est_gamma(double z) {
    if (z <= 0 && z == floor(z)) return error_nan(EST_ERR_PARAMETRO, "gamma no esta definida para enteros <= 0");
    ok();
    if (z < 0.5) return M_PI / (sin(M_PI * z) * est_gamma(1 - z));
    z -= 1;
    double x = LANCZOS[0];
    for (int i = 1; i < 9; i++) x += LANCZOS[i] / (z + i);
    double t = z + 7.5;
    return sqrt(2 * M_PI) * pow(t, z + 0.5) * exp(-t) * x;
}
EST_API double EST_CALL est_gamma_pdf(double x, double k, double theta) {
    if (!(k > 0)) return ERR_POS("k");
    if (!(theta > 0)) return ERR_POS("theta");
    ok();
    if (x <= 0) return 0;
    return pow(x, k - 1) * exp(-x / theta) / (pow(theta, k) * est_gamma(k));
}

EST_API int EST_CALL est_momentos(const char *dist, double a, double b, double c, double *media, double *varianza) {
    if (!dist || !media || !varianza) return error_int(EST_ERR_DATOS, "argumentos nulos");
    double m, v;
    if (!strcmp(dist, "bernoulli")) { if (!P_VALIDA(a)) goto parametro; m = a; v = a * (1 - a); }
    else if (!strcmp(dist, "binomial")) { if (a < 0 || !P_VALIDA(b)) goto parametro; m = a * b; v = a * b * (1 - b); }
    else if (!strcmp(dist, "binomial_negativa")) { if (a < 1 || !P_ABIERTA(b)) goto parametro; m = a / b; v = a * (1 - b) / (b * b); }
    else if (!strcmp(dist, "geometrica")) { if (!P_ABIERTA(a)) goto parametro; m = 1 / a; v = (1 - a) / (a * a); }
    else if (!strcmp(dist, "hipergeometrica")) {
        if (a < 1 || b < 0 || c < 0 || b > a || c > a) goto parametro;
        double p = b / a;
        m = c * p; v = a > 1 ? c * p * (1 - p) * (a - c) / (a - 1) : 0;
    }
    else if (!strcmp(dist, "poisson")) { if (!(a > 0)) goto parametro; m = a; v = a; }
    else if (!strcmp(dist, "uniforme_discreta")) { if (b < a) goto parametro; m = (a + b) / 2; v = ((b - a + 1) * (b - a + 1) - 1) / 12; }
    else if (!strcmp(dist, "normal")) { if (!(b > 0)) goto parametro; m = a; v = b * b; }
    else if (!strcmp(dist, "exponencial")) { if (!(a > 0)) goto parametro; m = 1 / a; v = 1 / (a * a); }
    else if (!strcmp(dist, "gamma")) { if (!(a > 0) || !(b > 0)) goto parametro; m = a * b; v = a * b * b; }
    else return error_int(EST_ERR_PARAMETRO, "distribucion desconocida");
    *media = m; *varianza = v;
    ok();
    return EST_OK;
parametro:
    return error_int(EST_ERR_PARAMETRO, "parametros fuera de rango");
}

/* ===================================================================== */
/*  Simulación                                                            */
/* ===================================================================== */
EST_API int EST_CALL est_muestra_bernoulli(double p) {
    if (!P_VALIDA(p)) { ERR_P(); return -1; }
    return est_aleatorio() < p ? 1 : 0;
}
EST_API int EST_CALL est_muestra_binomial(int n, double p) {
    if (n < 0 || !P_VALIDA(p)) { ERR_P(); return -1; }
    int k = 0;
    for (int i = 0; i < n; i++) if (est_aleatorio() < p) k++;
    return k;
}
EST_API int EST_CALL est_muestra_geometrica(double p) {
    if (!P_ABIERTA(p)) { ERR_P(); return -1; }
    int k = 1;
    while (est_aleatorio() >= p) k++;
    return k;
}
EST_API int EST_CALL est_muestra_binomial_negativa(int r, double p) {
    if (r < 1 || !P_ABIERTA(p)) { ERR_P(); return -1; }
    int ensayos = 0, exitos = 0;
    while (exitos < r) { ensayos++; if (est_aleatorio() < p) exitos++; }
    return ensayos;
}
EST_API int EST_CALL est_muestra_hipergeometrica(int N, int K, int n) {
    if (N < 0 || K < 0 || n < 0 || K > N || n > N) { error_int(EST_ERR_PARAMETRO, "parametros fuera de rango"); return -1; }
    int quedanExitos = K, quedan = N, exitos = 0;
    for (int i = 0; i < n; i++) {
        int e = est_aleatorio() * quedan < quedanExitos;
        exitos += e; quedanExitos -= e; quedan--;
    }
    return exitos;
}
/* FUENTE: Knuth, TAOCP Vol. 2, sección 3.4.1. */
EST_API int EST_CALL est_muestra_poisson(double lambda) {
    if (!(lambda > 0)) { ERR_POS("lambda"); return -1; }
    double L = exp(-lambda), prod = est_aleatorio();
    int k = 0;
    while (prod > L) { k++; prod *= est_aleatorio(); }
    return k;
}
EST_API int EST_CALL est_muestra_uniforme_discreta(int a, int b) {
    if (b < a) { error_int(EST_ERR_PARAMETRO, "se requiere a <= b"); return a - 1; }
    return a + (int)floor(est_aleatorio() * (b - a + 1));
}
/* FUENTE: Box y Muller (1958), Annals of Mathematical Statistics 29(2). */
EST_API double EST_CALL est_muestra_normal(double mu, double sigma) {
    if (!(sigma > 0)) return ERR_POS("sigma");
    double u = 0, v = 0;
    while (u == 0) u = est_aleatorio();
    while (v == 0) v = est_aleatorio();
    return mu + sigma * sqrt(-2 * log(u)) * cos(2 * M_PI * v);
}
EST_API double EST_CALL est_muestra_exponencial(double lambda) {
    if (!(lambda > 0)) return ERR_POS("lambda");
    return -log(1 - est_aleatorio()) / lambda;   /* transformada inversa */
}
/* FUENTE: Marsaglia y Tsang (2000), ACM TOMS 26(3), 363–372. */
EST_API double EST_CALL est_muestra_gamma(double k, double theta) {
    if (!(k > 0)) return ERR_POS("k");
    if (!(theta > 0)) return ERR_POS("theta");
    if (k < 1) return est_muestra_gamma(k + 1, theta) * pow(est_aleatorio(), 1 / k);
    double d = k - 1.0 / 3, c = 1 / sqrt(9 * d);
    for (;;) {
        double x, v;
        do { x = est_muestra_normal(0, 1); v = 1 + c * x; } while (v <= 0);
        v = v * v * v;
        double u = est_aleatorio();
        if (u < 1 - 0.0331 * x * x * x * x) return d * v * theta;
        if (log(u) < 0.5 * x * x + d * (1 - v + log(v))) return d * v * theta;
    }
}
/* FUENTE: Fisher–Yates, versión de Durstenfeld (1964), CACM 7(7), 420. */
EST_API int EST_CALL est_barajar(double *x, int n) {
    if (!x || n < 0) return error_int(EST_ERR_DATOS, "arreglo nulo");
    for (int i = n - 1; i > 0; i--) {
        int j = (int)floor(est_aleatorio() * (i + 1));
        double t = x[i]; x[i] = x[j]; x[j] = t;
    }
    ok();
    return EST_OK;
}

/* ===================================================================== */
/*  Juegos de azar                                                        */
/* ===================================================================== */
EST_API double EST_CALL est_valor_esperado(double p, double pago) {
    if (!P_VALIDA(p)) return ERR_P();
    ok();
    return p * pago - (1 - p);
}

EST_API int EST_CALL est_suma_dados(int n, int caras, double *salida) {
    if (n < 1 || caras < 2) return error_int(EST_ERR_PARAMETRO, "se requiere n >= 1 y caras >= 2");
    if (!salida) return error_int(EST_ERR_DATOS, "salida nula");
    int largo = n * caras + 1;
    double *tmp = (double *)malloc(sizeof(double) * (size_t)largo);
    if (!tmp) return error_int(EST_ERR_MEMORIA, "sin memoria");
    for (int s = 0; s < largo; s++) salida[s] = 0;
    salida[0] = 1;
    for (int d = 0; d < n; d++) {                          /* convolución con un dado más */
        for (int s = 0; s < largo; s++) tmp[s] = 0;
        for (int s = 0; s <= d * caras; s++)
            if (salida[s] != 0) for (int k = 1; k <= caras; k++) tmp[s + k] += salida[s] / caras;
        memcpy(salida, tmp, sizeof(double) * (size_t)largo);
    }
    free(tmp);
    ok();
    return EST_OK;
}

/* ===================================================================== */
/*  Matrices                                                              */
/* ===================================================================== */
EST_API int EST_CALL est_matriz_suma(const double *A, const double *B, int f, int c, double *R) {
    VALIDAR_INT(A, f * c, 1); VALIDAR_INT(B, f * c, 1);
    if (!R) return error_int(EST_ERR_DATOS, "salida nula");
    for (int i = 0; i < f * c; i++) R[i] = A[i] + B[i];
    ok();
    return EST_OK;
}
EST_API int EST_CALL est_matriz_resta(const double *A, const double *B, int f, int c, double *R) {
    VALIDAR_INT(A, f * c, 1); VALIDAR_INT(B, f * c, 1);
    if (!R) return error_int(EST_ERR_DATOS, "salida nula");
    for (int i = 0; i < f * c; i++) R[i] = A[i] - B[i];
    ok();
    return EST_OK;
}
EST_API int EST_CALL est_matriz_multiplicar(const double *A, const double *B, int fa, int ca, int cb, double *R) {
    VALIDAR_INT(A, fa * ca, 1); VALIDAR_INT(B, ca * cb, 1);
    if (!R || R == A || R == B) return error_int(EST_ERR_DATOS, "salida nula o igual a una entrada");
    for (int i = 0; i < fa; i++)
        for (int j = 0; j < cb; j++) {
            double s = 0;
            for (int k = 0; k < ca; k++) s += A[i * ca + k] * B[k * cb + j];
            R[i * cb + j] = s;
        }
    ok();
    return EST_OK;
}
EST_API int EST_CALL est_matriz_transpuesta(const double *A, int f, int c, double *R) {
    VALIDAR_INT(A, f * c, 1);
    if (!R || R == A) return error_int(EST_ERR_DATOS, "salida nula o igual a la entrada");
    for (int i = 0; i < f; i++) for (int j = 0; j < c; j++) R[j * f + i] = A[i * c + j];
    ok();
    return EST_OK;
}
/* Determinante por eliminación gaussiana con pivoteo parcial. */
EST_API double EST_CALL est_matriz_determinante(const double *M, int n) {
    VALIDAR_NAN(M, n * n, 1);
    double *A = (double *)malloc(sizeof(double) * (size_t)n * n);
    if (!A) return error_nan(EST_ERR_MEMORIA, "sin memoria");
    memcpy(A, M, sizeof(double) * (size_t)n * n);
    double det = 1;
    for (int c = 0; c < n; c++) {
        int piv = c;
        for (int f = c + 1; f < n; f++) if (fabs(A[f * n + c]) > fabs(A[piv * n + c])) piv = f;
        if (A[piv * n + c] == 0) { det = 0; break; }
        if (piv != c) { for (int j = 0; j < n; j++) { double t = A[c * n + j]; A[c * n + j] = A[piv * n + j]; A[piv * n + j] = t; } det = -det; }
        det *= A[c * n + c];
        for (int f = c + 1; f < n; f++) {
            double factor = A[f * n + c] / A[c * n + c];
            for (int j = c; j < n; j++) A[f * n + j] -= factor * A[c * n + j];
        }
    }
    free(A);
    ok();
    return det;
}
/* Inversa por Gauss–Jordan con pivoteo parcial. */
EST_API int EST_CALL est_matriz_inversa(const double *M, int n, double *R) {
    VALIDAR_INT(M, n * n, 1);
    if (!R) return error_int(EST_ERR_DATOS, "salida nula");
    int w = 2 * n;
    double *A = (double *)malloc(sizeof(double) * (size_t)n * w);
    if (!A) return error_int(EST_ERR_MEMORIA, "sin memoria");
    for (int i = 0; i < n; i++) for (int j = 0; j < w; j++) A[i * w + j] = j < n ? M[i * n + j] : (j - n == i);
    for (int c = 0; c < n; c++) {
        int piv = c;
        for (int f = c + 1; f < n; f++) if (fabs(A[f * w + c]) > fabs(A[piv * w + c])) piv = f;
        if (fabs(A[piv * w + c]) < 1e-12) { free(A); return error_int(EST_ERR_SINGULAR, "la matriz no tiene inversa (determinante = 0)"); }
        if (piv != c) for (int j = 0; j < w; j++) { double t = A[c * w + j]; A[c * w + j] = A[piv * w + j]; A[piv * w + j] = t; }
        double p = A[c * w + c];
        for (int j = 0; j < w; j++) A[c * w + j] /= p;
        for (int f = 0; f < n; f++) {
            if (f == c) continue;
            double factor = A[f * w + c];
            for (int j = 0; j < w; j++) A[f * w + j] -= factor * A[c * w + j];
        }
    }
    for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) R[i * n + j] = A[i * w + n + j];
    free(A);
    ok();
    return EST_OK;
}
EST_API int EST_CALL est_matriz_division(const double *A, const double *B, int fa, int n, double *R) {
    double *inv = (double *)malloc(sizeof(double) * (size_t)n * n);
    if (!inv) return error_int(EST_ERR_MEMORIA, "sin memoria");
    int r = est_matriz_inversa(B, n, inv);
    if (!r) r = est_matriz_multiplicar(A, inv, fa, n, n, R);
    free(inv);
    return r;
}
