# Verificações · 22/12/2026

Entrega local, sem commit, sem alteração de cursos, aplicativos ou do acervo original.

## Conferido

- **Família contra o acervo.** Os 12 desenhos foram comparados com `dede-fala.webp`, `debinha-fala.webp`, `familia-helena-julio-kids.webp`, `personagens-adolescentes.png`, `personagens-adultos.png` e a prancha de evolução da Matemática. Cabelo e óculos seguem essas imagens; a roupa varia por idade, sexo e função, com a cor-assinatura de cada um. Helena e Débora se distinguem lado a lado.
- **SVG.** As 13 fontes, incluindo Vivi, têm só geometria (sem `image`, `script` ou `foreignObject`), IDs únicos, dez poses de boca e duas máscaras de pálpebra por personagem.
- **EdiSVG.** Os 13 projetos foram regerados por `preparar-edisvg.ts` com o importador do Informach Apps (`7601ef8f`): importados, validados, serializados e com prévia pelo renderer. Relatório: `art/aulas/flat-2d/importacao-edisvg.json`.
- **Pilotos.** As falas dos três storyboards são as dos roteiros; as do piloto 3 são lidas do arquivo do roteiro pelo gerador. Há três pilotos locais, com duas partes do Faísca e as aberturas do Arquiteto e de Pais. A prova técnica de Vivi usa 3,23 segundos da prévia de ViviPro no ElevenLabs, com ajuste manual do tempo da segunda frase. O controle interativo de poses é silencioso.
- **Demonstração.** As três abas foram capturadas em 0; 2; 4,6; 7 e 11,9 s. Nenhuma cena entrega a resposta: os lugares vazios da fila continuam vazios, o suporte fica com “?” e o papel mostra a estratégia. O Zappy não cobre conteúdo.
- **Página.** Sem IDs duplicados, sem links ou âncoras quebrados, sem erros no console. Sem rolagem horizontal em 390 e 1440 px.
- **Código citado.** `scripts/cursos/lib/edisvg.ts`, `apps/edisvg/src/shared/rig.ts`, `packages/edi-motion/src/rig`, `pipelineEngine.ts`, `narration.ts`, `linkRender.ts`, `presenterFraming.ts`, `preparar-pastas.py` e `editar-parte.sh` existem nos checkouts.
- **Vídeos de referência.** As somas de `metodo.json` fecham em 567 + 352 = 919 quadros; os 11 trechos de 8 s estão em `evidencias/`. O inventário com os hashes dos originais é o de `videos.json`.

## Fica para os pilotos

Poses de palma e mãos ao alto, expressões, vistas de três quartos, Júlio, Debinha e Dedé, a tabela de bocas no EdiSVG, o áudio no arquivo exportado, a entrada neutra no EdiAula e o teste da equipe pedagógica. A ordem está no capítulo 17.
