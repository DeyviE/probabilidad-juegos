// Ejemplo: usar la librería propia desde C++ (el encabezado ya trae extern "C").
//
// Compilar (Windows, con zig o con MinGW-w64):
//   zig c++ ejemplo.cpp -I..\.. ..\..\bin\win-x64\estadistica.lib -o ejemplo.exe
// Con Visual Studio (cl.exe):
//   cl /EHsc ejemplo.cpp /I..\.. ..\..\bin\win-x64\estadistica.lib
// En Linux:
//   g++ ejemplo.cpp -I../.. -L../../bin/linux-x64 -lestadistica -o ejemplo
#include <cmath>
#include <cstdio>
#include <vector>
#include "estadistica.h"

int main() {
    std::printf("%s desde C++\n\n", est_version());

    std::vector<double> ganancias = {2, 4, 4, 4, 5, 5, 7, 9};
    int n = static_cast<int>(ganancias.size());
    std::printf("media      = %g\n", est_media(ganancias.data(), n));
    std::printf("mediana    = %g\n", est_mediana(ganancias.data(), n));
    std::printf("desviacion = %g\n", est_desviacion_estandar(ganancias.data(), n, 0));

    double q[3];
    est_cuartiles(ganancias.data(), n, q);
    std::printf("cuartiles  = %g, %g, %g\n", q[0], q[1], q[2]);

    // Distribución exacta de la suma de 3 dados
    std::vector<double> dist(3 * 6 + 1);
    est_suma_dados(3, 6, dist.data());
    std::printf("P(3 dados suman 10) = %.4f\n", dist[10]);

    // Simulación reproducible con semilla
    est_semilla(2024);
    double suma = 0;
    for (int i = 0; i < 100000; i++) suma += est_muestra_normal(100, 15);
    std::printf("media de 100000 normales(100, 15) = %.3f\n", suma / 100000);

    if (std::isnan(est_correlacion(ganancias.data(), ganancias.data(), 1)))
        std::printf("error controlado: %s\n", est_mensaje_error());
    return 0;
}
