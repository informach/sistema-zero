# Estação Aberta · Orientações para a equipe

[Revisão das 67 aulas](../../REVISAO.md) · [Produção com os laboratórios integrados](../../simuladores/README.md)

Curso de Computação do Arquiteto, 13 e 14 anos. Os planos, as falas e as orientações são material de produção. O estudante monta planos com opções, prevê resultados, testa e corrige. Cada aula combina dois vídeos a gravar, conduzidos pela Helena, com Dedé e Debinha na versão Arquiteto atuando sem voz, e um bloco obrigatório de dois momentos. O primeiro momento aplica a ideia do primeiro vídeo e o segundo muda o caso, com a ideia do segundo vídeo; os vídeos ensinam a ideia noutro objeto e a atividade é a transferência. Preservar as pausas de apontar, prever e explicar na gravação. Nenhuma leitura ou resposta oral é obrigatória.

As falas, o Na tela e a retomada de cada momento saem do [gerador](../producao-flat2d/gerador/README.md); o storyboard, o elenco, os cenários e o review estão em [producao-flat2d](../producao-flat2d/README.md). Editar um roteiro à mão sem mudar o gerador faz a próxima geração desfazer a edição.

## Referências e progressão

O Guia de Perfis Pedagógicos do Arquiteto (13 e 14 anos) orienta a criação de projetos com autonomia crescente. Combinar blocos, explicar decisões, testar hipóteses e revisar um programa com um colega são ações centrais. Apresentar o conceito antes do nome técnico. Alternar os papéis de planejar e testar. As falas são opcionais e admitem releitura. Evitar pressão de tempo, código textual obrigatório e avaliação pela habilidade de digitar.

## Experiências e acompanhamento

Começar por uma situação familiar e revisar a regra em outro caso. Oferecer vocabulário, permitir explicação oral e preservar privacidade. Nas aulas 8 a 12, trabalhar com mensagens e permissões simuladas. Na aula 13, apoiar uma investigação de indicadores públicos do município ou estado. No projeto final, registrar uma previsão, uma tentativa que falhou e uma revisão, em texto, diagrama ou fala. O jogo pode ser baixado e testado sem publicação pública.

## Importação

Ver [sequência](../nativo/curso.json), [módulos](../nativo/modulos.md), [voz da professora](../vozes/aulas-arquiteto.elevenlabs.txt) e [textos do Zappy na atividade](../vozes/zappy-atividades.elevenlabs.txt). Cada aula contém dois vídeos planejados, ainda por gravar, e uma prática nativa obrigatória de dois momentos. A avaliação ocorre no servidor e aceita as alternativas previstas em cada roteiro. O curso não altera biblioteca, simulado ou registros de alunos.

[Consultar a matriz curricular e as evidências por aula](BNCC.md).

### Vinculação curricular no Admin

Use as [referências por aula](../nativo/referencias-bncc.json) após importar os manifestos. Localize a aula pelo slug e confira a lista atual em `GET /members/admin/lessons/:id/curriculum-refs`. Para cada aula nova, grave a lista da chave correspondente no campo `refs` do `PUT` da mesma rota. A operação substitui a lista inteira. Conserve referências pré-existentes em caso de reedição. Releia e confira o mapa do curso. As 21 habilidades vêm das aulas e conservam as posições em que são trabalhadas. Deixe vazia a lista geral de códigos do curso novo, que tem limite de 20 entradas.
