# Oficina do Bairro · Orientações para a equipe

Para gravar, abra o [roteiro integrado](../../simuladores/leitura/computacao.md). A [pasta de produção](../../simuladores/README.md) reúne os manifestos com as atividades e as demonstrações que entram antes da prática.

Curso de Computação do Realizador, 18 anos ou mais. Os planos, as falas e as orientações são material de produção. O estudante combina blocos visuais, prevê resultados e corrige programas. Cada aula combina dois vídeos a gravar, conduzidos pela Helena, com o André e a Débora (as versões adultas do Dedé e da Debinha) vivendo as situações e, em dez clipes, dizendo uma frase com a própria voz, e o Zappy em quatro clipes; e um bloco obrigatório de dois momentos. O primeiro momento aplica a ideia do primeiro vídeo e o segundo muda o caso, com a ideia do segundo vídeo; os vídeos ensinam a ideia numa cena da vida adulta e a atividade é a transferência para a Oficina do Bairro. Preservar as pausas de pensar, prever e explicar na gravação. Nenhuma leitura ou resposta oral é obrigatória.

As falas, o Na tela e a retomada de cada momento saem do [gerador](../producao-flat2d/gerador/README.md); o storyboard, o elenco, os cenários, o review e o alinhamento com a BNCC estão em [producao-flat2d](../producao-flat2d/README.md). Editar um roteiro à mão sem mudar o gerador faz a próxima geração desfazer a edição.

## Referências e progressão

O Guia de Perfis Pedagógicos, seção Realizador, considera adultos e EJA com trajetórias diversas. Inicie pela experiência de atendimento, trabalho ou participação comunitária que a pessoa quiser mobilizar. O curso não pressupõe programação, emprego formal nem escolaridade uniforme. Use áudio, demonstração passo a passo e uma tentativa com apoio antes de solicitar autonomia. Aceite explicações por fala, desenho ou texto. Sempre use dados fictícios.

Nas aulas 1 a 5, passe de uma tarefa familiar à definição de regras verificáveis. Nas aulas 6 a 10, altere um fator de cada vez e diferencie evidência de suposição. Nas aulas 11 a 15, retire o apoio gradualmente. Compare alternativas e leve a agenda em HTML para testar outro horário. Para ampliar, adapte o projeto a uma reunião comunitária e justifique outra divisão das vagas.

## Estudo individual ou em grupo

Registre uma previsão, o resultado observado e o motivo de uma mudança. Em dupla, alternem quem monta e quem testa. Na aula 12, configurem um espaço privado autorizado, definam papéis e prazo e registrem uma revisão. Na 13, ensaiem um pedido de apoio sem reproduzir agressões. Na 14, criem um boletim com texto, áudio, fonte, data e créditos. Mostrem a uma pessoa autorizada e façam uma correção. Na 15, negociem outra distribuição, guardem as duas e comparem as esperas. Nenhuma publicação pública é necessária.

Quando não houver grupo, ferramenta ou conexão, ensaie localmente. Registre como pendente a observação de colaboração, negociação ou publicação em ambiente autorizado. A avaliação automática verifica decisões no simulador. Observe a transferência na tarefa autônoma e descreva o apoio usado.

## Importação

Ver [sequência](../nativo/curso.json), [módulos](../nativo/modulos.md), [voz da professora](../vozes/aulas-realizador.elevenlabs.txt), falas nos vídeos do [Zappy](../vozes/zappy-videos.elevenlabs.txt), do [André](../vozes/andre-videos.elevenlabs.txt) e da [Débora](../vozes/debora-videos.elevenlabs.txt) e [textos do Zappy na atividade](../vozes/zappy-atividades.elevenlabs.txt). Cada aula contém dois vídeos planejados, ainda por gravar, e uma prática nativa obrigatória de dois momentos. A avaliação ocorre no servidor e aceita as alternativas previstas em cada roteiro. O curso não altera biblioteca, simulado ou registros de alunos.

### Vinculação curricular no Admin

Use as [referências por aula](../nativo/referencias-bncc.json) após importar os manifestos. Localize a aula pelo slug e confira a lista atual em `GET /members/admin/lessons/:id/curriculum-refs`. Para cada aula nova, grave a lista da chave correspondente no campo `refs` do `PUT` da mesma rota. A operação substitui a lista inteira. Conserve referências pré-existentes em caso de reedição. Releia e confira o mapa do curso. As 26 habilidades vêm das aulas e conservam as posições em que são trabalhadas. Deixe vazia a lista geral de códigos do curso novo, que tem limite de 20 entradas.

[Consultar a matriz curricular e as evidências por aula](BNCC.md).
