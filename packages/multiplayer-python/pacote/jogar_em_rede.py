"""Entrar na sala e jogar junto (até quatro pessoas na mesma rede de casa).

Como usar (na pasta do projeto), com o endereço que o servidor da sala mostrou:
    python jogar_em_rede.py 192.168.0.12:47900

Primeiro alguém abre a sala com `python servidor_da_sala.py` (veja o LEIA-ME). O seu programa
roda do jeito de sempre; a diferença é que o `sz` dele fala com a sala da sua casa.

Este arquivo não fala com a internet nem com a plataforma: só com o endereço que você digitar.
"""
import argparse
import os
import runpy
import secrets
import subprocess
import sys
from pathlib import Path

PASTA = Path(__file__).resolve().parent
if str(PASTA) not in sys.path:
    sys.path.insert(0, str(PASTA))

# Código de saída que pede para o jogo abrir de novo (a sala recomeçou a rodada).
RECOMECAR = 75


def _jogar(endereco, chave, registro=None):
    """Roda UMA execução do programa com a partida. Devolve o código de saída."""
    from sistemazero_multiplayer.cliente import Conexao, RecusaDaConexao, separar_endereco
    from sistemazero_multiplayer.jogo import ErroDoJogo, carregar_jogo
    from sistemazero_multiplayer.motores import escolher_motor
    from sistemazero_multiplayer.partida import FimDaPartida, Partida

    try:
        jogo = carregar_jogo(PASTA)
        alvo = separar_endereco(endereco)
    except (ErroDoJogo, ValueError) as erro:
        print(erro)
        return 2
    try:
        motor = escolher_motor(jogo.motor)
    except ImportError as erro:
        print(f'Falta a biblioteca do jogo ({erro.name}). Siga o LEIA-ME para instalar as dependências.')
        return 2
    conexao = Conexao(alvo, jogo=jogo.regras_hash, kernel=jogo.kernel_hash, chave=chave)
    if registro is not None:
        from sistemazero_multiplayer.registro import Registro
        conexao.registro = Registro(registro)
    try:
        conexao.entrar()
    except RecusaDaConexao as recusa:
        print(recusa)
        return 2
    except OSError:
        print(f'Não encontrei a sala em {endereco}. Confira o endereço e se os dois computadores '
              'estão na mesma rede de casa.')
        return 2
    print(f'Você entrou na sala como jogador {conexao.vaga}. Esperando a partida começar...')

    def mostrar_sala(sala):
        if sala:
            print(f"Na sala: {len(sala.get('jogadores', []))} de 4 (a partida precisa de pelo "
                  f"menos {sala.get('minimo')}).")

    try:
        inicial = conexao.esperar_primeiro_estado(mostrar_sala)
    except RecusaDaConexao as recusa:
        print(recusa)
        return 2
    except KeyboardInterrupt:
        conexao.fechar()
        return 0
    partida = Partida(conexao=conexao, jogo=jogo.dados, motor=motor, inicial=inicial)
    entrada = PASTA / jogo.entrada
    sys.argv = [str(entrada)]
    sys.path[0] = str(entrada.parent)
    codigo = 0
    try:
        # O `sz` entra no módulo principal do programa, como no Estúdio: sem import e sem builtins.
        runpy.run_path(str(entrada), init_globals={'sz': partida.sz}, run_name='__main__')
        motor.depois_do_programa()
    except FimDaPartida as fim:
        motor.fim = fim
    except SystemExit as saida:
        codigo = saida.code if type(saida.code) is int else 0
    except KeyboardInterrupt:
        codigo = 0
    finally:
        motor.encerrar()
        partida.fechar()
    fim = motor.fim or (FimDaPartida(*partida.fim) if partida.fim else None)
    if motor.erro is not None:
        conexao.fechar()
        raise motor.erro
    if fim is not None:
        print(fim)
        conexao.fechar(avisar=fim.motivo != 'recomecou')
        return RECOMECAR if fim.motivo == 'recomecou' else 1
    conexao.fechar()
    return codigo


def main(argv=None):
    leitor = argparse.ArgumentParser(description='Entra na sala da partida na rede de casa.')
    leitor.add_argument('endereco', help='o endereço que o servidor da sala mostrou, como 192.168.0.12:47900')
    leitor.add_argument('--chave', help=argparse.SUPPRESS)
    # Para os ensaios: uma linha JSON por estado recebido, com o hash público recalculado dele.
    leitor.add_argument('--registro', help=argparse.SUPPRESS)
    argumentos = leitor.parse_args(argv)
    from sistemazero_multiplayer import versao
    if not versao.python_atende():
        print(versao.frase_do_python())
        return 2
    if argumentos.chave is not None:
        return _jogar(argumentos.endereco, argumentos.chave, argumentos.registro)
    # A chave do seu lugar na sala: só existe enquanto este comando roda. Com ela, voltar depois
    # de uma queda ou de uma rodada nova devolve o MESMO lugar (e o mesmo placar).
    chave = secrets.token_urlsafe(24)
    try:
        while True:
            # O jogo roda num processo filho, com o mesmo modo de texto deste (acentos certos).
            modo = ['-X', 'utf8'] if sys.flags.utf8_mode else []
            # `--chave=...` junto: uma chave pode começar com '-' e não pode virar outra opção.
            extras = [f'--registro={argumentos.registro}'] if argumentos.registro else []
            processo = subprocess.run([sys.executable, *modo, str(Path(__file__).resolve()),
                                       argumentos.endereco, f'--chave={chave}', *extras],
                                      env=os.environ.copy())
            if processo.returncode != RECOMECAR:
                return processo.returncode
            print('A rodada recomeçou. Abrindo o jogo de novo...')
    except KeyboardInterrupt:
        return 0


if __name__ == '__main__':
    sys.exit(main())
