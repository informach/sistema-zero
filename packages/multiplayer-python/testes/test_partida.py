"""O `sz` do pacote local com a sala de verdade: consultas, eventos, ações, vínculo e controles.

O motor aqui é um motor de ensaio (sem janela): guarda as poses que a biblioteca escreve e as
teclas que o teste "aperta". Os cinco motores de verdade são provados no
`scripts/test-local-multiplayer.ts`.
"""
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from apoio import SalaDeEnsaio, chave, conectar, esperar  # noqa: E402

from sistemazero_multiplayer.motores import Motor  # noqa: E402
from sistemazero_multiplayer.partida import FimDaPartida, Partida  # noqa: E402


class Personagem:
    def __init__(self):
        self.pose = None


class MotorDeEnsaio(Motor):
    nome = 'ensaio'

    def __init__(self):
        super().__init__()
        self.teclas = set()
        self.apertadas = []
        self.seguido = None

    def conferir_objeto(self, objeto):
        if not isinstance(objeto, Personagem):
            raise TypeError('Escolha um personagem desta execução para participar da partida.')

    def aplicar_pose(self, objeto, pose):
        objeto.pose = (pose['x'], pose['y'])

    def direcao(self):
        return (1 if 'right' in self.teclas else 0) - (1 if 'left' in self.teclas else 0), 0

    def teclas_de_acao(self):
        apertadas, self.apertadas = self.apertadas, []
        return apertadas

    def seguir(self, objeto):
        self.seguido = objeto


class SzNativo(unittest.TestCase):
    def setUp(self):
        self.sala = SalaDeEnsaio()
        self.conexoes = [conectar(self.sala, chave(n)) for n in range(1, 5)]
        self.sala.comando('')
        self.motores = []
        self.partidas = []
        for conexao in self.conexoes:
            inicial = conexao.esperar_primeiro_estado()
            motor = MotorDeEnsaio()
            self.motores.append(motor)
            self.partidas.append(Partida(conexao=conexao, jogo=self.sala.jogo.dados, motor=motor,
                                         inicial=inicial))

    def tearDown(self):
        for partida in self.partidas:
            partida.fechar()
        for conexao in self.conexoes:
            conexao.fechar(avisar=False)
        self.sala.fechar()

    def girar(self, quantas=1):
        for _ in range(quantas):
            for partida in self.partidas:
                partida.ponto_seguro(time.monotonic())
            time.sleep(0.04)

    def test_consultas_e_eventos_como_no_navegador(self):
        sz = self.partidas[0].sz
        comecos = []
        sz.when_started()(lambda: comecos.append(1))
        self.assertEqual(sz.my_player(), self.conexoes[0].vaga)
        self.assertEqual(sz.player_count(), 4)
        self.assertEqual(sz.for_each_player(), (1, 2, 3, 4))
        self.assertTrue(sz.is_connected(3))
        self.assertIsNone(sz.round_result())
        self.assertEqual(sz.shared_value('contador'), 0)
        self.girar(3)
        self.assertEqual(comecos, [1])
        mudou = []
        sz.when_shared_changed('contador')(lambda: mudou.append(sz.shared_value('contador')))
        self.assertIsNone(sz.request_action('marcar', []))
        esperar(lambda: (self.girar(), mudou)[1], mensagem='o evento do valor compartilhado')
        self.assertEqual(mudou, [1])
        # Um registro tardio de when_started ainda recebe o começo, uma vez.
        tardio = []
        sz.when_started()(lambda: tardio.append(1))
        self.girar(2)
        self.assertEqual(tardio, [1])

    def test_mensagens_iguais_as_do_navegador_para_usos_errados(self):
        sz = self.partidas[0].sz
        with self.assertRaisesRegex(ValueError, 'Confira os valores usados neste bloco da partida.'):
            sz.request_action('nao-existe', [])
        with self.assertRaisesRegex(ValueError, 'Confira os valores usados neste bloco da partida.'):
            sz.request_action('move', [5, 0])
        with self.assertRaisesRegex(ValueError, 'Confira os valores usados neste bloco da partida.'):
            sz.shared_value('nao-existe')
        with self.assertRaises(TypeError):
            sz.bind_player(object(), 1)
        async def assincrona():
            return None

        with self.assertRaisesRegex(TypeError, 'Use uma função comum'):
            sz.when_started()(assincrona)

    def test_vinculo_controles_e_poses_confirmadas(self):
        eu = self.partidas[0]
        sz = eu.sz
        objetos = {vaga: Personagem() for vaga in (1, 2, 3, 4)}
        for vaga, objeto in objetos.items():
            sz.bind_player(objeto, vaga)
            self.assertIsNotNone(objeto.pose)
        with self.assertRaisesRegex(ValueError, 'Confira os valores'):
            sz.bind_player(objetos[1], 1)
        outro = next(v for v in objetos if v != eu.vaga)
        with self.assertRaisesRegex(ValueError, 'Confira os valores'):
            sz.use_player_controls(objetos[outro])
        sz.use_player_controls(objetos[eu.vaga])
        sz.follow_player(objetos[eu.vaga])
        self.assertIs(self.motores[0].seguido, objetos[eu.vaga])
        inicio = objetos[eu.vaga].pose
        self.motores[0].teclas.add('right')
        esperar(lambda: (self.girar(), objetos[eu.vaga].pose[0] > inicio[0] + 1)[1],
                mensagem='o personagem andar pela seta')
        self.motores[0].teclas.clear()
        # As outras telas veem o mesmo personagem andar, pela pose confirmada.
        dele = Personagem()
        self.partidas[1].sz.bind_player(dele, eu.vaga)
        esperar(lambda: (self.girar(), dele.pose[0] > inicio[0] + 1)[1], mensagem='a outra tela')

    def test_rodada_recomecada_encerra_a_execucao_com_a_frase(self):
        self.girar(2)
        self.sala.comando('r')
        # A rede pode entregar o encerramento a um cliente antes dos outros.
        for partida in self.partidas:
            with self.assertRaises(FimDaPartida) as fim:
                esperar(lambda: partida.ponto_seguro(time.monotonic()) or False,
                        tempo=5, mensagem='o fim')
            self.assertEqual(fim.exception.motivo, 'recomecou')
            with self.assertRaisesRegex(RuntimeError, 'não está disponível'):
                partida.sz.my_player()


if __name__ == '__main__':
    unittest.main(verbosity=2)
