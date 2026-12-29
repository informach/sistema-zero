# A família em flat 2D

Elenco da [proposta de aulas animadas](../../../docs/propostas/aulas-animadas-2026-12-21/index.html#familia): Helena, Júlio, Dedé e Debinha crianças, os pares Inventor 11–12, Arquiteto 13–14 e Visionário 15–17, André e Débora adultos, e o Zappy oficial. Todas as vistas são frontais. [Catálogo](prototipos.json) · [Comparação com o acervo](../../../docs/propostas/aulas-animadas-2026-12-21/revisao-visual.html) · [Laboratório de atuação](../../../docs/propostas/aulas-animadas-2026-12-21/index.html#rig).

**Participação especial** — [Vivianne Lima, a Vivi](prototipos/vivi.svg), psicóloga convidada, conduz o treinamento para pais de crianças autistas. Use o identificador `vivi` no elenco e como locutora quando for ela quem conduz o trecho. [Comparar com a referência](../../../docs/propostas/aulas-animadas-2026-12-21/revisao-visual.html?personagem=vivi#comparar) · [Testar a atuação](../../../docs/propostas/aulas-animadas-2026-12-21/index.html?personagem=vivi#rig) · [Projeto EdiSVG](edisvg/vivi.edisvg). A referência foi fornecida pela equipe e fica fora dos arquivos vetoriais. A voz associada no Estúdio é ViviPro (ElevenLabs).

Na família, rosto, cabelo e óculos vêm do acervo (`art/aulas/catalogo.json`). Helena usa casaco leve ocre com forro coral, blusa creme, calça ajustada verde-petróleo e pingente dourado. Júlio veste sobrecamisa cinza e camiseta azul-marinho. A versão atual de Dedé nos cursos de pais é a Inventor (12 anos). Debinha tem 8 e usa a versão criança. As outras idades continuam disponíveis para situações por faixa. O guarda-roupa de cada personagem está no `WARDROBE` de `desenho-personagens.py` e em `prototipos.json`.

Os grupos separam cabeça, cabelo de trás, pescoço, olhos, pupilas, pálpebras, sobrancelhas, óculos, bocas e membros. Os braços repousam com o cotovelo levemente dobrado; as pernas acompanham a largura da cintura. As mãos têm repouso, apresentar e apontar, com o lado anatômico registrado. As dez bocas são poses gráficas, ligadas à fala pela tabela de poses da proposta. O Zappy é a arte oficial, exportada pelo renderer do EdiSVG, com [proveniência](zappy-oficial.proveniencia.json).

- [edisvg/](edisvg): 13 projetos EdiSVG com prévia, gerados por `preparar-edisvg.ts` ([relatório](importacao-edisvg.json)).
- [ilustracoes/](ilustracoes): cinco cenários e objetos SVG ([índice](ilustracoes.json)).

A mão em repouso e o apontar têm desenhos independentes das poses de palma frontal e de perfil. A cor da manga cobre toda a articulação. Na palma, os braços compensam a largura dos ombros para manter os punhos na mesma altura. O mesmo perfil se mantém na aproximação, no contato e na saída. As mãos se encontram com os dedos verticais e uma linha contínua até a base das palmas, conservando as proporções do personagem. Ver [direção para produção](../../../scripts/cursos/estudio/README.md).

Para reproduzir, na raiz, execute `python art/aulas/flat-2d/gerar-prototipos.py` e `bun art/aulas/flat-2d/preparar-edisvg.ts`. O desenho está em `desenho-personagens.py`.
