// Ejemplo: usar la librería propia (estadistica.dll) desde Java con la API estándar
// java.lang.foreign (Foreign Function & Memory, incluida desde Java 22; no necesita JNA ni JNI).
//
// Ejecutar (desde esta carpeta):
//   java --enable-native-access=ALL-UNNAMED Ejemplo.java ..\..\bin\win-x64\estadistica.dll
// En Linux/macOS se pasa la ruta de libestadistica.so / libestadistica.dylib.
import java.lang.foreign.*;
import java.lang.invoke.MethodHandle;
import java.nio.file.Path;

import static java.lang.foreign.ValueLayout.*;

public class Ejemplo {
    static final Linker LINKER = Linker.nativeLinker();
    static SymbolLookup lib;
    static int fallas = 0;

    /** Busca la función `nombre` en la DLL con la firma (resultado, argumentos...). */
    static MethodHandle f(String nombre, MemoryLayout resultado, MemoryLayout... args) {
        FunctionDescriptor fd = resultado == null ? FunctionDescriptor.ofVoid(args) : FunctionDescriptor.of(resultado, args);
        return LINKER.downcallHandle(lib.find(nombre).orElseThrow(), fd);
    }

    static void revisar(String nombre, double real, double esperado) {
        boolean ok = Math.abs(real - esperado) < 1e-9;
        if (!ok) fallas++;
        System.out.printf("%s %-28s %s%n", ok ? "ok   " : "FALLA", nombre, real);
    }

    public static void main(String[] argumentos) throws Throwable {
        String ruta = argumentos.length > 0 ? argumentos[0] : "../../bin/win-x64/estadistica.dll";
        try (Arena arena = Arena.ofConfined()) {
            lib = SymbolLookup.libraryLookup(Path.of(ruta), arena);

            MethodHandle version = f("est_version", ADDRESS);
            MethodHandle mensaje = f("est_mensaje_error", ADDRESS);
            MethodHandle media = f("est_media", JAVA_DOUBLE, ADDRESS, JAVA_INT);
            MethodHandle mediana = f("est_mediana", JAVA_DOUBLE, ADDRESS, JAVA_INT);
            MethodHandle varianza = f("est_varianza", JAVA_DOUBLE, ADDRESS, JAVA_INT, JAVA_INT);
            MethodHandle correlacion = f("est_correlacion", JAVA_DOUBLE, ADDRESS, ADDRESS, JAVA_INT);
            MethodHandle percentil = f("est_percentil", JAVA_DOUBLE, ADDRESS, JAVA_INT, JAVA_DOUBLE);
            MethodHandle ajuste = f("est_ajuste_polinomial", JAVA_INT, ADDRESS, ADDRESS, JAVA_INT, JAVA_INT, ADDRESS, ADDRESS);
            MethodHandle binomial = f("est_binomial_pmf", JAVA_DOUBLE, JAVA_INT, JAVA_INT, JAVA_DOUBLE);
            MethodHandle poisson = f("est_poisson_fda", JAVA_DOUBLE, JAVA_INT, JAVA_DOUBLE);
            MethodHandle combinaciones = f("est_combinaciones", JAVA_DOUBLE, JAVA_INT, JAVA_INT);
            MethodHandle sumaDados = f("est_suma_dados", JAVA_INT, JAVA_INT, JAVA_INT, ADDRESS);
            MethodHandle determinante = f("est_matriz_determinante", JAVA_DOUBLE, ADDRESS, JAVA_INT);

            MemorySegment v = ((MemorySegment) version.invokeExact()).reinterpret(100);
            System.out.println(v.getString(0) + " desde Java " + Runtime.version().feature());

            double[] a = {2, 4, 4, 4, 5, 5, 7, 9};
            MemorySegment A = arena.allocateFrom(JAVA_DOUBLE, a);
            MemorySegment X = arena.allocateFrom(JAVA_DOUBLE, 1, 2, 3, 4, 5);
            MemorySegment Y = arena.allocateFrom(JAVA_DOUBLE, 2, 4, 5, 4, 5);

            revisar("media", (double) media.invokeExact(A, a.length), 5);
            revisar("mediana", (double) mediana.invokeExact(A, a.length), 4.5);
            revisar("varianza muestral", (double) varianza.invokeExact(A, a.length, 1), 32.0 / 7);
            revisar("correlacion", (double) correlacion.invokeExact(X, Y, 5), 0.7745966692414834);
            revisar("percentil 90", (double) percentil.invokeExact(A, a.length, 90.0), 7.6);

            MemorySegment coef = arena.allocate(JAVA_DOUBLE, 3), r2 = arena.allocate(JAVA_DOUBLE);
            int codigo = (int) ajuste.invokeExact(arena.allocateFrom(JAVA_DOUBLE, 0, 1, 2, 3, 4),
                    arena.allocateFrom(JAVA_DOUBLE, 1.1, 1.9, 5.2, 9.8, 17.1), 5, 2, coef, r2);
            revisar("parabola a2 (codigo " + codigo + ")", coef.getAtIndex(JAVA_DOUBLE, 2), 1.0214285714285714);
            revisar("parabola R2", r2.get(JAVA_DOUBLE, 0), 0.9994216975149423);

            revisar("binomial P(X=3|10,0.3)", (double) binomial.invokeExact(3, 10, 0.3), 0.266827932);
            revisar("Poisson P(X<=2|3)", (double) poisson.invokeExact(2, 3.0), 0.42319008112684353);
            revisar("C(52, 5)", (double) combinaciones.invokeExact(52, 5), 2598960);
            MemorySegment dados = arena.allocate(JAVA_DOUBLE, 13);
            int ok = (int) sumaDados.invokeExact(2, 6, dados);
            revisar("P(dos dados = 7)", ok == 0 ? dados.getAtIndex(JAVA_DOUBLE, 7) : -1, 1.0 / 6);
            revisar("determinante 3x3", (double) determinante.invokeExact(
                    arena.allocateFrom(JAVA_DOUBLE, 2, 1, 3, 0, -1, 4, 1, 2, 0), 3), -9);

            double malo = (double) binomial.invokeExact(1, 5, 1.5);
            MemorySegment msg = ((MemorySegment) mensaje.invokeExact()).reinterpret(200);
            System.out.printf("error controlado: NaN = %b, mensaje = \"%s\"%n", Double.isNaN(malo), msg.getString(0));
        }
        System.out.println(fallas == 0 ? "\nTodo correcto." : "\nHubo " + fallas + " fallas.");
        System.exit(fallas);
    }
}
