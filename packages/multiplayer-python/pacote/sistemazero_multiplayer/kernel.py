"""O kernel da partida: o MESMO arquivo .wasm que roda na plataforma.

Quem decide as regras e a física é o kernel, nunca este código Python. Aqui o kernel roda pelo
pacote wasmtime com três travas:
- o arquivo só é aceito se o SHA-256 dele for o que o Estúdio gravou na exportação;
- a memória fica presa no tamanho do contrato (o kernel não consegue crescer);
- cada passo tem um limite de "combustível" (fuel): um passo que demore demais para.
O kernel não recebe nenhuma capacidade do computador: nem arquivos, nem rede, nem relógio.
"""
import hashlib
import json

from . import contratos
from .limites import LIMITES

_ABI = contratos.ABI
_STATUS = {
    1: 'RULES_INVALID',
    2: 'RULES_BUDGET_EXCEEDED',
    3: 'RUNTIME_BUDGET_EXCEEDED',
    4: 'PROTOCOL_MISMATCH',
    5: 'STALE_GENERATION',
    6: 'ADMISSION_PENDING',
}


class ErroDoKernel(Exception):
    """O kernel recusou o pedido ou parou. `codigo` é o código do contrato da partida."""

    def __init__(self, codigo, mensagem=None):
        super().__init__(mensagem or codigo)
        self.codigo = codigo


def sha256(dados):
    return hashlib.sha256(dados).hexdigest()


FRASE_KERNEL_ALTERADO = ('O arquivo do kernel (o motor da partida) foi alterado: ele não é o que '
                         'veio com este jogo. Baixe o projeto de novo pelo Estúdio.')


def conferir_kernel(dados, hash_esperado):
    """Recusa qualquer arquivo diferente do kernel que o Estúdio exportou."""
    if type(dados) is not bytes or sha256(dados) != hash_esperado:
        raise ErroDoKernel('PROTOCOL_MISMATCH', FRASE_KERNEL_ALTERADO)


def _codificar(valor):
    return json.dumps(valor, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode('utf-8')


class Kernel:
    """Uma instância do kernel para UMA rodada. Depois de uma parada (trap), não é reaproveitada."""

    def __init__(self, dados, kernel_hash, inicio):
        conferir_kernel(dados, kernel_hash)
        try:
            import wasmtime
        except ImportError:
            raise ErroDoKernel(
                'SERVICE_UNAVAILABLE',
                'Falta o pacote wasmtime. Instale com: python -m pip install -r requisitos-multiplayer.txt',
            ) from None
        self._wasmtime = wasmtime
        config = wasmtime.Config()
        config.consume_fuel = True
        # As mesmas opções da qualificação de paridade (packages/multiplayer-sim/scripts/replay.py).
        config.wasm_simd = False
        config.wasm_relaxed_simd = False
        engine = wasmtime.Engine(config)
        modulo = wasmtime.Module(engine, dados)
        if modulo.imports:
            raise ErroDoKernel('PROTOCOL_MISMATCH', 'O kernel não pode pedir nada ao computador.')
        self._store = wasmtime.Store(engine)
        self._store.set_limits(memory_size=_ABI['memoryBytes'], instances=1, memories=1)
        self._store.set_fuel(LIMITES['kernelSetupFuel'])
        instancia = wasmtime.Instance(self._store, modulo, [])
        self._exports = instancia.exports(self._store)
        self._parado = False
        for nome, parametros, _ in _ABI['exports']:
            try:
                funcao = self._exports[nome]
            except KeyError:
                funcao = None
            if (not isinstance(funcao, wasmtime.Func) or
                    len(funcao.type(self._store).params) != len(parametros)):
                raise ErroDoKernel('PROTOCOL_MISMATCH', 'O kernel não tem as funções do contrato.')
        self._memoria = self._exports['memory']
        if (self._numero('sz_abi_version') != _ABI['version'] or
                self._numero('sz_dimension_mask') != 12 or
                self._memoria.data_len(self._store) != _ABI['memoryBytes']):
            raise ErroDoKernel('PROTOCOL_MISMATCH', 'O kernel não é desta versão do contrato.')
        try:
            self._memoria.grow(self._store, 1)
        except wasmtime.WasmtimeError:
            pass
        else:
            raise ErroDoKernel('PROTOCOL_MISMATCH', 'A memória do kernel precisa ficar presa.')
        contratos.parse_kernel_init(inicio)
        estado = self._chamar('sz_init', _codificar(inicio), LIMITES['kernelSetupFuel'])
        self.estado = contratos.parse_public_state(json.loads(estado))

    def _numero(self, nome, *argumentos):
        valor = self._exports[nome](self._store, *argumentos)
        if type(valor) is not int or not 0 <= valor <= LIMITES['maxUint32']:
            raise ErroDoKernel('PROTOCOL_MISMATCH')
        return valor

    def _chamar(self, nome, entrada, combustivel):
        if self._parado:
            raise ErroDoKernel('RUNTIME_BUDGET_EXCEEDED', 'O kernel desta rodada já parou.')
        self._store.set_fuel(combustivel)
        argumentos = []
        if entrada is not None:
            capacidade = self._numero('sz_buffer_capacity')
            if capacidade != _ABI['bufferBytes'] or len(entrada) > capacidade:
                raise ErroDoKernel('RULES_BUDGET_EXCEEDED')
            ponteiro = self._numero('sz_buffer_ptr')
            if ponteiro + len(entrada) > self._memoria.data_len(self._store):
                raise ErroDoKernel('PROTOCOL_MISMATCH')
            self._memoria.write(self._store, entrada, ponteiro)
            argumentos.append(len(entrada))
        try:
            status = self._exports[nome](self._store, *argumentos)
        except self._wasmtime.Trap:
            # Uma instância que parou no meio nunca é chamada de novo (nem para descartar).
            self._parado = True
            raise ErroDoKernel('RUNTIME_BUDGET_EXCEEDED', 'O kernel passou do limite deste passo.') from None
        if status != 0:
            codigo = _STATUS.get(status)
            if codigo is None or codigo in ('RUNTIME_BUDGET_EXCEEDED', 'PROTOCOL_MISMATCH'):
                self._parado = True
            raise ErroDoKernel(codigo or 'PROTOCOL_MISMATCH')
        ponteiro = self._numero('sz_output_ptr')
        tamanho = self._numero('sz_output_len')
        if tamanho > _ABI['bufferBytes'] or ponteiro + tamanho > self._memoria.data_len(self._store):
            self._parado = True
            raise ErroDoKernel('PROTOCOL_MISMATCH')
        return bytes(self._memoria.read(self._store, ponteiro, ponteiro + tamanho))

    def passo(self, quadro):
        """Roda um tick com o quadro canônico da sala e devolve o resultado conferido."""
        quadro = contratos.parse_kernel_frame(quadro)
        entrada = _codificar(quadro)
        if len(entrada) > LIMITES['maxKernelStepBytes']:
            raise ErroDoKernel('RULES_BUDGET_EXCEEDED')
        bruto = self._chamar('sz_step', entrada, LIMITES['kernelTickFuel'])
        try:
            resultado = contratos.parse_kernel_step_result(json.loads(bruto))
        except (ValueError, contratos.ShapeError):
            self._parado = True
            raise ErroDoKernel('PROTOCOL_MISMATCH') from None
        self.estado = resultado['publicState']
        return resultado

    def fechar(self):
        if self._store is None:
            return
        try:
            if not self._parado:
                self._chamar('sz_dispose', None, LIMITES['kernelSetupFuel'])
        except ErroDoKernel:
            pass
        finally:
            self._store.close()
            self._store = None
