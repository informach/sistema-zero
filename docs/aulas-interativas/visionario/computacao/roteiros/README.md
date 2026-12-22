# Pulso Verde · Orientações para a equipe

Curso de Computação do Visionário, 15 a 17 anos. Os planos, as falas e as orientações são material de produção. O estudante monta planos com opções, prevê resultados, testa e corrige. Cada aula combina dois vídeos a gravar, conduzidos pela Helena, com Dedé e Debinha na versão Visionário atuando sem voz e o Zappy como contraponto em oito clipes, e um bloco obrigatório de dois momentos. O primeiro momento aplica a ideia do primeiro vídeo e o segundo muda o caso, com a ideia do segundo vídeo; os vídeos ensinam a ideia noutro objeto da vida de quem tem 15 a 17 anos e a atividade é a transferência para a horta. Preservar as pausas de apontar, prever e explicar na gravação. Nenhuma leitura ou resposta oral é obrigatória.

As falas, o Na tela e a retomada de cada momento saem do [gerador](../producao-flat2d/gerador/README.md); o storyboard, o elenco, os cenários, o review e o alinhamento com a BNCC estão em [producao-flat2d](../producao-flat2d/README.md). Editar um roteiro à mão sem mudar o gerador faz a próxima geração desfazer a edição.

## Referências e progressão

O Guia de Perfis Pedagógicos, seção Visionário, orienta projetos pequenos com um público definido, entrada para iniciantes e possibilidade de aprofundamento. Trate cada demonstração como um exemplo de uso. Pause para explicar os termos e permita registro por fala, diagrama ou texto. Os dados são simulados.

## Roteiro da dupla

Uma pessoa constrói e outra testa. Invertam os papéis a cada rodada. Guardem uma decisão inicial, a evidência que motivou a mudança e a limitação que permaneceu. Para começar, alterem uma opção e acompanhem o efeito. Para aprofundar, escolham um terceiro cenário, prevejam o resultado e o confiram no painel exportado.

Na aula 12, construam um espaço de colaboração privado com a ferramenta autorizada pela escola. Na 13, combinem uma descrição do gráfico com narração, transcrição e créditos. Na 14, apresentem uma primeira proposta e negociem uma mudança. Na 15, identifiquem o que a dupla criou e o que reutilizou. Testem e compartilhem a versão revisada no espaço combinado. Sem acesso a esse espaço, ensaiem localmente e registrem que a publicação ainda precisa de acompanhamento. As escolhas automáticas não comprovam por si sós a colaboração, a negociação ou a publicação.

## Importação

Ver [sequência](../nativo/curso.json), [módulos](../nativo/modulos.md), [voz da professora](../vozes/aulas-visionario.elevenlabs.txt), [falas do Zappy nos vídeos](../vozes/zappy-videos.elevenlabs.txt) e [textos do Zappy na atividade](../vozes/zappy-atividades.elevenlabs.txt). Cada aula contém dois vídeos planejados, ainda por gravar, e uma prática nativa obrigatória de dois momentos. A avaliação ocorre no servidor e aceita as alternativas previstas em cada roteiro. O curso não altera biblioteca, simulado ou registros de alunos.

### Vinculação curricular no Admin

Use as [referências por aula](../nativo/referencias-bncc.json) após importar os manifestos. Localize a aula pelo slug e confira a lista atual em `GET /members/admin/lessons/:id/curriculum-refs`. Para cada aula nova, grave a lista da chave correspondente no campo `refs` do `PUT` da mesma rota. A operação substitui a lista inteira. Conserve referências pré-existentes em caso de reedição. Releia e confira o mapa do curso. As 26 habilidades vêm das aulas e conservam as posições em que são trabalhadas. Deixe vazia a lista geral de códigos do curso novo, que tem limite de 20 entradas.

[Consultar a matriz curricular e as evidências por aula](BNCC.md).
