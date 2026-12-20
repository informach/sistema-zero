# Missão Aurora · Orientações para a equipe

Curso de Computação do Inventor, 11 e 12 anos. Os planos, as falas e as orientações são material de produção. O estudante combina blocos visuais, prevê resultados e corrige programas. Cada aula combina dois vídeos curtos a gravar com um bloco obrigatório de dois momentos. O primeiro retoma o exemplo e o segundo muda o caso. Preservar os tempos de apontar, prever e experimentar na gravação. Nenhuma leitura ou resposta oral é obrigatória.

## Referências e progressão

O Guia de Perfis Pedagógicos do Inventor (11 e 12 anos), orienta a criação de projetos com autonomia crescente. Combinar blocos, explicar decisões, testar hipóteses e revisar um programa com um colega são ações centrais. Apresentar o conceito antes do nome técnico. Alternar os papéis de planejar e testar. As falas são opcionais e admitem releitura. Evitar pressão de tempo, código textual obrigatório e avaliação pela habilidade de digitar.

## Experiências e acompanhamento

Usar a primeira experiência para experimentar a representação e a segunda para mudar uma condição ou depurar. Aceitar caminhos diferentes no mapa e comparar as duas formas de reutilizar o módulo. Na aula 9, praticar a recuperação de arquivos também no dispositivo. Na aula 11, debater apenas situações fictícias. Ao concluir, outra dupla joga a corrida e sugere uma revisão do manual. A publicação é simulada. A escola orienta o compartilhamento real em espaço autorizado, sem dados pessoais.

## Importação

Ver [sequência](../nativo/curso.json), [módulos](../nativo/modulos.md) e [falas](../vozes/aulas-inventor.elevenlabs.txt). Cada aula contém dois vídeos planejados, ainda por gravar, e uma prática nativa obrigatória de dois momentos. A avaliação ocorre no servidor e aceita as alternativas previstas em cada roteiro. O curso não altera biblioteca, simulado ou registros de alunos.

[Consultar a matriz curricular e as evidências por aula](BNCC.md).

### Vinculação curricular no Admin

Use as [referências por aula](../nativo/referencias-bncc.json) após importar os manifestos. Localize a aula pelo slug e confira a lista atual em `GET /members/admin/lessons/:id/curriculum-refs`. Para cada aula nova, grave a lista da chave correspondente no campo `refs` do `PUT` da mesma rota. A operação substitui a lista inteira. Conserve referências pré-existentes em caso de reedição. Releia e confira o mapa do curso. As 21 habilidades vêm das aulas e conservam as posições em que são trabalhadas. Deixe vazia a lista geral de códigos do curso novo, que tem limite de 20 entradas.
