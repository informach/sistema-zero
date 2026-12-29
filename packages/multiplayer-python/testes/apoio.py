"""Apoio dos testes do pacote local: a exportação REAL montada pelo `scripts/testar-nativo.ts`.

`SZ_MP_ENSAIO` aponta para a pasta de uma exportação ("Baixar fonte") de um projeto com
Multiplayer. Os testes rodam o servidor de verdade (asyncio, kernel pelo wasmtime) numa thread e
conectam clientes de verdade (sockets) pelo 127.0.0.1. Nada aqui substitui o kernel ou a sala.
"""
import asyncio
import importlib.util
import os
import sys
import threading
import time
from pathlib import Path

PASTA = Path(os.environ.get('SZ_MP_ENSAIO', ''))
if not (PASTA / 'sistemazero_multiplayer' / 'partida.json').is_file():
    raise SystemExit('Rode pelo packages/multiplayer-python/scripts/testar-nativo.ts (SZ_MP_ENSAIO).')
sys.path.insert(0, str(PASTA))

_spec = importlib.util.spec_from_file_location('servidor_da_sala', PASTA / 'servidor_da_sala.py')
servidor_da_sala = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(servidor_da_sala)

from sistemazero_multiplayer.cliente import Conexao  # noqa: E402
from sistemazero_multiplayer.jogo import carregar_jogo  # noqa: E402


def esperar(condicao, tempo=20, passo=0.02, mensagem='a condição não aconteceu'):
    limite = time.monotonic() + tempo
    while time.monotonic() < limite:
        valor = condicao()
        if valor:
            return valor
        time.sleep(passo)
    raise AssertionError(f'{mensagem} em {tempo} s')


class SalaDeEnsaio:
    """O servidor de verdade numa thread com o próprio laço asyncio."""

    def __init__(self, comecar_com=None, jogo=None, registro=None):
        self.jogo = jogo or carregar_jogo(PASTA, conferir_fontes=False)
        self.laco = asyncio.new_event_loop()
        self.mensagens = []
        self.servidor = servidor_da_sala.Servidor(self.jogo, endereco='127.0.0.1', porta=0,
                                                  comecar_com=comecar_com,
                                                  mostrar=self.mensagens.append,
                                                  registro=registro)
        self._thread = threading.Thread(target=self.laco.run_forever, daemon=True)
        self._thread.start()
        asyncio.run_coroutine_threadsafe(self.servidor.abrir(), self.laco).result(20)
        self._tarefa = asyncio.run_coroutine_threadsafe(self.servidor.laco(), self.laco)
        self.endereco = ('127.0.0.1', self.servidor.porta)

    def comando(self, linha):
        resultado = asyncio.run_coroutine_threadsafe(self._comando(linha), self.laco)
        return resultado.result(10)

    async def _comando(self, linha):
        return self.servidor.comando(linha)

    def ler(self, funcao):
        """Lê o estado do servidor dentro do laço dele (sem corrida com o tick)."""
        async def ler():
            return funcao(self.servidor)
        return asyncio.run_coroutine_threadsafe(ler(), self.laco).result(10)

    def fechar(self):
        asyncio.run_coroutine_threadsafe(self.servidor.fechar(), self.laco).result(10)
        self._tarefa.result(10)
        self.laco.call_soon_threadsafe(self.laco.stop)
        self._thread.join(10)
        self.laco.close()


def conectar(sala, chave):
    conexao = Conexao(sala.endereco, jogo=sala.jogo.regras_hash, kernel=sala.jogo.kernel_hash,
                      chave=chave)
    conexao.entrar()
    return conexao


def chave(numero):
    return f'chave-de-ensaio-{numero:02d}-' + 'x' * 16
