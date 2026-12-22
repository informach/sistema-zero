# A família em flat 2D

Elenco da [proposta de aulas animadas](../../../docs/propostas/aulas-animadas-2026-12-21/index.html#familia): Helena, Júlio, Dedé e Debinha crianças, os pares Inventor 11–12, Arquiteto 13–14 e Visionário 15–17, André e Débora adultos, e o Zappy oficial. Todas as vistas são frontais. [Catálogo](prototipos.json) · [Comparação com o acervo](../../../docs/propostas/aulas-animadas-2026-12-21/revisao-visual.html) · [Laboratório de atuação](../../../docs/propostas/aulas-animadas-2026-12-21/index.html#rig).

Rosto, cabelo e óculos vêm do acervo (`art/aulas/catalogo.json`). A roupa acompanha idade, sexo e função, com uma cor-assinatura: azul-marinho e tênis vermelho na linha de Dedé, rosa na de Debinha, azul-marinho nos professores. O guarda-roupa de cada personagem está no `WARDROBE` de `desenho-personagens.py` e em `prototipos.json`.

Os grupos separam cabeça, cabelo de trás, pescoço, olhos, pupilas, pálpebras, sobrancelhas, óculos, bocas e membros. Os braços repousam com o cotovelo levemente dobrado; as pernas acompanham a largura da cintura. As mãos têm repouso, apresentar e apontar, com o lado anatômico registrado. As dez bocas são poses gráficas, ligadas à fala pela tabela de poses da proposta. O Zappy é a arte oficial, exportada pelo renderer do EdiSVG, com [proveniência](zappy-oficial.proveniencia.json).

- [edisvg/](edisvg): 12 projetos EdiSVG com prévia, gerados por `preparar-edisvg.ts` ([relatório](importacao-edisvg.json)).
- [ilustracoes/](ilustracoes): cinco cenários e objetos SVG ([índice](ilustracoes.json)).

Para reproduzir, na raiz: `python art/aulas/flat-2d/gerar-prototipos.py` e `bun art/aulas/flat-2d/preparar-edisvg.ts`. O desenho está em `desenho-personagens.py`.
