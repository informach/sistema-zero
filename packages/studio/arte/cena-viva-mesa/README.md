# Os personagens prontos da Cena Viva em 3D

Na mesa 3D, os nove personagens prontos (gato, estrela, peixe, lâmpada, sapo, cachorro, pássaro, robô e foguete) são modelos feitos aqui, no Blender, por código. No palco 2D, os mesmos personagens continuam planos. A troca é automática: os blocos e o projeto guardam só `pronta:<nome>`.

Os desenhos do Pinta continuam planos na mesa, porque são da criança. Uma peça dela em 3D vem do Molda.

| Arquivo | O que faz |
| --- | --- |
| `lib_mesa.py` | Formas, cores, poses, rostos e exportação, comuns aos nove |
| `gato.py`, `estrela.py`, … | Um personagem cada |
| `gerar.sh` | Gera os nove `glb/*.glb` e os módulos do Estúdio |
| `ver.py`, `folha.py` | Fotografam um modelo e montam a folha com todos (`previa.png`) |
| `conferir-na-mesa.ts` | Abre a mesa de verdade no Chromium e fotografa (`previa-na-mesa.png`) |
| `desenhar.py`, `desenhar.sh` | Desenham o modelo em vetor flat 2D, no ângulo da mesa, para os vídeos |

## O que cada modelo leva

- Clipes `parado`, `andar` e `pular`. Quem não anda com patas balança, flutua ou inclina.
- A segunda pose do bloco Trocar pose.
- Os rostos do bloco Carinha: feliz, triste, bravo e surpreso. O rosto muda no próprio personagem. O balão roxo fica para quem não tem esses rostos (peças do Molda e o Zappy).

## Como refazer

Precisa do Python do Blender (`bpy` 5.2). O caminho padrão é `~/blender-venv/Scripts/python.exe`. Use a variável `PY` para trocar.

```bash
sh packages/studio/arte/cena-viva-mesa/gerar.sh
bun x biome check --write packages/studio/src/core/course-models/registry.generated.ts
bun packages/studio/arte/cena-viva-mesa/conferir-na-mesa.ts <pasta das fotos>
```

Se mudou o gato ou a estrela, refaça também os desenhos dos vídeos com `sh packages/studio/arte/cena-viva-mesa/desenhar.sh`. Quem usa os desenhos é [`arte_mesa_3d.py`](../../../../scripts/cursos/estudio/arte_mesa_3d.py).
