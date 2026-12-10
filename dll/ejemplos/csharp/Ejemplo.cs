// Ejemplo: usar la librería propia (estadistica.dll) desde C# con P/Invoke.
//
// Compilar con el compilador que trae Windows (.NET Framework 4):
//   C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /platform:x64 Ejemplo.cs
// o en un proyecto de .NET 6/7/8 (dotnet new console) copiando esta clase.
// estadistica.dll (de bin\win-x64) debe estar junto al .exe o en el PATH.
using System;
using System.Runtime.InteropServices;

static class Est
{
    const string DLL = "estadistica.dll";
    const CallingConvention CC = CallingConvention.Cdecl;

    [DllImport(DLL, CallingConvention = CC)] public static extern IntPtr est_version();
    [DllImport(DLL, CallingConvention = CC)] public static extern IntPtr est_mensaje_error();
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_media(double[] x, int n);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_mediana(double[] x, int n);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_moda(double[] x, int n, double[] modas, out int frecuencia);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_varianza(double[] x, int n, int muestral);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_desviacion_estandar(double[] x, int n, int muestral);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_correlacion(double[] x, double[] y, int n);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_cuartiles(double[] x, int n, double[] salida);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_caja_bigote(double[] x, int n, double[] salida, double[] atipicos);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_ajuste_polinomial(double[] x, double[] y, int n, int grado, double[] coef, out double r2);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_kmedias(double[] puntos, int n, int d, int k, uint semilla, int maxIter, int[] asig, double[] cent, out double inercia);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_binomial_pmf(int k, int n, double p);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_normal_fda(double x, double mu, double sigma);
    [DllImport(DLL, CallingConvention = CC)] public static extern double est_valor_esperado(double p, double pago);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_suma_dados(int n, int caras, double[] salida);
    [DllImport(DLL, CallingConvention = CC)] public static extern int est_matriz_inversa(double[] A, int n, double[] R);

    public static string Texto(IntPtr p) { return Marshal.PtrToStringAnsi(p); }
}

class Ejemplo
{
    static int fallas = 0;
    static void Revisar(string nombre, double real, double esperado)
    {
        bool ok = Math.Abs(real - esperado) < 1e-9;
        if (!ok) fallas++;
        Console.WriteLine("{0} {1,-28} {2}", ok ? "ok   " : "FALLA", nombre, real);
    }

    static void Main()
    {
        Console.WriteLine(Est.Texto(Est.est_version()) + " desde C#  (" + (IntPtr.Size * 8) + " bits)");
        double[] a = { 2, 4, 4, 4, 5, 5, 7, 9 };
        double[] x = { 1, 2, 3, 4, 5 }, y = { 2, 4, 5, 4, 5 };

        Revisar("media", Est.est_media(a, a.Length), 5);
        Revisar("mediana", Est.est_mediana(a, a.Length), 4.5);
        double[] modas = new double[a.Length]; int frec;
        Est.est_moda(a, a.Length, modas, out frec);
        Revisar("moda", modas[0], 4);
        Revisar("varianza poblacional", Est.est_varianza(a, a.Length, 0), 4);
        Revisar("desviacion estandar", Est.est_desviacion_estandar(a, a.Length, 0), 2);
        Revisar("correlacion", Est.est_correlacion(x, y, x.Length), 0.7745966692414834);
        double[] q = new double[3];
        Est.est_cuartiles(a, a.Length, q);
        Revisar("Q3", q[2], 5.5);
        double[] caja = new double[10], atip = new double[10];
        int nAtip = Est.est_caja_bigote(new double[] { 1, 2, 3, 4, 5, 6, 7, 8, 9, 30 }, 10, caja, atip);
        Revisar("atipico", nAtip == 1 ? atip[0] : -1, 30);
        double[] coef = new double[3]; double r2;
        Est.est_ajuste_polinomial(new double[] { 0, 1, 2, 3, 4 }, new double[] { 1.1, 1.9, 5.2, 9.8, 17.1 }, 5, 2, coef, out r2);
        Revisar("parabola R2", r2, 0.9994216975149423);
        double[] puntos = { 1, 1, 1.5, 2, 2, 1, 1, 1.8, 10, 10, 10.5, 11, 11, 10, 10, 10.7 };
        int[] asig = new int[8]; double[] cent = new double[4]; double inercia;
        Est.est_kmedias(puntos, 8, 2, 2, 7, 100, asig, cent, out inercia);
        Revisar("k-medias inercia", inercia, 2.9725);
        Revisar("binomial P(X=3|10,0.3)", Est.est_binomial_pmf(3, 10, 0.3), 0.266827932);
        Revisar("normal Phi(0)", Est.est_normal_fda(0, 0, 1), 0.5);
        Revisar("EV ruleta", Est.est_valor_esperado(1.0 / 37, 35), -1.0 / 37);
        double[] dados = new double[13];
        Est.est_suma_dados(2, 6, dados);
        Revisar("P(dos dados = 7)", dados[7], 1.0 / 6);
        double[] inv = new double[4];
        Est.est_matriz_inversa(new double[] { 4, 7, 2, 6 }, 2, inv);
        Revisar("inversa[0,1]", inv[1], -0.7);

        double malo = Est.est_binomial_pmf(1, 5, 1.5);
        Console.WriteLine("error controlado: NaN = {0}, mensaje = \"{1}\"", double.IsNaN(malo), Est.Texto(Est.est_mensaje_error()));
        Console.WriteLine(fallas == 0 ? "\nTodo correcto." : "\nHubo " + fallas + " fallas.");
        Environment.Exit(fallas);
    }
}
