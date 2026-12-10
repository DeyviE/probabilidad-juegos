"""
Compila la librería propia (estadistica.c) como DLL / biblioteca compartida.

    python compilar.py            → todas las plataformas
    python compilar.py win-x64    → solo una
    python compilar.py pruebas    → compila y ejecuta pruebas.c (Windows 64 y 32 bits)

Usa el compilador de C de Zig (https://ziglang.org), que se instala con:
    pip install ziglang
Zig puede generar la DLL de Windows de 64 y 32 bits, y también versiones para Linux y macOS,
desde la misma computadora.
"""
import os
import shutil
import subprocess
import sys
import sysconfig

AQUI = os.path.dirname(os.path.abspath(__file__))

#  carpeta de salida      objetivo de zig            archivo
OBJETIVOS = {
    'win-x64':     ('x86_64-windows-gnu',  'estadistica.dll'),
    'win-x86':     ('x86-windows-gnu',     'estadistica.dll'),
    'linux-x64':   ('x86_64-linux-gnu',    'libestadistica.so'),
    'linux-arm64': ('aarch64-linux-gnu',   'libestadistica.so'),
    'macos-x64':   ('x86_64-macos',        'libestadistica.dylib'),
    'macos-arm64': ('aarch64-macos',       'libestadistica.dylib'),
}


def buscar_zig():
    """Busca zig en el PATH o dentro del paquete de pip `ziglang`."""
    en_path = shutil.which('zig')
    if en_path:
        return [en_path]
    for clave in ('purelib', 'platlib'):
        candidato = os.path.join(sysconfig.get_paths()[clave], 'ziglang', 'zig.exe' if os.name == 'nt' else 'zig')
        if os.path.isfile(candidato):
            return [candidato]
    sys.exit('No se encontró zig. Instálalo con:  pip install ziglang')


def compilar(zig, nombre):
    objetivo, archivo = OBJETIVOS[nombre]
    salida = os.path.join(AQUI, 'bin', nombre)
    os.makedirs(salida, exist_ok=True)
    destino = os.path.join(salida, archivo)
    comando = zig + ['cc', '-target', objetivo, '-shared', '-O2', '-std=c11', '-Wall', '-Wextra', '-s',
                     os.path.join(AQUI, 'estadistica.c'), '-o', destino]
    if 'linux' in objetivo:
        comando.append('-lm')
    print(f'-> {nombre:12s} {os.path.relpath(destino, AQUI)}')
    r = subprocess.run(comando, cwd=salida, capture_output=True, text=True)
    if r.returncode:
        print(r.stderr)
        return False
    # Zig deja archivos de depuración (.pdb) y la biblioteca de importación (.lib), que sirve
    # para enlazar desde C/C++ con MSVC; se conserva la .lib y se borra lo demás.
    for extra in os.listdir(salida):
        if extra.endswith(('.pdb', '.o', '.obj')):
            os.remove(os.path.join(salida, extra))
    return True


def pruebas(zig):
    """Compila pruebas.c contra la DLL de Windows (64 y 32 bits) y las ejecuta."""
    import tempfile
    ok = True
    for nombre, objetivo in (('win-x64', 'x86_64-windows-gnu'), ('win-x86', 'x86-windows-gnu')):
        carpeta = os.path.join(AQUI, 'bin', nombre)
        with tempfile.TemporaryDirectory() as tmp:
            exe = os.path.join(tmp, 'pruebas.exe')
            subprocess.run(zig + ['cc', '-target', objetivo, '-O2', os.path.join(AQUI, 'pruebas.c'),
                                  os.path.join(carpeta, 'estadistica.lib'), '-o', exe], check=True, cwd=tmp)
            shutil.copy(os.path.join(carpeta, 'estadistica.dll'), tmp)
            r = subprocess.run([exe], cwd=tmp, capture_output=True, text=True)
            print(f'{nombre}: {r.stdout.strip().splitlines()[-1]}')
            ok &= r.returncode == 0
    return ok


if __name__ == '__main__':
    zig = buscar_zig()
    if sys.argv[1:] == ['pruebas']:
        sys.exit(0 if pruebas(zig) else 1)
    nombres = sys.argv[1:] or list(OBJETIVOS)
    malos = [n for n in nombres if n not in OBJETIVOS]
    if malos:
        sys.exit(f'Objetivo desconocido: {malos}. Opciones: {list(OBJETIVOS)}')
    ok = all([compilar(zig, n) for n in nombres])
    sys.exit(0 if ok else 1)
