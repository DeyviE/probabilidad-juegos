/*
 * pruebas.c — Pruebas de la DLL con los mismos valores de referencia que tests/casos.js
 * (verificados con NumPy/SciPy). Se enlaza contra estadistica.dll.
 */
#include <math.h>
#include <stdio.h>
#include "estadistica.h"

static int total = 0, fallas = 0;

static void cerca(const char *nombre, double real, double esperado, double tol) {
    total++;
    if (!(fabs(real - esperado) <= tol)) { fallas++; printf("  FALLA  %-45s esperado %.12g, se obtuvo %.12g\n", nombre, esperado, real); }
    else printf("  ok     %s\n", nombre);
}
static void verdadero(const char *nombre, int cond) {
    total++;
    if (!cond) { fallas++; printf("  FALLA  %s\n", nombre); } else printf("  ok     %s\n", nombre);
}

int main(void) {
    const double A[] = {2, 4, 4, 4, 5, 5, 7, 9};
    const double X[] = {1, 2, 3, 4, 5}, Y[] = {2, 4, 5, 4, 5};
    const double UNO_A_DIEZ[] = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
    const double CON_ATIPICO[] = {1, 2, 3, 4, 5, 6, 7, 8, 9, 30};
    const double PX[] = {0, 1, 2, 3, 4}, PY[] = {1.1, 1.9, 5.2, 9.8, 17.1};
    double s[10], c[3];
    int f;

    printf("%s\n\n-- Los 14 conceptos --\n", est_version());
    cerca("1. media de A = 5", est_media(A, 8), 5, 1e-12);
    cerca("2. mediana de A = 4.5", est_mediana(A, 8), 4.5, 1e-12);
    double modas[8];
    int nm = est_moda(A, 8, modas, &f);
    verdadero("3. moda de A = 4 (3 veces)", nm == 1 && modas[0] == 4 && f == 3);
    verdadero("3. sin moda si todos se repiten igual", est_moda(X, 3, modas, &f) == 0);
    const double H[] = {1, 2, 2, 3, 3, 3, 4, 4, 4, 4};
    double lim[6]; int fr[5];
    verdadero("4. histograma: Sturges con n = 10 da 5 clases", est_clases_sturges(10) == 5);
    int k = est_histograma(H, 10, 5, lim, fr);
    verdadero("4. frecuencias = np.histogram(bins=5) [1,2,0,3,4]", k == 5 && fr[0] == 1 && fr[1] == 2 && fr[2] == 0 && fr[3] == 3 && fr[4] == 4);
    cerca("4. limite de la clase 2 = 1.6", lim[1], 1.6, 1e-12);
    cerca("5. varianza poblacional de A = 4", est_varianza(A, 8, 0), 4, 1e-12);
    cerca("5. varianza muestral de A = 32/7", est_varianza(A, 8, 1), 32.0 / 7, 1e-12);
    cerca("6. desviacion estandar de A = 2", est_desviacion_estandar(A, 8, 0), 2, 1e-12);
    cerca("7. covarianza muestral = np.cov = 1.5", est_covarianza(X, Y, 5, 1), 1.5, 1e-12);
    cerca("8. correlacion = np.corrcoef = 0.7745967", est_correlacion(X, Y, 5), 0.7745966692414834, 1e-12);
    const double datos3[] = {1, 2, 3, 4, 5, 2, 4, 5, 4, 5, 5, 4, 3, 2, 1};
    double mc[9];
    est_matriz_correlacion(datos3, 3, 5, mc);
    cerca("9. matriz de correlacion: r(X, -X) = -1", mc[2], -1, 1e-12);
    cerca("10. percentil 90 de 1..10 = 9.1", est_percentil(UNO_A_DIEZ, 10, 90), 9.1, 1e-12);
    est_cuartiles(UNO_A_DIEZ, 10, c);
    verdadero("10. cuartiles de 1..10 = 3.25, 5.5, 7.75", fabs(c[0] - 3.25) < 1e-12 && fabs(c[1] - 5.5) < 1e-12 && fabs(c[2] - 7.75) < 1e-12);
    double atip[10];
    int na = est_caja_bigote(CON_ATIPICO, 10, s, atip);
    verdadero("11. caja y bigote: 30 es atipico", na == 1 && atip[0] == 30);
    cerca("11. bigote superior = 9", s[9], 9, 1e-12);
    double xs[3], ys[3], rg[4];
    const double xd[] = {3, 1, 2}, yd[] = {30, 10, 20};
    est_datos_xy(xd, yd, 3, xs, ys, rg);
    verdadero("12. graficos XY ordena por x", xs[0] == 1 && ys[0] == 10 && xs[2] == 3 && rg[3] == 30);
    double coef[3], r2;
    est_ajuste_polinomial(PX, PY, 5, 2, coef, &r2);
    cerca("13. parabola = np.polyfit: a0", coef[0], 1.08285714, 1e-7);
    cerca("13. parabola = np.polyfit: a2", coef[2], 1.02142857, 1e-7);
    cerca("13. R2 de la parabola", r2, 0.9994216975149423, 1e-9);
    const double puntos[] = {1, 1, 1.5, 2, 2, 1, 1, 1.8, 10, 10, 10.5, 11, 11, 10, 10, 10.7};   /* DOS_GRUPOS */
    int asig[8]; double cent[4], inercia;
    est_kmedias(puntos, 8, 2, 2, 7, 100, asig, cent, &inercia);
    verdadero("14. k-medias separa los dos grupos", asig[0] == asig[3] && asig[4] == asig[7] && asig[0] != asig[4]);
    int g = asig[0];
    verdadero("14. centroides = [1.375, 1.45] y [10.375, 10.425]",
              fabs(cent[g * 2] - 1.375) < 1e-12 && fabs(cent[g * 2 + 1] - 1.45) < 1e-12 &&
              fabs(cent[(1 - g) * 2] - 10.375) < 1e-12 && fabs(cent[(1 - g) * 2 + 1] - 10.425) < 1e-12);

    printf("\n-- Funciones adicionales --\n");
    cerca("sesgo de A = 0.65625", est_sesgo(A, 8), 0.65625, 1e-12);
    cerca("curtosis de A = 2.78125", est_curtosis(A, 8), 2.78125, 1e-12);
    cerca("C(52, 5) = 2598960", est_combinaciones(52, 5), 2598960, 0);
    cerca("Binomial P(X=3 | 10, 0.3)", est_binomial_pmf(3, 10, 0.3), 0.266827932, 1e-9);
    cerca("Poisson P(X<=2 | 3)", est_poisson_fda(2, 3), 0.42319008112684353, 1e-12);
    cerca("Hipergeometrica: 1 as en 5 cartas", est_hipergeometrica_pmf(1, 52, 4, 5), 0.2994736356080894, 1e-12);
    cerca("Binomial negativa P(X=5 | 3, 0.4)", est_binomial_negativa_pmf(5, 3, 0.4), 0.13824, 1e-12);
    cerca("Normal Phi(1.96)", est_normal_fda(1.96, 0, 1), 0.9750021048517796, 1e-7);
    cerca("Gamma(4.5)", est_gamma(4.5), 11.631728396567446, 1e-10);
    double m, v;
    est_momentos("geometrica", 0.25, 0, 0, &m, &v);
    verdadero("momentos geometrica(0.25) = 4 y 12", fabs(m - 4) < 1e-12 && fabs(v - 12) < 1e-12);
    double dados[13];
    est_suma_dados(2, 6, dados);
    cerca("dos dados: P(suma = 7) = 1/6", dados[7], 1.0 / 6, 1e-12);
    cerca("ruleta europea a un numero: EV = -1/37", est_valor_esperado(1.0 / 37, 35), -1.0 / 37, 1e-12);
    const double M3[] = {2, 1, 3, 0, -1, 4, 1, 2, 0};
    cerca("determinante 3x3 = -9", est_matriz_determinante(M3, 3), -9, 1e-12);
    const double M2[] = {4, 7, 2, 6};
    double inv[4];
    est_matriz_inversa(M2, 2, inv);
    verdadero("inversa = np.linalg.inv", fabs(inv[0] - 0.6) < 1e-12 && fabs(inv[1] + 0.7) < 1e-12 && fabs(inv[2] + 0.2) < 1e-12 && fabs(inv[3] - 0.4) < 1e-12);
    const double sing[] = {1, 2, 2, 4};
    verdadero("matriz singular -> EST_ERR_SINGULAR", est_matriz_inversa(sing, 2, inv) == EST_ERR_SINGULAR);
    verdadero("p fuera de [0,1] -> NaN y codigo de error", isnan(est_binomial_pmf(1, 5, 1.2)) && est_ultimo_error() == EST_ERR_PARAMETRO);

    est_semilla(1);
    double sp = 0;
    for (int i = 0; i < 20000; i++) sp += est_muestra_poisson(4);
    cerca("media de 20000 Poisson(4) ~ 4", sp / 20000, 4, 0.05);
    est_semilla(2);
    double sg = 0;
    for (int i = 0; i < 20000; i++) sg += est_muestra_gamma(2, 3);
    cerca("media de 20000 Gamma(2, 3) ~ 6", sg / 20000, 6, 0.1);

    printf("\n%d pruebas, %d correctas, %d fallas\n", total, total - fallas, fallas);
    return fallas ? 1 : 0;
}
