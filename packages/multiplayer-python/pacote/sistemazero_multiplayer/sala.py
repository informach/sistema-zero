"""A autoridade de UMA sala: monta o quadro de cada tick, roda o kernel e separa o que cada um vê.

É a mesma montagem da sala online da plataforma (`packages/multiplayer/src/application/rooms/
room-authority.ts`) e da sala local do Estúdio, sem banco, diário ou retomada (a partida fica só
neste computador). O teste de paridade (`scripts/paridade-da-sala.ts`) roda as duas com os mesmos
pedidos e confere que o kernel recebe os mesmos quadros e devolve os mesmos estados.

- no máximo um controle por vaga em cada tick, o de maior `seq`, dentro da janela de 60 ticks;
- ações com cursor global e sequencial, na ordem de chegada, no máximo 32 por quadro;
- saídas, entradas e fim de vez como eventos, na ordem em que a sala decide, com a época certa.

As regras e a física não moram aqui: quem aceita ou recusa cada ação é o kernel.
"""
import copy

from .kernel import ErroDoKernel, Kernel
from .limites import LIMITES

VAGAS = (1, 2, 3, 4)
JANELA_DE_REBOBINAR = (LIMITES['competitiveRewindMs'] * LIMITES['authoritativeHz']) // 1000
JANELA_DE_CONTROLE = LIMITES['authoritativeHz'] * 2
LIMITE_DE_ACOES_POR_QUADRO = 32
_BASE = 2 ** LIMITES['actionReferenceWordBits']


class RecusaDaSala(Exception):
    """A sala não aceitou o pedido. `codigo` é o código do contrato (como na plataforma)."""

    def __init__(self, codigo):
        super().__init__(codigo)
        self.codigo = codigo


def _largura(argumentos):
    return sum(LIMITES['actionEntityReferenceWords'] if a['valueType']['kind'] == 'entity-ref' else 1
               for a in argumentos)


def valores_validos(argumentos, valores):
    """`decodeActionValues` do Core: os números da ação no formato dos argumentos dela."""
    if len(valores) > LIMITES['maxActionValues'] or len(valores) != _largura(argumentos):
        return False
    posicao = 0
    for argumento in argumentos:
        tipo = argumento['valueType']
        valor = valores[posicao]
        posicao += 1
        tipo_do_valor = tipo['kind']
        if tipo_do_valor == 'number':
            if not tipo['minimum'] <= valor <= tipo['maximum']:
                return False
        elif tipo_do_valor == 'boolean':
            if valor not in (0, 1):
                return False
        elif tipo_do_valor == 'choice':
            if not any(opcao['id'] == valor for opcao in tipo['options']):
                return False
        elif tipo_do_valor == 'player-ref':
            if valor != int(valor) or not 1 <= valor <= LIMITES['playersPerRoom']:
                return False
        elif tipo_do_valor == 'entity-ref':
            palavras = [valor, *valores[posicao:posicao + 3]]
            posicao += 3
            if any(p != int(p) or not 0 <= p < _BASE for p in palavras):
                return False
            if palavras[0] + palavras[1] * _BASE < 1 or palavras[2] + palavras[3] * _BASE < 1:
                return False
        else:
            return False
    return True


def projecao(resultado, vaga, epoca, contexto):
    """O que UMA vaga recebe do tick: estado público, o privado dela, efeitos e resultados dela.

    É o `createRecipientSnapshot` da plataforma. O resultado bruto do kernel (com o estado
    privado de todo mundo) nunca sai da sala.
    """
    proprio = next((p for p in resultado['privateStates'] if p['playerSlot'] == vaga), None)
    publico = resultado['publicState']
    if (proprio is None or proprio['seatEpoch'] != epoca or proprio['tick'] != publico['tick'] or
            proprio['revision'] != publico['revision']):
        raise RecusaDaSala('STALE_GENERATION')
    return {
        'version': 1,
        'simulationId': contexto['simulationId'],
        'processGeneration': contexto['processGeneration'],
        'kernelHash': contexto['kernelHash'],
        'rulesHash': contexto['rulesHash'],
        'publicState': publico,
        'privateState': proprio,
        'effects': [e for e in resultado['effects']
                    if e['recipient'] is None or (e['recipient'] == vaga and e['seatEpoch'] == epoca)],
        'outcomes': [o for o in resultado['outcomes']
                     if o['playerSlot'] == vaga and o['seatEpoch'] == epoca],
    }


def _perfil(ocupante):
    return ocupante.split(':')[0]


def _chave_da_operacao(ocupante, operacao):
    return f'{_perfil(ocupante)}|{operacao.lower()}'


class Sala:
    """A sala da partida. Tudo acontece numa thread só (a do servidor)."""

    def __init__(self, *, regras, regras_texto, regras_hash, kernel_bytes, kernel_hash, simulacao,
                 minimo_de_jogadores, semente, canais, abrir_kernel=Kernel):
        if minimo_de_jogadores not in (2, 3, 4):
            raise RecusaDaSala('RULES_INVALID')
        self._regras = regras
        self._acoes = {a['id']: a for a in regras['actions'] if a['trigger'] == 'input'}
        # Por onde cada ação de entrada vai, como a plataforma classificou na exportação
        # (`multiplayerActionChannel` do Core): a sala não reclassifica regra nenhuma.
        self._canais = dict(canais)
        self._regras_texto = regras_texto
        self._regras_hash = regras_hash
        self._kernel_bytes = kernel_bytes
        self._kernel_hash = kernel_hash
        self._simulacao = simulacao
        self.minimo_de_jogadores = minimo_de_jogadores
        self._semente = semente
        self._abrir_kernel = abrir_kernel
        self.status = 'lobby'
        self.falha = None
        self.rodada = 0
        self._lista = set()
        self._entrando = set()
        self._saindo = set()
        self._vagas = {}
        self._kernel = None
        self._estado = None
        self._cursor = 0
        self._ultimo_seq = {}
        self._ultimo_movimento = {}
        self._fila = []
        self._atrasadas = []
        self._ultimo_fim_de_vez = None
        self._epocas = {vaga: 1 for vaga in VAGAS}
        self.controles_velhos = 0
        self._ocupantes = {}
        self._troca = set()
        self._dono = {}
        self._enquadradas = {}

    # ---------------------------------------------------------------- consultas
    @property
    def estado(self):
        return copy.deepcopy(self._estado)

    @property
    def tick(self):
        return self._estado['tick'] if self._estado else 0

    @property
    def jogadores(self):
        return list(self._estado['players']) if self._estado else sorted(self._lista)

    def epoca_da_vaga(self, vaga):
        return self._vagas.get(vaga)

    def ocupante(self, vaga):
        return self._ocupantes.get(vaga)

    def na_lista(self, vaga):
        return vaga in self._lista or vaga in self._entrando

    @property
    def acoes_na_fila(self):
        return len(self._atrasadas) + sum(1 for item in self._fila if item[0] == 'acao')

    def controles_na_fila(self, vaga):
        return sum(1 for item in self._fila if item[0] == 'controle' and item[1]['playerSlot'] == vaga)

    def _viva(self):
        if self.status in ('disposed', 'failed'):
            raise RecusaDaSala('WRONG_STATUS')

    def _epoca(self, vaga):
        if self._estado:
            for item in self._estado['seatEpochs']:
                if item['playerSlot'] == vaga:
                    return item['epoch']
        return self._epocas.get(vaga, 1)

    def _acao_valida(self, acao, valores):
        definicao = self._acoes.get(acao)
        return definicao is not None and valores_validos(definicao['arguments'], valores)

    # ------------------------------------------------------------ quem ocupa
    def ocupar(self, vaga, ocupante):
        """A vaga passa a ser deste ocupante. O mesmo ocupante (reconexão) não muda nada."""
        self._viva()
        if vaga not in VAGAS:
            raise RecusaDaSala('RULES_INVALID')
        atual = self._ocupantes.get(vaga)
        presa = vaga in self._lista or vaga in self._entrando
        if atual == ocupante and presa:
            return
        if not presa and len(self._lista) + len(self._entrando) >= LIMITES['playersPerRoom']:
            raise RecusaDaSala('PLAYER_LIMIT')
        self._ocupantes[vaga] = ocupante
        if self.status == 'lobby':
            self._lista.add(vaga)
            return
        if vaga in self._lista or vaga in self._vagas:
            self._saindo.add(vaga)
            self._troca.add(vaga)
            return
        self._entrando.add(vaga)

    def sair(self, vaga):
        if self.status == 'disposed':
            return
        self._ocupantes.pop(vaga, None)
        self._troca.discard(vaga)
        if vaga in self._entrando:
            self._entrando.discard(vaga)
            return
        if vaga not in self._lista:
            return
        if self.status in ('lobby', 'failed'):
            self._lista.discard(vaga)
        else:
            self._saindo.add(vaga)

    def _exigir_vaga(self, vaga, epoca):
        if self.status not in ('running', 'paused'):
            raise RecusaDaSala('WRONG_STATUS')
        if self._vagas.get(vaga) != epoca:
            raise RecusaDaSala('STALE_GENERATION')

    # --------------------------------------------------------- o que chega
    def receber_controle(self, vaga, epoca, mensagem):
        self._exigir_vaga(vaga, epoca)
        if not self._acao_valida(mensagem['action'], mensagem['values']):
            raise RecusaDaSala('RULES_INVALID')
        controle = {
            'playerSlot': vaga,
            'seatEpoch': epoca,
            'seq': mensagem['seq'],
            'tick': mensagem['tick'],
            'action': mensagem['action'],
            'values': list(mensagem['values']),
        }
        if self.status == 'paused':
            self._fila = [item for item in self._fila
                          if item[0] != 'controle' or item[1]['playerSlot'] != vaga]
            self._fila.append(('controle', controle))
            return
        if self.controles_na_fila(vaga) >= LIMITES['maxQueuedInputsPerPlayer']:
            raise RecusaDaSala('RATE_LIMITED')
        self._fila.append(('controle', controle))

    def _movimento(self, acao):
        """A definição da ação de entrada, se ela vai pelo canal de movimento (só efeitos `control`)."""
        definicao = self._acoes.get(acao)
        return definicao if definicao is not None and self._canais.get(acao) == 'movement' else None

    def soltar_movimento(self, vaga):
        """`releaseMovement` da sala online: a conexão da vaga caiu e o lugar espera a volta.

        O controle grava a velocidade e a física a conserva até o próximo controle; a soltura da seta
        que a pessoa mandou logo antes de cair pode ter ido junto com a conexão morta, e o personagem
        correria sozinho a queda inteira. A sala solta por ela o movimento que a vaga usou por último
        (todos os valores zero: a mesma soltura que a tela manda ao soltar as teclas), com a sequência
        acima de tudo o que a vaga já mandou. Na volta, o jogo manda de novo a intenção que vale.
        """
        if self.status not in ('running', 'paused'):
            return
        epoca = self._vagas.get(vaga)
        if epoca is None or not self._estado:
            return
        na_fila = [item[1] for item in self._fila
                   if item[0] == 'controle' and item[1]['playerSlot'] == vaga]
        # Sem movimento conhecido da vaga, o único movimento das regras é o que ela pode segurar.
        movimentos = [acao for acao in self._acoes if self._movimento(acao)]
        acao = next((c['action'] for c in reversed(na_fila) if self._movimento(c['action'])), None)
        if acao is None:
            acao = self._ultimo_movimento.get(vaga)
        if acao is None and len(movimentos) == 1:
            acao = movimentos[0]
        definicao = self._movimento(acao) if acao is not None else None
        if definicao is None:
            return
        valores = [0] * len(definicao['arguments'])
        if not valores_validos(definicao['arguments'], valores):
            return
        seq = max([self._ultimo_seq.get(vaga, 0), *(c['seq'] for c in na_fila)]) + 1
        # A soltura vale sobre o que a vaga ainda tinha na fila (no quadro, a maior sequência vence).
        self._fila = [item for item in self._fila
                      if item[0] != 'controle' or item[1]['playerSlot'] != vaga]
        self._fila.append(('controle', {
            'playerSlot': vaga,
            'seatEpoch': epoca,
            'seq': seq,
            'tick': self._estado['tick'],
            'action': definicao['id'],
            'values': valores,
        }))

    def receber_acao(self, vaga, epoca, mensagem):
        """`queued` (entrou na fila), `waiting` (reenvio que ainda espera) ou `confirmed`."""
        self._exigir_vaga(vaga, epoca)
        if not self._acao_valida(mensagem['action'], mensagem['values']):
            raise RecusaDaSala('RULES_INVALID')
        dono = self._dono.get(vaga)
        if dono is not None and _chave_da_operacao(dono, mensagem['operationId']) in self._enquadradas:
            # Aqui não há diário: o que entrou num quadro já está confirmado.
            return 'confirmed'

        def mesma(item):
            return (item[0] == 'acao' and item[1] == vaga and item[2] == epoca and
                    item[3]['operationId'] == mensagem['operationId'])

        if any(mesma(item) for item in self._fila) or any(mesma(item) for item in self._atrasadas):
            return 'waiting'
        if self.acoes_na_fila >= LIMITES['maxPendingCommandsPerRoom']:
            raise RecusaDaSala('RATE_LIMITED')
        comando = {chave: valor for chave, valor in mensagem.items() if chave != 'viewTick'}
        comando['values'] = list(comando['values'])
        self._fila.append(('acao', vaga, epoca, comando, mensagem['viewTick']))
        return 'queued'

    def pausar(self):
        if self.status != 'running':
            raise RecusaDaSala('WRONG_STATUS')
        self.status = 'paused'
        ultimo = {}
        for indice, item in enumerate(self._fila):
            if item[0] == 'controle':
                ultimo[item[1]['playerSlot']] = indice
        self._fila = [item for indice, item in enumerate(self._fila)
                      if item[0] != 'controle' or ultimo.get(item[1]['playerSlot']) == indice]

    def continuar(self):
        if self.status != 'paused':
            raise RecusaDaSala('WRONG_STATUS')
        self.status = 'running'

    def _falhar(self, erro):
        self.falha = erro.codigo if isinstance(erro, ErroDoKernel) else 'SERVICE_UNAVAILABLE'
        self.status = 'failed'
        kernel, self._kernel = self._kernel, None
        if kernel is not None:
            kernel.fechar()
        raise erro if isinstance(erro, ErroDoKernel) else ErroDoKernel('SERVICE_UNAVAILABLE')

    def _contexto(self):
        return {'simulationId': self._simulacao, 'processGeneration': 1,
                'kernelHash': self._kernel_hash, 'rulesHash': self._regras_hash}

    # ---------------------------------------------------------------- rodada
    def comecar(self):
        """Abre a rodada com quem está na sala e devolve o primeiro estado de cada um."""
        self._viva()
        if self.status != 'lobby':
            raise RecusaDaSala('WRONG_STATUS')
        if len(self._lista) < self.minimo_de_jogadores:
            raise RecusaDaSala('NOT_ENOUGH_PLAYERS')
        jogadores = sorted(self._lista)
        semente = self._semente()
        kernel = self._abrir_kernel(self._kernel_bytes, self._kernel_hash, {
            'version': 1,
            'kernelHash': self._kernel_hash,
            'rulesHash': self._regras_hash,
            'rules': self._regras_texto,
            'seed': semente,
            'players': jogadores,
            'hostSlot': jogadores[0],
            'simulationId': self._simulacao,
        })
        try:
            self._kernel = kernel
            self._estado = kernel.estado
            self.rodada += 1
            quadro = {'version': 1, 'tick': self._estado['tick'] + 1, 'hostSlot': jogadores[0],
                      'inputs': [], 'commands': [], 'events': []}
            resultado = kernel.passo(quadro)
            self._estado = resultado['publicState']
            entregas = []
            for vaga in jogadores:
                epoca = self._epoca(vaga)
                ocupante = self._ocupantes.get(vaga, f'slot:{vaga}')
                self._vagas[vaga] = epoca
                self._dono[vaga] = ocupante
                entregas.append((vaga, epoca, projecao(resultado, vaga, epoca, self._contexto()), True))
            for vaga in self._entrando:
                self._lista.discard(vaga)
            self.status = 'running'
            return {'quadro': quadro, 'resultado': resultado, 'entregas': entregas,
                    'entraram': [], 'sairam': [], 'recusados': []}
        except Exception as erro:  # noqa: BLE001 - a sala inteira falha fechada
            self._falhar(erro)

    def _montar_quadro(self, tick):
        atual = self._estado
        jogadores = set(atual['players'])
        controles = {}
        chegou, self._fila = self._fila, []
        for item in chegou:
            if item[0] == 'controle':
                controle = item[1]
                vaga = controle['playerSlot']
                valido = (vaga in jogadores and controle['seatEpoch'] == self._epoca(vaga) and
                          controle['tick'] <= tick and tick - controle['tick'] <= JANELA_DE_CONTROLE and
                          controle['seq'] > self._ultimo_seq.get(vaga, -1))
                escolhido = controles.get(vaga)
                if not valido or (escolhido is not None and escolhido['seq'] >= controle['seq']):
                    self.controles_velhos += 1
                    continue
                if escolhido is not None:
                    self.controles_velhos += 1
                controles[vaga] = controle
                continue
            self._atrasadas.append(item)
        comandos = []
        agora, self._atrasadas = (self._atrasadas[:LIMITE_DE_ACOES_POR_QUADRO],
                                  self._atrasadas[LIMITE_DE_ACOES_POR_QUADRO:])
        for _, vaga, epoca, comando, visto in agora:
            if vaga not in jogadores or epoca != self._epoca(vaga):
                continue
            dono = self._dono.get(vaga, f'slot:{vaga}')
            chave = _chave_da_operacao(dono, comando['operationId'])
            if chave in self._enquadradas:
                continue
            self._enquadradas[chave] = True
            self._cursor += 1
            rebobinar = None
            if atual['mode'] == 'competitive-action':
                rebobinar = max(atual['phaseStartedTick'], tick - JANELA_DE_REBOBINAR, min(visto, tick))
            comandos.append({
                'playerSlot': vaga,
                'seatEpoch': epoca,
                'cursor': self._cursor,
                'operationId': comando['operationId'],
                'expectedRevision': comando['expectedRevision'],
                'action': comando['action'],
                'entityId': comando['entityId'],
                'values': list(comando['values']),
                'authorizedRewindTick': rebobinar,
            })
        for controle in controles.values():
            self._ultimo_seq[controle['playerSlot']] = controle['seq']
            if self._movimento(controle['action']):
                self._ultimo_movimento[controle['playerSlot']] = controle['action']
        eventos = []
        depois = set(jogadores)
        for vaga in sorted(self._saindo):
            if vaga not in depois:
                continue
            eventos.append({'kind': 'player-left', 'playerSlot': vaga, 'seatEpoch': self._epoca(vaga)})
            depois.discard(vaga)
        for vaga in sorted(self._entrando):
            if vaga in depois or len(eventos) >= 8:
                continue
            eventos.append({'kind': 'player-joined', 'playerSlot': vaga, 'seatEpoch': self._epoca(vaga)})
            depois.add(vaga)
        prazo = atual['turnDeadlineTick']
        vez = atual['currentPlayer']
        if (prazo is not None and tick >= prazo and vez is not None and atual['roundReady'] and
                not atual['finished'] and vez in depois and
                self._ultimo_fim_de_vez != f"{prazo}:{atual['revision']}"):
            # O relógio da vez é da sala (o kernel não lê relógio): fim de vez é um evento.
            self._ultimo_fim_de_vez = f"{prazo}:{atual['revision']}"
            eventos.append({'kind': 'turn-timeout', 'playerSlot': vez, 'seatEpoch': self._epoca(vez),
                            'expectedRevision': atual['revision'], 'deadlineTick': prazo})
        anfitriao = atual['hostSlot']
        if anfitriao is None or anfitriao not in depois:
            anfitriao = sorted(depois)[0] if depois else (atual['hostSlot'] or 1)
        return {
            'version': 1,
            'tick': tick,
            'hostSlot': anfitriao,
            'inputs': [controles[vaga] for vaga in sorted(controles)],
            'commands': comandos,
            'events': eventos,
        }

    def _assentar_eventos(self, resultado, relatorio):
        for desfecho in resultado['eventOutcomes']:
            vaga = desfecho['playerSlot']
            if desfecho['kind'] == 'player-left' and desfecho['accepted']:
                self._epocas[vaga] = desfecho['seatEpoch'] + 1
                self._saindo.discard(vaga)
                self._lista.discard(vaga)
                if vaga in self._troca:
                    self._troca.discard(vaga)
                    self._entrando.add(vaga)
                self._dono.pop(vaga, None)
                if self._vagas.pop(vaga, None) is not None:
                    relatorio['sairam'].append((vaga, desfecho['seatEpoch']))
                self._ultimo_seq.pop(vaga, None)
                self._ultimo_movimento.pop(vaga, None)
                self._atrasadas = [item for item in self._atrasadas if item[1] != vaga]
                self._fila = [item for item in self._fila
                              if (item[1]['playerSlot'] if item[0] == 'controle' else item[1]) != vaga]
            if desfecho['kind'] == 'player-joined':
                if desfecho['accepted']:
                    self._entrando.discard(vaga)
                    self._lista.add(vaga)
                    self._vagas[vaga] = desfecho['seatEpoch']
                    self._dono[vaga] = self._ocupantes.get(vaga, f'slot:{vaga}')
                    relatorio['entraram'].append((vaga, desfecho['seatEpoch']))
                elif desfecho['code'] != 'ADMISSION_PENDING':
                    self._entrando.discard(vaga)
                    relatorio['recusados'].append((vaga, desfecho['code'] or 'RULES_INVALID'))
            if desfecho['kind'] == 'player-left' and not desfecho['accepted']:
                self._saindo.discard(vaga)

    def passo(self):
        """Um tick: monta o quadro, roda o kernel e separa o estado de cada vaga."""
        self._viva()
        if self.status != 'running':
            return None
        kernel = self._kernel
        quadro = self._montar_quadro(self._estado['tick'] + 1)
        try:
            resultado = kernel.passo(quadro)
        except Exception as erro:  # noqa: BLE001 - a sala inteira falha fechada
            self._falhar(erro)
        self._estado = resultado['publicState']
        relatorio = {'quadro': quadro, 'resultado': resultado, 'entregas': [], 'entraram': [],
                     'sairam': [], 'recusados': []}
        self._assentar_eventos(resultado, relatorio)
        privados = {p['playerSlot'] for p in resultado['privateStates']}
        for vaga, epoca in sorted(self._vagas.items()):
            if vaga not in privados:
                continue
            visao = projecao(resultado, vaga, epoca, self._contexto())
            urgente = bool(visao['effects'] or visao['outcomes'])
            relatorio['entregas'].append((vaga, epoca, visao, urgente))
        return relatorio

    def recomecar(self):
        """A rodada acaba e a sala volta ao lobby com quem estava (e quem esperava entrar)."""
        self._viva()
        if self.status not in ('running', 'paused'):
            raise RecusaDaSala('WRONG_STATUS')
        for vaga in self._vagas:
            self._lista.add(vaga)
        self._lista.update(self._entrando)
        for vaga in self._saindo:
            if vaga not in self._troca:
                self._lista.discard(vaga)
        self._entrando.clear()
        self._saindo.clear()
        self._troca.clear()
        self._limpar_rodada()
        self.status = 'lobby'

    def _limpar_rodada(self):
        kernel, self._kernel = self._kernel, None
        self._vagas.clear()
        self._dono.clear()
        self._fila = []
        self._atrasadas = []
        self._estado = None
        self._cursor = 0
        self._ultimo_seq = {}
        self._ultimo_movimento = {}
        self._ultimo_fim_de_vez = None
        self._epocas = {vaga: 1 for vaga in VAGAS}
        if kernel is not None:
            kernel.fechar()

    def fechar(self):
        if self.status == 'disposed':
            return
        self.status = 'disposed'
        self._ocupantes.clear()
        self._troca.clear()
        self._lista.clear()
        self._entrando.clear()
        self._saindo.clear()
        self._limpar_rodada()
