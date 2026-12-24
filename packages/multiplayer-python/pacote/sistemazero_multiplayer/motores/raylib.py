"""Raylib (o pacote raylib do pip, o raylib-python-cffi que o Estúdio segue).

- O ponto seguro roda em `end_drawing()`: antes de o quadro ir para a tela, a camada da partida é
  desenhada por cima (e, no 3D, as entidades entram no `begin_mode_3d` da câmera do jogo).
- O personagem ligado é o struct de verdade do jogo: `Vector2`/`Rectangle` no 2D e `Vector3` no 3D.
- `sz.follow_player` no 3D move a câmera do jogo junto com o personagem.
- Os ganchos entram no módulo `pyray` ANTES do programa rodar, então valem também para quem faz
  `from pyray import *`.
"""
import pyray

from . import TECLAS_DE_MOVIMENTO, Motor, cor_rgb

_TECLAS = {
    'left': pyray.KeyboardKey.KEY_LEFT, 'right': pyray.KeyboardKey.KEY_RIGHT,
    'up': pyray.KeyboardKey.KEY_UP, 'down': pyray.KeyboardKey.KEY_DOWN,
    'a': pyray.KeyboardKey.KEY_A, 'd': pyray.KeyboardKey.KEY_D,
    'w': pyray.KeyboardKey.KEY_W, 's': pyray.KeyboardKey.KEY_S,
}
_ACOES = {' ': pyray.KeyboardKey.KEY_SPACE, 'e': pyray.KeyboardKey.KEY_E}
_TIPOS_2D = ('struct Vector2', 'struct Rectangle')
_TIPOS_3D = ('struct Vector3',)


def _tipo(objeto):
    try:
        return pyray.ffi.typeof(objeto).cname
    except TypeError:
        return None


class MotorRaylib(Motor):
    def __init__(self, dimensao):
        super().__init__()
        self.dimensao = dimensao
        self.nome = f'python-raylib-{dimensao}'
        self._originais = {}
        self._camera = None
        self._antes_da_camera = None

    def instalar(self, partida):
        super().instalar(partida)
        for nome, gancho in (('end_drawing', self._end_drawing), ('begin_mode_3d', self._begin_mode_3d),
                             ('end_mode_3d', self._end_mode_3d)):
            self._originais[nome] = getattr(pyray, nome)
            setattr(pyray, nome, gancho)

    def encerrar(self):
        for nome, original in self._originais.items():
            setattr(pyray, nome, original)
        self._originais = {}

    def _end_drawing(self):
        self.rodar_ponto_seguro()
        self._desenhar_2d()
        return self._originais['end_drawing']()

    def _begin_mode_3d(self, camera):
        self._camera = camera
        pose = self.partida.pose_seguida() if self.dimensao == '3d' else None
        if pose is not None:
            # Segue o personagem: a câmera anda junto, mantendo a distância que o jogo escolheu.
            dx = pose['x'] - camera.target.x
            dy = pose['y'] - camera.target.y
            dz = pose['z'] - camera.target.z
            camera.target.x, camera.target.y, camera.target.z = pose['x'], pose['y'], pose['z']
            camera.position.x += dx
            camera.position.y += dy
            camera.position.z += dz
        return self._originais['begin_mode_3d'](camera)

    def _end_mode_3d(self):
        if self.dimensao == '3d':
            self._desenhar_3d()
        return self._originais['end_mode_3d']()

    # ---------------------------------------------------------------- objetos
    def conferir_objeto(self, objeto):
        tipos = _TIPOS_3D if self.dimensao == '3d' else _TIPOS_2D
        if _tipo(objeto) not in tipos:
            raise TypeError('Escolha um Vector3 desta execução para participar da partida.'
                            if self.dimensao == '3d' else
                            'Escolha um Vector2 ou um Rectangle desta execução para participar da partida.')

    def aplicar_pose(self, objeto, pose):
        if self.dimensao == '3d':
            objeto.x, objeto.y, objeto.z = pose['x'], pose['y'], pose['z']
            return
        largura, altura = pyray.get_screen_width(), pyray.get_screen_height()
        x, y = largura / 2 + pose['x'], altura / 2 + pose['y']
        if _tipo(objeto) == 'struct Rectangle':
            objeto.x, objeto.y = x - objeto.width / 2, y - objeto.height / 2
        else:
            objeto.x, objeto.y = x, y

    def direcao(self):
        x = y = 0
        for nome, tecla in _TECLAS.items():
            if pyray.is_key_down(tecla):
                x += TECLAS_DE_MOVIMENTO[nome][0]
                y += TECLAS_DE_MOVIMENTO[nome][1]
        return x, y

    def teclas_de_acao(self):
        return [nome for nome, tecla in _ACOES.items() if pyray.is_key_pressed(tecla)]

    # ----------------------------------------------------------------- camada
    def _cor(self, texto):
        r, g, b = cor_rgb(texto)
        return pyray.Color(r, g, b, 255)

    def _desenhar_2d(self):
        if self.dimensao == '2d':
            largura, altura = pyray.get_screen_width(), pyray.get_screen_height()
            escala = self.partida.apresentacao['unitsPerKernelUnit']
            for item in self.partida.camada():
                x = largura / 2 + item['pose']['x']
                y = altura / 2 + item['pose']['y']
                forma = item['forma'] or {'shape': 'circle', 'halfWidth': 0.5, 'halfHeight': 0.5}
                meia_l, meia_a = forma['halfWidth'] * escala, forma['halfHeight'] * escala
                cor = self._cor(item['cor'])
                if forma['shape'] == 'box':
                    pyray.draw_rectangle(int(x - meia_l), int(y - meia_a), int(meia_l * 2),
                                         int(meia_a * 2), cor)
                else:
                    pyray.draw_circle(int(x), int(y), max(2.0, meia_l), cor)
                if item['propria']:
                    pyray.draw_circle_lines(int(x), int(y), max(4.0, max(meia_l, meia_a) + 4),
                                            pyray.Color(250, 204, 21, 255))
        letreiro = self.partida.letreiro()
        pyray.draw_rectangle(4, 4, pyray.measure_text(letreiro, 18) + 8, 24, pyray.Color(17, 24, 39, 220))
        pyray.draw_text(letreiro, 8, 8, 18, pyray.Color(255, 255, 255, 255))

    def _desenhar_3d(self):
        escala = self.partida.apresentacao['unitsPerKernelUnit']
        for item in self.partida.camada():
            posicao = pyray.Vector3(item['pose']['x'], item['pose']['y'], item['pose']['z'])
            forma = item['forma'] or {'shape': 'circle', 'halfWidth': 0.5, 'halfHeight': 0.5}
            cor = self._cor(item['cor'])
            if forma['shape'] == 'box':
                pyray.draw_cube(posicao, forma['halfWidth'] * 2 * escala, forma['halfHeight'] * 2 * escala,
                                forma['halfWidth'] * 2 * escala, cor)
            else:
                pyray.draw_sphere(posicao, forma['halfWidth'] * escala, cor)
