Attribute VB_Name = "Modulo_Estadistica"
' Ejemplo: usar la librería propia (estadistica.dll) desde Excel con VBA.
'
' Cómo usarlo:
'   1. Copia bin\win-x64\estadistica.dll (Office de 64 bits) a una carpeta, por ejemplo C:\estadistica\
'      (Office de 32 bits no sirve con esta DLL: VBA de 32 bits solo llama funciones stdcall).
'   2. En Excel: Alt+F11 → Archivo → Importar archivo… → este .bas
'   3. Cambia la ruta de RUTA_DLL si la pusiste en otro lugar.
'   4. En una celda escribe, por ejemplo:  =EST_MEDIA(A1:A10)   o   =EST_BINOMIAL(3; 10; 0,3)
Option Explicit

Private Const RUTA_DLL As String = "C:\estadistica\estadistica.dll"

Private Declare PtrSafe Function LoadLibraryW Lib "kernel32" (ByVal ruta As LongPtr) As LongPtr
Private Declare PtrSafe Function est_media Lib "estadistica.dll" (ByRef x As Double, ByVal n As Long) As Double
Private Declare PtrSafe Function est_desviacion_estandar Lib "estadistica.dll" (ByRef x As Double, ByVal n As Long, ByVal muestral As Long) As Double
Private Declare PtrSafe Function est_percentil Lib "estadistica.dll" (ByRef x As Double, ByVal n As Long, ByVal p As Double) As Double
Private Declare PtrSafe Function est_binomial_pmf Lib "estadistica.dll" (ByVal k As Long, ByVal n As Long, ByVal p As Double) As Double
Private Declare PtrSafe Function est_normal_fda Lib "estadistica.dll" (ByVal x As Double, ByVal mu As Double, ByVal sigma As Double) As Double

Private cargada As Boolean

' Carga la DLL desde RUTA_DLL una sola vez (así Declare la encuentra por nombre).
Private Sub Cargar()
    If Not cargada Then
        LoadLibraryW StrPtr(RUTA_DLL)
        cargada = True
    End If
End Sub

' Convierte un rango de Excel en un arreglo de Double (ignora celdas vacías o con texto).
Private Function ADouble(rango As Range, ByRef n As Long) As Double()
    Dim v() As Double, celda As Range
    ReDim v(0 To rango.Count - 1)
    n = 0
    For Each celda In rango.Cells
        If Not IsEmpty(celda.Value) And IsNumeric(celda.Value) Then
            v(n) = CDbl(celda.Value)
            n = n + 1
        End If
    Next
    ADouble = v
End Function

Public Function EST_MEDIA(rango As Range) As Variant
    Dim n As Long, v() As Double
    Cargar
    v = ADouble(rango, n)
    If n = 0 Then EST_MEDIA = CVErr(xlErrNA): Exit Function
    EST_MEDIA = est_media(v(0), n)
End Function

Public Function EST_DESVIACION(rango As Range, Optional muestral As Boolean = False) As Variant
    Dim n As Long, v() As Double
    Cargar
    v = ADouble(rango, n)
    If n = 0 Then EST_DESVIACION = CVErr(xlErrNA): Exit Function
    EST_DESVIACION = est_desviacion_estandar(v(0), n, IIf(muestral, 1, 0))
End Function

Public Function EST_PERCENTIL(rango As Range, p As Double) As Variant
    Dim n As Long, v() As Double
    Cargar
    v = ADouble(rango, n)
    If n = 0 Then EST_PERCENTIL = CVErr(xlErrNA): Exit Function
    EST_PERCENTIL = est_percentil(v(0), n, p)
End Function

Public Function EST_BINOMIAL(k As Long, n As Long, p As Double) As Double
    Cargar
    EST_BINOMIAL = est_binomial_pmf(k, n, p)
End Function

Public Function EST_NORMAL_FDA(x As Double, Optional mu As Double = 0, Optional sigma As Double = 1) As Double
    Cargar
    EST_NORMAL_FDA = est_normal_fda(x, mu, sigma)
End Function
