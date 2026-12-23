"""Regressão da sincronização sem gravações nem créditos de síntese."""

import tempfile
import unittest
from unittest.mock import patch

import numpy as np

import trocar_imagem as troca


class EfeitosDaPausa(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        self.fala = np.random.default_rng(23).normal(0, .04, (2 * troca.HZ, 2)).astype('f')
        self.novo = self.fala.copy()
        self.novo[60000:62400] += .1

    def misturar(self, edicao, novo, quadro=0):
        with patch.object(troca, 'som', side_effect=lambda amostras: amostras):
            caminho = troca.efeitos_novos(edicao, self.fala, novo, quadro, self.pasta.name)
        return np.fromfile(caminho, np.float32).reshape(-1, 2) if caminho else None

    def test_inicio_sem_vinheta_e_com_vinheta(self):
        for quadro, atraso in [(0, 0), (1, 120), (12, -480)]:
            with self.subTest(quadro=quadro):
                inicio = quadro * troca.HZ // troca.FPS + atraso
                edicao = np.pad(.75 * self.fala, ((inicio, 0), (0, 0)))
                esperado = np.pad(.75 * self.novo, ((inicio, 0), (0, 0)))
                np.testing.assert_allclose(self.misturar(edicao, self.novo, quadro), esperado, atol=1e-6)

    def test_sem_efeito_preserva_faixa_original(self):
        self.assertIsNone(self.misturar(self.fala, self.fala))

    def test_recusa_efeito_cortado(self):
        with self.assertRaisesRegex(SystemExit, 'ultrapassa'):
            self.misturar(self.fala[:61000], self.novo)

    def test_recusa_silencio_sem_referencia(self):
        self.fala.fill(0)
        with self.assertRaisesRegex(SystemExit, 'sincronizar'):
            self.misturar(self.fala, self.novo)


if __name__ == '__main__':
    unittest.main()
