"""O que este computador sabe da partida: o último estado confirmado pela sala.

É a mesma leitura do navegador (`packages/multiplayer-client/src/authoring/state.ts` e
`prediction/effects.ts`): quem sou eu, quantos jogam, de quem é a vez, os valores compartilhados
e os eventos (entrou, saiu, valor mudou, objetivo cumprido). Nada aqui decide a partida; só lê
o que o kernel confirmou. O teste `testes/test_vista.py` confere esta leitura com a do navegador.
"""
import copy
import json
import re

from . import contratos
from .limites import LIMITES

LIMITE_DE_EVENTOS_OBSERVADOS = 64
_TIPOS = ('started', 'player-joined', 'player-left', 'shared-value', 'objective')
_PUBLICO = re.compile(r'(\d+):public:(\d+)', re.ASCII)


class ErroDaVista(RuntimeError):
    def __init__(self, mensagem='A partida desta execução não está disponível.'):
        super().__init__(mensagem)


class ErroDeConfirmacao(RuntimeError):
    """O estado recebido não confere com a partida (protocolo)."""


def _canonico(valor):
    return json.dumps(valor, sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def serial_do_efeito(efeito, vaga, epoca):
    """`effectSerial`: o número crescente de cada efeito, no canal público ou no da vaga."""
    if (type(efeito['tick']) is not int or not 0 <= efeito['tick'] <= LIMITES['maxUint32'] or
            (efeito['seatEpoch'] is not None if efeito['recipient'] is None
             else efeito['recipient'] != vaga or efeito['seatEpoch'] != epoca)):
        raise ErroDeConfirmacao('efeito')
    if efeito['recipient'] is None:
        achado = _PUBLICO.fullmatch(efeito['effectId'])
        canal = 'public'
    else:
        achado = re.fullmatch(rf'(\d+):p{vaga}\.{epoca}:(\d+)', efeito['effectId'], re.ASCII)
        canal = 'own'
    if achado is None or int(achado.group(1)) != efeito['tick']:
        raise ErroDeConfirmacao('efeito')
    serial = int(achado.group(2))
    if not 1 <= serial <= LIMITES['maxUint32']:
        raise ErroDeConfirmacao('efeito')
    return canal, serial


def planejar_efeitos(efeitos, vaga, epoca, cursor, tick_confirmado):
    """`planConfirmedEffects`: os efeitos novos, na ordem, sem repetir os já entregues."""
    if len(efeitos) > LIMITES['maxEffectsPerTick']:
        raise ErroDeConfirmacao('efeitos')
    proximo = dict(cursor)
    vistos = {}
    ordenados = []
    for efeito in efeitos:
        if efeito['tick'] > tick_confirmado:
            raise ErroDeConfirmacao('efeito')
        canal, serial = serial_do_efeito(efeito, vaga, epoca)
        ordenados.append((efeito['tick'], 0 if canal == 'public' else 1, serial, canal, efeito))
    ordenados.sort(key=lambda item: item[:3])
    pendentes = []
    for _, _, serial, canal, efeito in ordenados:
        codificado = _canonico(efeito)
        anterior = vistos.get(efeito['effectId'])
        if anterior is not None and anterior != codificado:
            raise ErroDeConfirmacao('efeito')
        vistos[efeito['effectId']] = codificado
        if serial > proximo[canal]:
            proximo[canal] = serial
            pendentes.append(efeito)
    return proximo, pendentes


def _conferir(estado, regras):
    """A parte do `confirmedProjection` que vale para quem recebe: o estado é coerente."""
    publico, proprio = estado['publicState'], estado['privateState']
    jogadores = publico['players']
    epocas = {item['playerSlot']: item['epoch'] for item in publico['seatEpochs']}
    if (proprio['tick'] != publico['tick'] or proprio['revision'] != publico['revision'] or
            len(set(jogadores)) != len(jogadores) or proprio['playerSlot'] not in jogadores or
            len(epocas) != len(publico['seatEpochs']) or any(v not in epocas for v in jogadores) or
            (publico['currentPlayer'] is not None and publico['currentPlayer'] not in jogadores) or
            (publico['hostSlot'] is not None and publico['hostSlot'] not in jogadores) or
            epocas.get(proprio['playerSlot']) != proprio['seatEpoch']):
        raise ErroDeConfirmacao('estado')
    equipes = {equipe['id'] for equipe in regras['teams']}
    if (len(publico['teams']) != len(regras['teams']) or
            any(e['teamId'] not in equipes for e in publico['teams'])):
        raise ErroDeConfirmacao('estado')
    alvos = {o['id']: o['target'] for o in regras['objectives']}
    for objetivo in publico['objectives']:
        if (alvos.get(objetivo['objectiveId']) != objetivo['target'] or
                objetivo['progress'] > objetivo['target'] or
                objetivo['completed'] != (objetivo['progress'] >= objetivo['target'])):
            raise ErroDeConfirmacao('estado')
    return estado


class Vista:
    """A vista confirmada desta pessoa. Só o dono da execução (a biblioteca) chama `aceitar`."""

    def __init__(self, regras, contexto, inicial):
        self._regras = regras
        self._contexto = dict(contexto)
        atual = _conferir(contratos.parse_confirmed_snapshot(inicial), regras)
        if not self._mesma_identidade(atual):
            raise ErroDeConfirmacao('identidade')
        self._cursor, _ = planejar_efeitos(atual['effects'], contexto['playerSlot'],
                                           contexto['seatEpoch'], {'public': 0, 'own': 0},
                                           atual['publicState']['tick'])
        self._atual = atual
        self._fechada = False
        self._comecou = False
        self._observadores = {}
        self._proximo_id = 0
        self._pendentes = []
        self._publicos = {c['id'] for c in regras['globals'] if c['scope'] == 'public'}
        self._valores = {c['fieldId']: c['value'] for c in atual['publicState']['globals']}
        self._alvos = {o['id']: o['target'] for o in regras['objectives']}
        self._cumpridos = {o['objectiveId'] for o in atual['publicState']['objectives'] if o['completed']}
        self._rodada = atual['publicState']['round']

    def _mesma_identidade(self, estado):
        c = self._contexto
        return (estado['simulationId'] == c['simulationId'] and estado['rulesHash'] == c['rulesHash'] and
                estado['kernelHash'] == c['kernelHash'] and
                estado['privateState']['playerSlot'] == c['playerSlot'] and
                estado['privateState']['seatEpoch'] == c['seatEpoch'])

    def _viva(self):
        if self._fechada:
            raise ErroDaVista()

    @property
    def atual(self):
        return self._atual

    # ---------------------------------------------------------- consultas
    def my_player(self):
        self._viva()
        return self._contexto['playerSlot']

    def player_count(self):
        self._viva()
        return len(self._atual['publicState']['players'])

    def players(self):
        self._viva()
        return list(self._atual['publicState']['players'])

    def is_connected(self, vaga):
        self._viva()
        return vaga in self._atual['publicState']['players']

    def current_player(self):
        self._viva()
        return self._atual['publicState']['currentPlayer']

    def is_my_turn(self):
        self._viva()
        publico = self._atual['publicState']
        return not publico['finished'] and publico['currentPlayer'] == self._contexto['playerSlot']

    def shared_value(self, campo):
        self._viva()
        achado = None
        if campo in self._publicos:
            achado = next((c for c in self._atual['publicState']['globals'] if c['fieldId'] == campo), None)
        if achado is None:
            raise ErroDaVista('Esse valor compartilhado não está disponível na sua tela.')
        return copy.deepcopy(achado['value'])

    def team_score(self, equipe):
        self._viva()
        achada = next((e for e in self._atual['publicState']['teams'] if e['teamId'] == equipe), None)
        if achada is None:
            raise ErroDaVista('Essa equipe não está disponível na partida.')
        return achada['score']

    def round_result(self):
        self._viva()
        publico = self._atual['publicState']
        if not publico['finished']:
            return None
        return {'round': publico['round'], 'winner': publico['winner'],
                'winnerSeatEpoch': publico['winnerSeatEpoch']}

    # ------------------------------------------------------------ eventos
    def observar(self, tipo, ouvinte, assunto=None):
        self._viva()
        if (tipo not in _TIPOS or not callable(ouvinte) or
                len(self._observadores) >= LIMITE_DE_EVENTOS_OBSERVADOS or
                (assunto is not None and (
                    assunto not in self._publicos if tipo == 'shared-value'
                    else assunto not in self._alvos if tipo == 'objective' else True))):
            raise ErroDaVista('Confira o evento que você quer acompanhar na partida.')
        self._proximo_id += 1
        identificador = self._proximo_id
        self._observadores[identificador] = (tipo, assunto, ouvinte)

        def parar():
            self._observadores.pop(identificador, None)

        return parar

    def _emitir(self, evento):
        for identificador, (tipo, assunto, ouvinte) in list(self._observadores.items()):
            if self._fechada:
                return
            if identificador not in self._observadores or tipo != evento['kind']:
                continue
            if assunto is not None and evento.get('subjectId') != assunto:
                continue
            ouvinte(copy.deepcopy(evento))

    def _entregar(self, efeitos):
        for efeito in efeitos:
            if self._fechada:
                return
            tipo = efeito['kind']
            if tipo == 'round' and type(efeito['value']) in (int, float) and efeito['value'] > self._rodada:
                self._rodada = efeito['value']
                self._cumpridos.clear()
            if tipo in ('player-joined', 'player-left'):
                self._emitir(efeito)
            if (tipo == 'shared-value' and efeito['recipient'] is None and efeito['entityId'] is None and
                    efeito['subjectId'] is not None and efeito['subjectId'] in self._publicos and
                    efeito['value'] is not None):
                anterior = self._valores.get(efeito['subjectId'])
                self._valores[efeito['subjectId']] = efeito['value']
                if _canonico(anterior) != _canonico(efeito['value']):
                    self._emitir(efeito)
            if (tipo == 'objective' and efeito['subjectId'] is not None and
                    type(efeito['value']) in (int, float) and type(efeito['value']) is not bool):
                alvo = self._alvos.get(efeito['subjectId'])
                if (alvo is not None and efeito['value'] >= alvo and
                        efeito['subjectId'] not in self._cumpridos):
                    self._cumpridos.add(efeito['subjectId'])
                    self._emitir(efeito)

    def comecar(self):
        self._viva()
        if self._comecou:
            return
        self._comecou = True
        publico = self._atual['publicState']
        self._emitir({'kind': 'started', 'tick': publico['tick'], 'round': publico['round']})
        pendentes, self._pendentes = self._pendentes, []
        self._entregar(pendentes)

    def aceitar(self, recebido):
        """Um estado novo da sala. Antigo é ignorado; incoerente é erro de protocolo."""
        if self._fechada:
            return False
        proximo = _conferir(contratos.parse_confirmed_snapshot(recebido), self._regras)
        if not self._mesma_identidade(proximo):
            raise ErroDeConfirmacao('identidade')
        atual = self._atual['publicState']
        novo = proximo['publicState']
        if novo['tick'] < atual['tick'] or novo['revision'] < atual['revision']:
            return False
        if (novo['tick'] == atual['tick'] and novo['revision'] == atual['revision'] and
                (_canonico(novo) != _canonico(atual) or
                 _canonico(proximo['privateState']) != _canonico(self._atual['privateState']))):
            raise ErroDeConfirmacao('estado')
        cursor, efeitos = planejar_efeitos(proximo['effects'], self._contexto['playerSlot'],
                                           self._contexto['seatEpoch'], self._cursor, novo['tick'])
        if not self._comecou and len(self._pendentes) + len(efeitos) > LIMITES['maxEffectsPerTick']:
            raise ErroDaVista('A partida precisa ser aberta novamente para continuar.')
        self._atual = proximo
        self._cursor = cursor
        if self._comecou:
            self._entregar(efeitos)
        else:
            self._pendentes.extend(efeitos)
        return True

    def fechar(self):
        self._fechada = True
        self._observadores.clear()
        self._pendentes = []
