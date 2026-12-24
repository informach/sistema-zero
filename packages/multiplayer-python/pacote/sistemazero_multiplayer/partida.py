"""A partida dentro do jogo: o `sz` do programa, os controles e os personagens ligados.

O `sz` é o MESMO do navegador (`autoria.py` é a cópia de
`packages/studio/src/runtime/python/multiplayer/authoring.py`): os mesmos nomes, as mesmas
mensagens e os mesmos limites. Aqui mora só a ponte dele com a sala da rede de casa:
- consultas leem o último estado confirmado (`vista.py`);
- `sz.request_action` e `sz.submit_turn` mandam a ação para a sala e voltam sem esperar o
  resultado (quem decide é o kernel, como no navegador);
- `sz.bind_player` liga um objeto de verdade do jogo (tartaruga, Actor, Sprite, Vector2...) ao
  personagem daquele jogador: a cada estado confirmado, a biblioteca escreve a posição nele;
- `sz.use_player_controls` liga as setas (ou WASD) e as teclas de ação ao seu personagem.

Os eventos (`@sz.when_started()` e os outros) rodam nos pontos seguros do motor, nunca no meio
de outra função do programa.
"""
import json
import math
import uuid

from . import autoria
from .cliente import RecusaDaConexao
from .limites import LIMITES, LIMITES_DA_AUTORIA
from .sala import valores_validos
from .vista import ErroDaVista, ErroDeConfirmacao, Vista

_INVALIDO = json.dumps({'ok': False, 'error': 'invalid'})
_INDISPONIVEL = json.dumps({'ok': False, 'error': 'unavailable'})
_DECLARACOES = frozenset(('configure', 'action', 'define_action_rule', 'define_shared',
                          'define_objective'))
_CONSTRUTORES = frozenset(('my_player', 'player_count', 'current_player', 'is_my_turn',
                           'is_connected', 'shared_value', 'team_score', 'for_each_player',
                           'bind_player', 'spawn_shared', 'set_shared', 'set_team',
                           'set_team_score', 'confirm_point', 'use_player_controls',
                           'start_round', 'end_round', 'pass_turn', 'declare_winner'))
# As cores das quatro vagas na camada da partida (o mesmo para todos os computadores).
CORES_DAS_VAGAS = ('#38bdf8', '#f472b6', '#a3e635', '#fb923c')
COR_DO_MUNDO = '#fbbf24'
INTERVALO_DOS_CONTROLES = 1 / LIMITES['inputsPerPlayerPerSecond']


class FimDaPartida(RuntimeError):
    """A partida desta execução acabou (sala fechou, rodada recomeçou ou a conexão não voltou)."""

    def __init__(self, motivo, mensagem):
        super().__init__(mensagem)
        self.motivo = motivo


def _sucesso(valor=None):
    return json.dumps({'ok': True, 'value': valor}, ensure_ascii=True, allow_nan=False,
                      separators=(',', ':'))


def _argumentos(bruto, quantidade):
    if type(bruto) is not str or len(bruto) > LIMITES_DA_AUTORIA['wire_chars']:
        raise ValueError
    valor = json.loads(bruto)
    if type(valor) is not list or len(valor) != quantidade:
        raise ValueError
    return valor


def _vaga(valor):
    if type(valor) is not int or not 1 <= valor <= LIMITES['playersPerRoom']:
        raise ValueError
    return valor


def _texto(valor):
    if type(valor) is not str:
        raise ValueError
    return valor


def valores_do_movimento(dimensao, movimento, x, y):
    """`movementValues` do Estúdio: a direção da tela nos eixos da ação de movimento."""
    if dimensao == '2d':
        valores = [x, y]
    elif movimento['axes'] == 3:
        valores = [x, 0, -y]
    else:
        valores = [x, -y]
    while len(valores) < movimento['arity']:
        valores.append(0)
    return [v + 0 for v in valores[:movimento['arity']]]


class _Vinculo:
    __slots__ = ('objeto', 'entidade', 'geracao', 'definicao', 'dono', 'ativo')

    def __init__(self, objeto, entidade):
        self.objeto = objeto
        self.entidade = entidade['entityId']
        self.geracao = entidade['generation']
        self.definicao = entidade['definitionId']
        self.dono = entidade['ownerSlot']
        self.ativo = True


class Partida:
    """Uma execução do jogo numa sala. Só a biblioteca usa esta classe; o programa recebe `sz`."""

    def __init__(self, *, conexao, jogo, motor, inicial):
        self._conexao = conexao
        self._jogo = jogo
        self._motor = motor
        self.regras = json.loads(jogo['regras']['texto'])
        self.apresentacao = jogo['apresentacao']
        self._entidades = [e['id'] for e in self.regras['entities']]
        self._acoes = {a['id']: a for a in self.regras['actions'] if a['trigger'] == 'input'}
        privado = inicial['privateState']
        self.vaga = privado['playerSlot']
        self.epoca = privado['seatEpoch']
        self.vista = Vista(self.regras, {
            'simulationId': inicial['simulationId'],
            'processGeneration': inicial['processGeneration'],
            'kernelHash': jogo['kernel']['sha256'],
            'rulesHash': jogo['regras']['sha256'],
            'playerSlot': self.vaga,
            'seatEpoch': self.epoca,
        }, inicial)
        self._conexao.retirar_estados()  # o inicial já está na vista
        self._pendentes = []
        self._inscricoes = {}
        self._comecou = False
        self._fim = None
        self._fechada = False
        self._seq = 0
        self._vinculos = {}  # id(objeto) → _Vinculo
        self._tokens = {}  # token → objeto
        self._proximo_token = 0
        self._controlado = None
        self._seguido = None
        self._ultimo_movimento = None
        self._ultimo_controle = 0.0
        self._botoes = []
        controles = self.apresentacao['controls']
        self._canais = dict(self.apresentacao['channels'])
        self._movimento = controles['movement']
        if self._movimento is not None and self._canais.get(self._movimento['action']) != 'movement':
            self._movimento = None
        self._teclas = dict(controles['keys'])
        self.rodada_da_sala = (conexao.sala or {}).get('rodada')
        self._runtime = autoria.create_multiplayer(
            {
                'query': self._consulta,
                'rule': self._regra,
                'request': self._pedido,
                'subscribe': self._inscrever,
                'poll': self._coletar,
                'failed': self._falhou,
            },
            lambda resposta: resposta,
            self._token_de,
            dict(LIMITES_DA_AUTORIA),
        )
        self._motor.instalar(self)
        self._aplicar_poses()

    @property
    def sz(self):
        return self._runtime.namespace

    # ---------------------------------------------------------------- backend
    def _consulta(self, operacao, bruto):
        if self._fechada:
            return _INDISPONIVEL
        try:
            vista = self.vista
            if operacao in ('my_player', 'player_count', 'current_player', 'is_my_turn',
                            'round_result', 'for_each_player'):
                _argumentos(bruto, 0)
                if operacao == 'for_each_player':
                    return _sucesso(vista.players())
                return _sucesso(getattr(vista, operacao)())
            if operacao == 'is_connected':
                return _sucesso(vista.is_connected(_vaga(_argumentos(bruto, 1)[0])))
            if operacao in ('shared_value', 'team_score'):
                return _sucesso(getattr(vista, operacao)(_texto(_argumentos(bruto, 1)[0])))
            return _INVALIDO
        except (ValueError, ErroDaVista):
            return _INDISPONIVEL if self._fechada else _INVALIDO

    def _regra(self, operacao, bruto):
        """As regras desta partida foram preparadas pelo Estúdio na exportação.

        O lançador só abre a partida se os arquivos .py forem os mesmos de quando as regras foram
        preparadas (`fontes` no partida.json); por isso cada declaração aqui é a mesma que o
        kernel está rodando. Nenhuma regra é montada ou decidida neste computador.
        """
        if self._fechada:
            return _INDISPONIVEL
        if operacao in _DECLARACOES:
            return _sucesso(None)
        if operacao in _CONSTRUTORES:
            try:
                campos = json.loads(bruto)
            except ValueError:
                return _INVALIDO
            return _sucesso({'regra': operacao, 'campos': campos})
        return _INVALIDO

    def _pedido(self, operacao, bruto):
        if self._fechada:
            return _INDISPONIVEL
        try:
            if operacao in ('request_action', 'submit_turn'):
                acao, valores = _argumentos(bruto, 2)
                if (type(acao) is not str or type(valores) is not list or
                        any(type(v) not in (int, float) or type(v) is bool or not math.isfinite(v)
                            for v in valores)):
                    return _INVALIDO
                return _sucesso() if self._mandar_acao(acao, valores) else _INVALIDO
            if operacao == 'bind_player':
                token, vaga = _argumentos(bruto, 2)
                self._ligar(self._objeto(token), _vaga(vaga))
                return _sucesso()
            if operacao in ('use_player_controls', 'follow_player'):
                objeto = self._objeto(_argumentos(bruto, 1)[0])
                vinculo = self._vinculo_proprio(objeto)
                if operacao == 'use_player_controls':
                    self._controlado = vinculo
                    self._ultimo_movimento = None
                else:
                    self._seguido = vinculo
                    self._motor.seguir(vinculo.objeto)
                return _sucesso()
            return _INVALIDO
        except (ValueError, TypeError, ErroDaVista):
            return _INDISPONIVEL if self._fechada else _INVALIDO

    def _inscrever(self, operacao, assunto, identificador):
        if self._fechada:
            return _INDISPONIVEL
        if (type(identificador) is not int or identificador < 1 or identificador in self._inscricoes or
                len(self._inscricoes) >= LIMITES_DA_AUTORIA['handlers']):
            return _INVALIDO
        try:
            if operacao == 'when_started':
                if assunto is not None:
                    return _INVALIDO
                parar = None
            elif operacao in ('when_player_joined', 'when_player_left'):
                if assunto is not None:
                    return _INVALIDO
                tipo = 'player-joined' if operacao == 'when_player_joined' else 'player-left'
                parar = self.vista.observar(tipo, lambda _e: self._enfileirar(identificador))
            elif operacao == 'when_shared_changed':
                parar = self.vista.observar('shared-value', lambda _e: self._enfileirar(identificador),
                                            _texto(assunto))
            elif operacao == 'when_objective_completed':
                parar = self.vista.observar('objective', lambda _e: self._enfileirar(identificador),
                                            _texto(assunto))
            else:
                return _INVALIDO
        except (ValueError, ErroDaVista):
            return _INVALIDO
        self._inscricoes[identificador] = (operacao, parar)
        if operacao == 'when_started' and self._comecou:
            self._enfileirar(identificador)
        return _sucesso()

    def _enfileirar(self, identificador):
        if self._fechada:
            return
        if len(self._pendentes) >= LIMITES['maxEffectsPerTick']:
            self._encerrar('eventos', 'A partida recebeu mais eventos do que este programa consegue acompanhar.')
            return
        self._pendentes.append(identificador)

    def _coletar(self):
        if self._fechada:
            return _INDISPONIVEL
        eventos, self._pendentes = self._pendentes, []
        return _sucesso({'events': eventos, 'connected': True})

    def _falhou(self, codigo):
        mensagem = ('O programa parou em um evento da partida.' if codigo == 'callback'
                    else 'A ponte desta execução da partida foi encerrada.')
        self._encerrar(codigo if type(codigo) is str else 'falha', mensagem)

    # --------------------------------------------------------------- ações
    def _mandar_acao(self, acao, valores):
        definicao = self._acoes.get(acao)
        if (definicao is None or acao not in self._canais or
                not valores_validos(definicao['arguments'], valores)):
            return False
        publico = self.vista.atual['publicState']
        return self._conexao.enviar('mp.command', {
            'operationId': str(uuid.uuid4()),
            'expectedRevision': publico['revision'],
            'action': acao,
            'entityId': None,
            'values': [v + 0 for v in valores],
            'viewTick': publico['tick'],
        })

    def _mandar_controle(self, acao, valores):
        atual = self.vista.atual
        self._seq = max(self._seq, atual['privateState']['lastInputSeq'] or 0) + 1
        return self._conexao.enviar('mp.input', {
            'seq': self._seq,
            'tick': atual['publicState']['tick'],
            'action': acao,
            'values': valores,
        })

    # ------------------------------------------------------ personagens ligados
    def _token_de(self, objeto):
        """Cada objeto de verdade do jogo ganha um token desta execução (nunca pelo nome)."""
        self._motor.conferir_objeto(objeto)
        for token, atual in self._tokens.items():
            if atual is objeto:
                return token
        if len(self._tokens) >= LIMITES['maxEntities']:
            raise ValueError('Esta partida chegou ao limite de personagens.')
        self._proximo_token += 1
        token = f'objeto-{self._proximo_token}'
        self._tokens[token] = objeto
        return token

    def _objeto(self, token):
        if type(token) is not str or token not in self._tokens:
            raise ValueError
        return self._tokens[token]

    def _vinculo_proprio(self, objeto):
        vinculo = self._vinculos.get(id(objeto))
        if vinculo is None or vinculo.objeto is not objeto or not vinculo.ativo or vinculo.dono != self.vaga:
            raise ValueError('Use um personagem ligado à sua participação nesta partida.')
        return vinculo

    def _ligar(self, objeto, vaga):
        achados = [e for e in self.vista.atual['publicState']['entities']
                   if e['playerBinding'] and e['ownerSlot'] == vaga]
        if len(achados) != 1:
            raise ValueError('Há mais de um personagem de jogador nas regras.' if achados
                             else 'A partida ainda não tem um personagem para este jogador.')
        entidade = achados[0]
        if id(objeto) in self._vinculos or any(v.entidade == entidade['entityId'] and v.ativo
                                               for v in self._vinculos.values()):
            raise ValueError('Este personagem ou jogador já tem um vínculo na partida.')
        vinculo = _Vinculo(objeto, entidade)
        self._motor.aplicar_pose(objeto, self._pose(entidade))
        self._vinculos[id(objeto)] = vinculo

    def _pose(self, entidade):
        """Kernel → tela do motor: a mesma conversão da camada do navegador."""
        escala = self.apresentacao['unitsPerKernelUnit']
        x, y, z = entidade['position']
        qx, qy, qz, qw = entidade['rotation']
        if self.apresentacao['verticalAxis'] == 'y-down':
            return {'x': x * escala + 0, 'y': -y * escala + 0, 'z': z * escala + 0,
                    'qx': qx, 'qy': qy, 'qz': qz, 'qw': qw}
        return {'x': x * escala + 0, 'y': y * escala + 0, 'z': z * escala + 0,
                'qx': qx, 'qy': qy, 'qz': qz, 'qw': qw}

    def _aplicar_poses(self):
        entidades = {e['entityId']: e for e in self.vista.atual['publicState']['entities']}
        for vinculo in list(self._vinculos.values()):
            if not vinculo.ativo:
                continue
            entidade = entidades.get(vinculo.entidade)
            if (entidade is None or entidade['generation'] != vinculo.geracao or
                    entidade['definitionId'] != vinculo.definicao or
                    entidade['ownerSlot'] != vinculo.dono or not entidade['playerBinding']):
                # O personagem saiu da partida: o objeto fica onde está e não volta a se mexer.
                vinculo.ativo = False
                if self._controlado is vinculo:
                    self._controlado = None
                if self._seguido is vinculo:
                    self._seguido = None
                    self._motor.seguir(None)
                continue
            self._motor.aplicar_pose(vinculo.objeto, self._pose(entidade))

    def ligado(self, objeto):
        """Para o motor: o objeto é um personagem ligado à partida (a camada não o desenha)."""
        vinculo = self._vinculos.get(id(objeto))
        return vinculo is not None and vinculo.objeto is objeto and vinculo.ativo

    def camada(self):
        """O que a camada da partida desenha: as entidades que nenhum objeto do jogo representa."""
        ligadas = {v.entidade for v in self._vinculos.values() if v.ativo}
        aparencias = self.apresentacao['appearance']
        formas = self.apresentacao['shapes']
        itens = []
        for entidade in self.vista.atual['publicState']['entities']:
            if entidade['entityId'] in ligadas:
                continue
            try:
                indice = self._entidades.index(entidade['definitionId'])
            except ValueError:
                continue
            aparencia = aparencias[indice]
            if aparencia.get('scenery'):
                continue
            dono = entidade['ownerSlot']
            cor = (CORES_DAS_VAGAS[dono - 1] if aparencia['role'] in ('player', 'turtle') and dono
                   else aparencia.get('color') or COR_DO_MUNDO)
            itens.append({'pose': self._pose(entidade), 'papel': aparencia['role'], 'cor': cor,
                          'forma': formas[indice], 'tamanho': aparencia.get('size'),
                          'propria': dono == self.vaga})
        return itens

    def letreiro(self):
        """A linha da sala que a camada mostra: endereço, sua vaga, vez e resultado."""
        publico = self.vista.atual['publicState']
        partes = [f'Sala {self._conexao.endereco_da_sala}', f'Você é o jogador {self.vaga}',
                  f'{len(publico["players"])} jogando']
        if publico['finished']:
            partes.append(f'Venceu o jogador {publico["winner"]}' if publico['winner']
                          else 'Fim da rodada')
        elif publico['currentPlayer'] is not None:
            partes.append('Sua vez' if publico['currentPlayer'] == self.vaga
                          else f'Vez do jogador {publico["currentPlayer"]}')
        if not self._conexao.conectada:
            partes.append('voltando para a sala...')
        return ' · '.join(partes)

    def pose_seguida(self):
        if self._seguido is None or not self._seguido.ativo:
            return None
        entidade = next((e for e in self.vista.atual['publicState']['entities']
                         if e['entityId'] == self._seguido.entidade), None)
        return None if entidade is None else self._pose(entidade)

    # ------------------------------------------------------------- ponto seguro
    def _controles(self, agora):
        if self._controlado is None or not self._controlado.ativo:
            return
        for tecla in self._motor.teclas_de_acao():
            acao = self._teclas.get(tecla)
            if acao is not None:
                self._botoes.append(acao)
        if agora - self._ultimo_controle < INTERVALO_DOS_CONTROLES:
            return
        if self._botoes:
            self._ultimo_controle = agora
            botao = self._botoes.pop(0)
            # Um botão que é ação (e não movimento) vai pelo canal das ações, como no navegador.
            if self._canais.get(botao) == 'movement':
                self._mandar_controle(botao, [])
            else:
                self._mandar_acao(botao, [])
            return
        if self._movimento is None:
            return
        x, y = self._motor.direcao()
        x = max(-1, min(1, x)) + 0
        y = max(-1, min(1, y)) + 0
        assinatura = (x, y)
        if assinatura == self._ultimo_movimento:
            return
        if self._mandar_controle(self._movimento['action'],
                                 valores_do_movimento(self.regras['dimension'], self._movimento, x, y)):
            self._ultimo_movimento = assinatura
            self._ultimo_controle = agora

    def ponto_seguro(self, agora):
        """Chamado pelo motor entre um quadro e outro: lê a sala, move os personagens e roda os
        eventos do programa. Uma partida encerrada lança FimDaPartida com a frase para a tela."""
        if self._fim is not None:
            raise FimDaPartida(*self._fim)
        fim = self._conexao.fim
        if fim is not None:
            self._encerrar(fim[0] or 'fechou', fim[1] or 'A sala fechou.')
            raise FimDaPartida(*self._fim)
        sala = self._conexao.sala or {}
        if sala.get('rodada') != self.rodada_da_sala or sala.get('status') in ('lobby', 'failed', 'closed'):
            if sala.get('status') == 'failed':
                self._encerrar('falhou', 'A sala parou por um erro na partida.')
            else:
                self._encerrar('recomecou', 'A rodada acabou. Esperando a próxima.')
            raise FimDaPartida(*self._fim)
        try:
            for estado in self._conexao.retirar_estados():
                self.vista.aceitar(estado)
        except (ErroDeConfirmacao, ErroDaVista, ValueError) as erro:
            self._encerrar('protocolo', 'A resposta da partida não confere. Execute o jogo novamente.')
            raise FimDaPartida(*self._fim) from erro
        self._aplicar_poses()
        if not self._comecou:
            self._comecou = True
            self.vista.comecar()
            for identificador, (operacao, _) in self._inscricoes.items():
                if operacao == 'when_started':
                    self._enfileirar(identificador)
        self._controles(agora)
        self._runtime.checkpoint()
        if self._fim is not None:
            raise FimDaPartida(*self._fim)

    def _encerrar(self, motivo, mensagem):
        if self._fim is None:
            self._fim = (motivo, mensagem)
        self.fechar()

    def fechar(self):
        if self._fechada:
            return
        self._fechada = True
        for _, parar in self._inscricoes.values():
            if parar is not None:
                parar()
        self._inscricoes.clear()
        self._runtime.revoke()
        self.vista.fechar()

    @property
    def fim(self):
        return self._fim


__all__ = ['FimDaPartida', 'Partida', 'RecusaDaConexao', 'valores_do_movimento']
