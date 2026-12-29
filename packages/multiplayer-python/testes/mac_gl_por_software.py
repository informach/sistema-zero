"""Só para os runners macOS do GitHub (sem placa de vídeo): o OpenGL por software da Apple.

O GLFW do raylib pede o formato de pixel com `NSOpenGLPFAAccelerated`. Num Mac de verdade a
placa de vídeo atende; na máquina virtual do runner só existe o "Apple Software Renderer"
(OpenGL 4.1 de verdade, sem aceleração), e o pedido falha com "NSGL: Failed to find a suitable
pixel format". Este módulo troca, no próprio processo, o `-[NSOpenGLPixelFormat
initWithAttributes:]` por um que tira só esse atributo da lista e chama o original. A janela
(Cocoa), o contexto OpenGL, o raylib e o GLFW continuam os de verdade: é o papel do Mesa
llvmpipe ao lado do python.exe no Windows do CI.

Entra pelo `.pth` que o ensaio põe no ambiente do jogo, e só no macOS.
"""
import ctypes
import ctypes.util
import sys

# NSOpenGLPixelFormatAttribute (uint32): o que tiramos e os que levam um valor logo depois.
ACELERADO = 73
COM_VALOR = {7, 8, 11, 12, 13, 14, 55, 56, 70, 84, 99, 128}

_guardados = []


def _lista_sem_acelerado(atributos):
    saida = []
    i = 0
    while True:
        atributo = atributos[i]
        if atributo == 0:
            break
        if atributo in COM_VALOR:
            saida += [atributo, atributos[i + 1]]
            i += 2
            continue
        if atributo != ACELERADO:
            saida.append(atributo)
        i += 1
    saida.append(0)
    return saida


def instalar():
    if sys.platform != 'darwin' or _guardados:
        return False
    objc = ctypes.cdll.LoadLibrary(ctypes.util.find_library('objc'))
    ctypes.cdll.LoadLibrary('/System/Library/Frameworks/AppKit.framework/AppKit')
    objc.objc_getClass.restype = ctypes.c_void_p
    objc.objc_getClass.argtypes = [ctypes.c_char_p]
    objc.sel_registerName.restype = ctypes.c_void_p
    objc.sel_registerName.argtypes = [ctypes.c_char_p]
    objc.class_getInstanceMethod.restype = ctypes.c_void_p
    objc.class_getInstanceMethod.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
    objc.method_getImplementation.restype = ctypes.c_void_p
    objc.method_getImplementation.argtypes = [ctypes.c_void_p]
    objc.method_setImplementation.restype = ctypes.c_void_p
    objc.method_setImplementation.argtypes = [ctypes.c_void_p, ctypes.c_void_p]

    classe = objc.objc_getClass(b'NSOpenGLPixelFormat')
    metodo = objc.class_getInstanceMethod(classe, objc.sel_registerName(b'initWithAttributes:'))
    if not classe or not metodo:
        raise RuntimeError('NSOpenGLPixelFormat sem initWithAttributes:')
    Assinatura = ctypes.CFUNCTYPE(ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p,
                                  ctypes.POINTER(ctypes.c_uint32))
    original = Assinatura(objc.method_getImplementation(metodo))

    def sem_acelerado(eu, seletor, atributos):
        lista = _lista_sem_acelerado(atributos)
        vetor = (ctypes.c_uint32 * len(lista))(*lista)
        return original(eu, seletor, vetor)

    novo = Assinatura(sem_acelerado)
    _guardados.extend([original, novo])
    objc.method_setImplementation(metodo, ctypes.cast(novo, ctypes.c_void_p))
    return True


instalar()
