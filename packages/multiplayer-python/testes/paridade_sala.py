"""O lado Python da paridade com a sala online (`scripts/paridade.ts`).

Roda o roteiro na `Sala` do pacote local, com o kernel de verdade, e grava cada quadro que o
kernel recebeu, o hash público de cada tick, o que cada vaga recebeu e o que a vista (`sz`)
de duas vagas responde. O script em Bun roda o MESMO roteiro na `RoomAuthority` da plataforma
e na vista do navegador e compara tudo.

Uso: SZ_MP_ENSAIO=<exportação> python -I -B -X utf8 testes/paridade_sala.py <roteiro.json> <saida.json>
"""
import json
import os
import sys
from pathlib import Path

PASTA = Path(os.environ['SZ_MP_ENSAIO'])
sys.path.insert(0, str(PASTA))

from sistemazero_multiplayer.kernel import ErroDoKernel  # noqa: E402
from sistemazero_multiplayer.sala import RecusaDaSala, Sala  # noqa: E402
from sistemazero_multiplayer.vista import Vista  # noqa: E402

VAGAS_DA_VISTA = (1, 2)


def consultas(vista, regras):
    resposta = {
        'my_player': vista.my_player(),
        'player_count': vista.player_count(),
        'players': vista.players(),
        'current_player': vista.current_player(),
        'is_my_turn': vista.is_my_turn(),
        'round_result': vista.round_result(),
        'shared': {},
        'teams': {},
    }
    for campo in regras['globals']:
        if campo['scope'] == 'public':
            resposta['shared'][campo['id']] = vista.shared_value(campo['id'])
    for equipe in regras['teams']:
        resposta['teams'][equipe['id']] = vista.team_score(equipe['id'])
    return resposta


def main():
    roteiro = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
    regras = json.loads(roteiro['regrasTexto'])
    kernel = (PASTA / 'sistemazero_multiplayer' / 'kernel' /
              f"multiplayer_sim-{roteiro['kernelHash']}.wasm").read_bytes()
    # Os canais que o Estúdio gravou na exportação (os mesmos que o servidor da sala usa).
    partida = json.loads((PASTA / 'sistemazero_multiplayer' / 'partida.json').read_text(encoding='utf-8'))
    sala = Sala(regras=regras, regras_texto=roteiro['regrasTexto'], regras_hash=roteiro['regrasHash'],
                kernel_bytes=kernel, kernel_hash=roteiro['kernelHash'], simulacao=roteiro['simulacao'],
                minimo_de_jogadores=2, semente=lambda: roteiro['semente'],
                canais=partida['apresentacao']['channels'])
    vistas = {}
    eventos = {vaga: [] for vaga in VAGAS_DA_VISTA}
    saida = []

    def registrar(relatorio):
        entregas = []
        for vaga, epoca, visao, urgente in relatorio['entregas']:
            entregas.append({'vaga': vaga, 'epoca': epoca, 'urgente': urgente, 'visao': visao})
            if vaga not in VAGAS_DA_VISTA:
                continue
            vista = vistas.get(vaga)
            if vista is None:
                vista = Vista(regras, {
                    'simulationId': visao['simulationId'], 'processGeneration': 1,
                    'kernelHash': roteiro['kernelHash'], 'rulesHash': roteiro['regrasHash'],
                    'playerSlot': vaga, 'seatEpoch': epoca,
                }, visao)
                for tipo in ('started', 'player-joined', 'player-left'):
                    vista.observar(tipo, lambda e, v=vaga: eventos[v].append([e['kind'], None]))
                for campo in regras['globals']:
                    if campo['scope'] == 'public':
                        vista.observar('shared-value', lambda e, v=vaga: eventos[v].append(
                            [e['kind'], e['subjectId']]), campo['id'])
                for objetivo in regras['objectives']:
                    vista.observar('objective', lambda e, v=vaga: eventos[v].append(
                        [e['kind'], e['subjectId']]), objetivo['id'])
                vista.comecar()
                vistas[vaga] = vista
            else:
                vista.aceitar(visao)
        return {
            'quadro': relatorio['quadro'],
            'publicHash': relatorio['resultado']['publicHash'],
            'entregas': entregas,
            'vistas': {str(v): consultas(vistas[v], regras) for v in sorted(vistas)},
            'eventos': {str(v): list(eventos[v]) for v in VAGAS_DA_VISTA},
        }

    for passo in roteiro['passos']:
        op = passo['op']
        try:
            if op == 'ocupar':
                sala.ocupar(passo['vaga'], passo['ocupante'])
                saida.append({'op': op})
            elif op == 'sair':
                sala.sair(passo['vaga'])
                saida.append({'op': op})
            elif op == 'soltar':
                # A queda sem consentimento (`releaseMovement` da sala online).
                sala.soltar_movimento(passo['vaga'])
                saida.append({'op': op})
            elif op == 'comecar':
                saida.append({'op': op, **registrar(sala.comecar())})
            elif op == 'passo':
                relatorio = sala.passo()
                saida.append({'op': op, **(registrar(relatorio) if relatorio else {'parado': True})})
            elif op == 'controle':
                epoca = sala.epoca_da_vaga(passo['vaga'])
                if epoca is None:
                    saida.append({'op': op, 'recusa': 'SEM_VAGA'})
                    continue
                sala.receber_controle(passo['vaga'], epoca, {
                    'seq': passo['seq'], 'tick': sala.tick + passo['tickRel'],
                    'action': passo['action'], 'values': passo['values']})
                saida.append({'op': op})
            elif op == 'acao':
                epoca = sala.epoca_da_vaga(passo['vaga'])
                if epoca is None:
                    saida.append({'op': op, 'recusa': 'SEM_VAGA'})
                    continue
                estado = sala.estado
                recibo = sala.receber_acao(passo['vaga'], epoca, {
                    'operationId': passo['operationId'], 'expectedRevision': estado['revision'],
                    'action': passo['action'], 'entityId': None, 'values': passo['values'],
                    'viewTick': estado['tick']})
                saida.append({'op': op, 'recibo': recibo})
            elif op == 'pausar':
                sala.pausar()
                saida.append({'op': op})
            elif op == 'continuar':
                sala.continuar()
                saida.append({'op': op})
            elif op == 'recomecar':
                sala.recomecar()
                for vista in vistas.values():
                    vista.fechar()
                vistas.clear()
                for vaga in VAGAS_DA_VISTA:
                    eventos[vaga].clear()
                saida.append({'op': op})
            else:
                raise ValueError(op)
        except RecusaDaSala as recusa:
            saida.append({'op': op, 'recusa': recusa.codigo})
        except ErroDoKernel as erro:
            saida.append({'op': op, 'falha': erro.codigo})
            break
    sala.fechar()
    Path(sys.argv[2]).write_text(json.dumps(saida), encoding='utf-8')


if __name__ == '__main__':
    main()
