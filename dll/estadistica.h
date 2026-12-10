/*
 * estadistica.h — Librería propia de probabilidad y estadística (versión C / DLL).
 *
 * Son las mismas funciones de assets/estadistica.js, con una interfaz en C para que
 * cualquier lenguaje que cargue DLL (Python, C#, Java, C/C++, Node, VBA, R, Go, Rust…)
 * pueda usarlas.
 *
 * Convenciones de la interfaz (iguales en todas las funciones):
 *   - Los arreglos se pasan como puntero + longitud:  const double *x, int n
 *   - Las matrices son arreglos planos por renglones (row-major): A[i*columnas + j]
 *   - Las funciones que devuelven un número (double) regresan NaN si hay un error.
 *   - Las funciones que llenan arreglos devuelven un int: 0 = correcto, distinto de 0 =
 *     código de error (EST_ERR_*). El arreglo de salida lo reserva quien llama.
 *   - est_ultimo_error() y est_mensaje_error() explican el último error ocurrido.
 *   - Convención de llamada: cdecl (en Windows de 64 bits es la única que existe).
 *   - Varianza, desviación y covarianza: muestral = 0 → ÷ n (poblacional), 1 → ÷ (n − 1).
 */
#ifndef ESTADISTICA_H
#define ESTADISTICA_H

#include <stdint.h>

#if defined(_WIN32)
#  if defined(ESTADISTICA_EXPORTS)
#    define EST_API __declspec(dllexport)
#  else
#    define EST_API __declspec(dllimport)
#  endif
#  define EST_CALL __cdecl
#else
#  define EST_API __attribute__((visibility("default")))
#  define EST_CALL
#endif

#ifdef __cplusplus
extern "C" {
#endif

/* ---------- Códigos de error ---------- */
#define EST_OK               0
#define EST_ERR_DATOS        1   /* faltan datos, puntero nulo o un valor no es finito */
#define EST_ERR_PARAMETRO    2   /* parámetro fuera de rango (p ∉ [0,1], σ ≤ 0, k inválido…) */
#define EST_ERR_TAMANO       3   /* tamaños incompatibles (x e y, filas y columnas…) */
#define EST_ERR_SINGULAR     4   /* matriz singular o sistema sin solución única */
#define EST_ERR_MEMORIA      5   /* no se pudo reservar memoria */
#define EST_ERR_INDEFINIDO   6   /* resultado no definido (p. ej. datos constantes) */

EST_API const char *EST_CALL est_version(void);
EST_API int         EST_CALL est_ultimo_error(void);
EST_API const char *EST_CALL est_mensaje_error(void);

/* ============ Los 14 conceptos ============ */
/* 1–3. Tendencia central */
EST_API double EST_CALL est_media(const double *x, int n);
EST_API double EST_CALL est_mediana(const double *x, int n);
/* Escribe las modas (ordenadas) en `modas` (capacidad n) y su frecuencia en *frecuencia.
   Devuelve cuántas modas hay; 0 si no hay moda (todos los valores se repiten igual); −1 si hay error. */
EST_API int    EST_CALL est_moda(const double *x, int n, double *modas, int *frecuencia);

/* 4. Histograma. clases = 0 → regla de Sturges. `limites` debe tener clases+1 lugares y
   `frecuencias` clases lugares. Devuelve el número de clases usado o −1 si hay error. */
EST_API int    EST_CALL est_clases_sturges(int n);
EST_API int    EST_CALL est_histograma(const double *x, int n, int clases, double *limites, int *frecuencias);

/* 5–8. Dispersión y asociación */
EST_API double EST_CALL est_varianza(const double *x, int n, int muestral);
EST_API double EST_CALL est_desviacion_estandar(const double *x, int n, int muestral);
EST_API double EST_CALL est_covarianza(const double *x, const double *y, int n, int muestral);
EST_API double EST_CALL est_correlacion(const double *x, const double *y, int n);

/* 9. Matriz de correlación. `datos` tiene `variables` renglones de `n` observaciones
   (datos[v*n + i]). `salida` es variables × variables. */
EST_API int    EST_CALL est_matriz_correlacion(const double *datos, int variables, int n, double *salida);

/* 10. Percentiles (método tipo 7 = Excel PERCENTIL.INC = NumPy) */
EST_API double EST_CALL est_percentil(const double *x, int n, double p);
EST_API int    EST_CALL est_cuartiles(const double *x, int n, double salida[3]);
EST_API int    EST_CALL est_deciles(const double *x, int n, double salida[9]);

/* 11. Caja y bigote (Tukey 1.5·RIC). salida[10] = { mínimo, Q1, mediana, Q3, máximo, RIC,
   límite inferior, límite superior, bigote inferior, bigote superior }.
   Devuelve el número de datos atípicos (y los escribe ordenados en `atipicos`, capacidad n,
   que puede ser NULL) o −1 si hay error. */
EST_API int    EST_CALL est_caja_bigote(const double *x, int n, double salida[10], double *atipicos);

/* 12. Gráficos XY: ordena los pares por x. rangos[4] = { xmin, xmax, ymin, ymax }. */
EST_API int    EST_CALL est_datos_xy(const double *x, const double *y, int n, double *xs, double *ys, double rangos[4]);

/* 13. Ajuste de curvas: y = a0 + a1·x + … + ag·x^g. `coeficientes` tiene grado+1 lugares. */
EST_API int    EST_CALL est_ajuste_polinomial(const double *x, const double *y, int n, int grado, double *coeficientes, double *r2);
EST_API double EST_CALL est_evaluar_polinomio(const double *coeficientes, int grado, double x);
/* Recta y = m·x + b. salida[3] = { pendiente, intercepto, R² } */
EST_API int    EST_CALL est_regresion_lineal(const double *x, const double *y, int n, double salida[3]);
/* Plano z = a·x + b·y + c. salida[4] = { a, b, c, R² } */
EST_API int    EST_CALL est_ajuste_plano(const double *x, const double *y, const double *z, int n, double salida[4]);
/* min ‖X·b − y‖², X es n × m por renglones. `b` tiene m lugares. */
EST_API int    EST_CALL est_minimos_cuadrados(const double *X, const double *y, int n, int m, double *b);

/* 14. Clusters: k-medias con k-means++ y semilla (mismo resultado que la versión JS).
   puntos: n × d por renglones. asignaciones: n. centroides: k × d. inercia: puede ser NULL.
   Devuelve las iteraciones realizadas o −1 si hay error. */
EST_API int    EST_CALL est_kmedias(const double *puntos, int n, int d, int k, uint32_t semilla, int max_iter,
                                    int *asignaciones, double *centroides, double *inercia);

/* ============ Medidas adicionales ============ */
EST_API double EST_CALL est_minimo(const double *x, int n);
EST_API double EST_CALL est_maximo(const double *x, int n);
EST_API double EST_CALL est_sesgo(const double *x, int n);
EST_API double EST_CALL est_curtosis(const double *x, int n);          /* K; el exceso es K − 3 */
EST_API double EST_CALL est_media_ponderada(const double *x, const double *pesos, int n);
EST_API double EST_CALL est_varianza_ponderada(const double *x, const double *pesos, int n);

/* ============ Combinatoria ============ */
EST_API double EST_CALL est_factorial(int n);
EST_API double EST_CALL est_combinaciones(int n, int k);
EST_API double EST_CALL est_permutaciones(int n, int k);

/* ============ Distribuciones ============ */
EST_API double EST_CALL est_bernoulli_pmf(int x, double p);
EST_API double EST_CALL est_binomial_pmf(int k, int n, double p);
EST_API double EST_CALL est_binomial_fda(int k, int n, double p);
EST_API double EST_CALL est_binomial_negativa_pmf(int k, int r, double p);   /* r-ésimo éxito en el ensayo k */
EST_API double EST_CALL est_geometrica_pmf(int k, double p);                 /* primer éxito en el ensayo k */
EST_API double EST_CALL est_geometrica_fda(int k, double p);
EST_API double EST_CALL est_hipergeometrica_pmf(int k, int N, int K, int n);
EST_API double EST_CALL est_poisson_pmf(int k, double lambda);
EST_API double EST_CALL est_poisson_fda(int k, double lambda);
EST_API double EST_CALL est_uniforme_discreta_pmf(int x, int a, int b);
EST_API double EST_CALL est_normal_pdf(double x, double mu, double sigma);
EST_API double EST_CALL est_normal_fda(double x, double mu, double sigma);
EST_API double EST_CALL est_exponencial_pdf(double x, double lambda);
EST_API double EST_CALL est_exponencial_fda(double x, double lambda);
EST_API double EST_CALL est_gamma(double z);
EST_API double EST_CALL est_gamma_pdf(double x, double k, double theta);
/* Media y varianza teóricas. distribucion: "bernoulli"(p), "binomial"(n,p), "binomial_negativa"(r,p),
   "geometrica"(p), "hipergeometrica"(N,K,n), "poisson"(λ), "uniforme_discreta"(a,b),
   "normal"(μ,σ), "exponencial"(λ), "gamma"(k,θ). Los parámetros sobrantes se ignoran. */
EST_API int    EST_CALL est_momentos(const char *distribucion, double a, double b, double c, double *media, double *varianza);

/* ============ Simulación (generador mulberry32 con semilla) ============ */
EST_API void   EST_CALL est_semilla(uint32_t semilla);
EST_API double EST_CALL est_aleatorio(void);                 /* uniforme en [0, 1) */
EST_API int    EST_CALL est_muestra_bernoulli(double p);
EST_API int    EST_CALL est_muestra_binomial(int n, double p);
EST_API int    EST_CALL est_muestra_geometrica(double p);
EST_API int    EST_CALL est_muestra_binomial_negativa(int r, double p);
EST_API int    EST_CALL est_muestra_hipergeometrica(int N, int K, int n);
EST_API int    EST_CALL est_muestra_poisson(double lambda);
EST_API int    EST_CALL est_muestra_uniforme_discreta(int a, int b);
EST_API double EST_CALL est_muestra_normal(double mu, double sigma);
EST_API double EST_CALL est_muestra_exponencial(double lambda);
EST_API double EST_CALL est_muestra_gamma(double k, double theta);
EST_API int    EST_CALL est_barajar(double *x, int n);       /* Fisher–Yates en el mismo arreglo */

/* ============ Juegos de azar ============ */
EST_API double EST_CALL est_valor_esperado(double p, double pago);
/* Probabilidad de cada suma de n dados de c caras; salida[s] = P(suma = s), con n·caras + 1 lugares. */
EST_API int    EST_CALL est_suma_dados(int n, int caras, double *salida);

/* ============ Matrices (por renglones) ============ */
EST_API int    EST_CALL est_matriz_suma(const double *A, const double *B, int filas, int columnas, double *R);
EST_API int    EST_CALL est_matriz_resta(const double *A, const double *B, int filas, int columnas, double *R);
EST_API int    EST_CALL est_matriz_multiplicar(const double *A, const double *B, int fa, int ca, int cb, double *R);
EST_API int    EST_CALL est_matriz_transpuesta(const double *A, int filas, int columnas, double *R);
EST_API double EST_CALL est_matriz_determinante(const double *A, int n);
EST_API int    EST_CALL est_matriz_inversa(const double *A, int n, double *R);
EST_API int    EST_CALL est_matriz_division(const double *A, const double *B, int fa, int n, double *R);  /* A · B⁻¹ */

#ifdef __cplusplus
}
#endif
#endif /* ESTADISTICA_H */
