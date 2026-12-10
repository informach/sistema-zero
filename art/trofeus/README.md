# Troféus do Sistema Zero

Os oito troféus são a única arte anterior preservada na migração Morada; o Troféu da trilha e o Troféu Foi além (trilhas por faixa, 07/12/2026) foram feitos depois, no mesmo gerador. Os identificadores de conquista não mudam. A estante passa a ser uma peça Morada, com slots próprios.

`items` e `thumbs` são as fontes autorais usadas por `scripts/morada/migrar.ts`, que prepara os arquivos endereçados por conteúdo no armazenamento privado junto das outras peças. Não há cópias nas pastas públicas das comunidades.

O gerador `trofeus.py` usa as primitivas de Blender de `lib_q.py`. Para regerar um troféu com Blender Python: `ROOM_OUT=<pasta de saída> python -c "import trofeus; trofeus.trofeu_primeiro_jogo()"`. Regere a miniatura ao alterar a arte e rode a importação Morada novamente.

Ambiente: o `bpy` do PyPI exige o Python da versão do Blender (o 5.0 usa o 3.11): `uv venv --python 3.11` e `uv pip install bpy`.

Miniatura: `THUMB_OUT=<pasta> python thumb.py <troféu>.glb` (256x256, fundo transparente, a mesma câmera e luz das existentes). Depois de mudar um troféu, regere o catálogo Morada a partir do commit de arte registrado nele (`source.commit` em `packages/core/src/morada/catalog.generated.ts`), com `ARTES_3D_DIR` apontando para uma cópia do artes-3d nesse commit: assim só o troféu muda no catálogo. Os arquivos novos sobem para os buckets privados (`migrar.ts --r2`) antes do deploy do cliente que os referencia.
