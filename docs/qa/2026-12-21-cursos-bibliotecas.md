# Cursos e bibliotecas em staging · 21 de dezembro de 2026

## O que foi verificado

A [leitura autenticada das publicações](https://github.com/informach/sistema-zero/actions/runs/50888651254) usou a conta administrativa de staging na API do Members. Foram lidos os módulos e o documento publicado de cada aula. Dos 27 cursos, todos estavam publicados. As 523 aulas tinham seções, blocos e ao menos uma prática ou avaliação. A conferência encontrou 617 blocos interativos, seis simulados finais de formação e dois blocos de certificado.

| Faixa ou papel | Matemática | Educação Financeira | Computação | Total de aulas |
|---|---:|---:|---:|---:|
| Faísca | 12 | 6 | 9 | 27 |
| Explorador | 18 | 13 | 12 | 43 |
| Construtor | 25 | 13 | 14 | 52 |
| Inventor | 32 | 13 | 15 | 60 |
| Arquiteto | 38 | 14 | 15 | 67 |
| Visionário | 42 | 14 | 15 | 71 |
| Realizador | 68 | 14 | 15 | 97 |
| Responsáveis | 9 | 21 | 22 | 52 |
| Educadores | 11 | 21 | 22 | 54 |
| **Total** | **255** | **129** | **139** | **523** |

O teste administrativo não reproduz as restrições de um aluno, responsável ou professor matriculado. A verificação de acesso por papel foi feita com 60 testes locais do Members. Não se simulou uma sessão pessoal no gateway nem se gravou progresso de terceiros. Os 1.658 blocos de vídeo encontrados apontam para clipes provisórios de dois segundos. Essa contagem representa posições nas aulas. Não há validação dos vídeos definitivos, emissão real de certificados ou teste pedagógico com alunos.

## Entregas na ordem do levantamento

1. **CI de Computação.** [Fontes e links da BNCC](https://github.com/informach/sistema-zero/pull/625) e [formatação dos nove arquivos do Realizador](https://github.com/informach/sistema-zero/pull/648). O Biome passou nos 20.000 arquivos analisados na cópia local parcial, incluindo os arquivos corrigidos. O resultado do CI global do monorepositório deve ser lido na [execução do commit correspondente](https://github.com/informach/sistema-zero/actions/workflows/ci.yml?query=branch%3Astaging).
2. **Aplicativos.** Verificados os serviços de staging e os estilos públicos de Família e Escola após a integração de `e4d547f148`. Após o [deploy do Kids](https://github.com/informach/sistema-zero/actions/runs/50889272922), foram comparados 59 arquivos de jogos, estilos e roteiros, incluindo os três níveis do Realizador. O Kids ficou em `4daaf1698f`. Os serviços Admin e Members mantiveram a versão `5e50a4d6a2`, sem alterações posteriores nos respectivos diretórios de código-fonte até `4849ee4d8d`.
3. **Matemática do Realizador.** As 58 aulas apontadas como pendência pertencem a um curso de 68. A [migração integrada](https://github.com/informach/sistema-zero/pull/630) cobre as 68 aulas com dois momentos em cada prática, 136 no total. [Conferência da publicação](https://github.com/informach/sistema-zero/actions/runs/50869662485).
4. **Certificação.** As [aulas anteriores](https://github.com/informach/sistema-zero/pull/643) mantêm as duas práticas obrigatórias. Em Matemática e Educação Financeira de responsáveis, o certificado fica em seção própria depois do simulado de dez questões. Exige conclusão das etapas anteriores e 70% na avaliação. A [releitura](https://github.com/informach/sistema-zero/actions/runs/50888317298) conferiu as quatro aulas. A carga de uma hora e a ausência de ministrante em staging precisam de validação institucional para produção.
5. **Cinco bibliotecas existentes.** As duas últimas do Construtor e as três do Inventor somam 36 atividades publicadas.
6. **Nove bibliotecas restantes.** Arquiteto, Visionário e Realizador somam 69 atividades, com as três do [Realizador](https://github.com/informach/sistema-zero/pull/645) publicadas [neste lote](https://github.com/informach/sistema-zero/actions/runs/50888899499). As 18 atividades do Realizador trabalham sequência, cálculo e escolha justificada, com três etapas avaliadas por atividade. O teste de navegador percorreu os três níveis nas larguras de 360, 820 e 1.280 pixels.
7. **Trilhas e avaliações.** A [leitura das sete trilhas](https://github.com/informach/sistema-zero/actions/runs/50889198364) verificou os identificadores, a ordem, o estado da publicação e as quantidades na tabela abaixo. A Faísca termina com desafio e as demais faixas com simulado.
8. **Prática financeira para adultos.** São [seis bibliotecas com 12 casos cada](https://github.com/informach/sistema-zero/pull/647), disponíveis dentro das formações com acesso de estudo. [Responsáveis no Família](https://community-staging-66f2.up.railway.app/cursos/educacao-financeira-realizador-responsaveis) e [educadores no Escola](https://escola-staging.up.railway.app/formacao/cursos/educacao-financeira-realizador-educadores) contam com três níveis cada. A leitura dos casos exige o modo de estudo. O texto da resposta fica na página. Só a marca de revisão é salva por conta neste navegador. Ela não confere crédito nem altera a certificação. A verificação de interação dos 72 casos usou Chromium local.
9. **Homologação.** A [conferência de destino](https://github.com/informach/sistema-zero/actions/runs/50889149080) encontrou duas formações docentes no Família e confirmou a ausência de histórico de aprendizagem, emissões ou concessões ativas específicas dos cursos. O [ajuste no Admin](https://github.com/informach/sistema-zero/actions/runs/50889409266) republicou as duas no Escola com os mesmos identificadores de aulas. Os scripts de cadastro passam a explicitar o destino dessas formações.
10. **Currículo.** O [verificador reproduzível](../aulas-interativas-tecnico/qa/conferir-cobertura.py) lê as fontes editoriais e os manifestos. Os limites por competição estão descritos a seguir.

## Computação

| Faixa | Básico | Intermediário | Avançado | Avaliação | Códigos anuais ou do EM nos roteiros e nas práticas | Códigos na avaliação |
|---|---:|---:|---:|---:|---:|---:|
| Faísca | 6 | 6 | 6 | 1 | 18 | 6 |
| Explorador | 6 | 6 | 6 | 1 | 15 | 9 |
| Construtor | 6 | 10 | 10 | 1 | 19 | 9 |
| Inventor | 4 | 6 | 6 | 1 | 21 | 9 |
| Arquiteto | 6 | 10 | 10 | 1 | 21 | 9 |
| Visionário | 8 | 10 | 7 | 1 | 26 | 9 |
| Realizador | 6 | 6 | 6 | 1 | 26 | 9 |
| **Total** | **42** | **54** | **51** | **7** | **146** | **60** |

As 21 bibliotecas reúnem 147 atividades. As sete avaliações são contadas à parte. Os 141 códigos únicos do [anexo da BNCC Computação](../familias-e-escolas/especificacao/bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt) aparecem na união dos roteiros e das bibliotecas, contando as 21 referências de ciclo EF15 e EF69. O código impresso EF05CO011 foi normalizado para EF05CO11. As 146 incidências por faixa contam o Ensino Médio duas vezes, pois Visionário e Realizador usam os mesmos 26 códigos em contextos distintos. Realizador usa essa referência para aprofundamento e EJA. A presença de códigos indica cobertura documental. O desempenho em um simulado isolado não comprova domínio da faixa inteira.

## Educação Financeira e Matemática

- **OLITEF.** Conferidos [regulamento de 2027, itens 6.1 a 6.6](https://upmat-gestao.s3.us-west-2.amazonaws.com/Olitef/2027/Regulamento_da_Olimpiada_OLITEF_2027.pdf), [inventário](../aulas-interativas-tecnico/educacao-financeira/pesquisa/inventario.json), 165 referências de questões, 28 conceitos e 174 vínculos entre conceitos e faixas. Os seis simulados têm 110 itens. Nos Anos Iniciais são 15 questões, 90 minutos e 54 pontos. Nos níveis 1 a 3 são 20 questões, 100 minutos e 74 pontos. A conferência inclui macrotema, ordem, dificuldade, peso e resposta. Faísca tem desafio de seis itens. Para o 2º ano a experiência é preparatória, pois a prova começa no 3º. Falta uma tabela oficial de microtemas por ano para o 3º ao 5º. A progressão fina é uma decisão pedagógica do Sistema Zero.
- **Canguru.** O [programa cumulativo](https://static.wixstatic.com/ugd/7aad12_e4850730edb3462799273e3dcfb75447.pdf) coincide com o arquivo de referência do acervo. Foram conferidos [537 vínculos](../aulas-interativas-tecnico/matematica-olimpica/programa-para-curso.csv) com aulas, prática e avaliação, em 59 grupos acumulados até S. Os percursos incluem 276 questões entre P, E, B, C, J e S, com 24 ou 30 questões e pesos 3, 4 e 5.
- **OBMEP.** O [regulamento](https://www.obmep.org.br/regulamento.htm) orienta a primeira fase com 20 objetivas em 150 minutos e a segunda com seis problemas em 180 minutos. Foram verificados 104 problemas nos percursos das faixas, incluindo a retomada no Realizador. Há etapas numéricas e de justificativa. A rubrica de correção de texto requer julgamento humano.
- **Mirim.** Conferidos os dois níveis e as duas fases, 60 questões. O [item 12.5 do regulamento de 2026](https://olimpiadamirim.obmep.org.br/static/media/regulamento.8e507e85.pdf) exige cinco opções na segunda fase. A [versão 3 da Mirim 2](https://github.com/informach/sistema-zero/pull/650) mantém as figuras, enunciados e resultados dos 15 itens e inclui feedback por alternativa. A [publicação em staging](https://github.com/informach/sistema-zero/actions/runs/50892140827) confirmou a revisão ativa e o estado da biblioteca.

A [conferência matemática](../aulas-interativas-tecnico/matematica-olimpica/pesquisa/verificacao-editorial.json) inclui 2.169 práticas, das quais 1.618 são fechadas e 551 abertas. Nos 25 percursos vigentes, foram comparados enunciados e gabaritos de 476 questões, incluindo 36 questões próprias do Realizador. O recálculo independente de 288 itens do acervo inicial tem escopo diferente. Os tempos são parâmetros de referência. O player pedagógico pode permitir pausas e leitura assistida. A elegibilidade para cada prova depende da escolaridade e do regulamento. Para Matemática e Educação Financeira, a conferência trata dos programas e formatos das olimpíadas. A comparação integral de códigos da BNCC foi feita para o complemento de Computação.

O guia de estudo da [Matemática Olímpica](../aulas-interativas-tecnico/matematica-olimpica/pesquisa/estudo-do-acervo.md) registra as fontes disponíveis e as apostilas inacessíveis. A [pesquisa financeira](../aulas-interativas-tecnico/educacao-financeira/orientacoes/01-Estudo-das-fontes.md) distingue o que veio do regulamento, dos cadernos e das escolhas pedagógicas.

## Verificação técnica

O conjunto editorial passou em 206 testes de importação, validação de conteúdo, certificados e formações. A suíte de Computação do Kids passou em 101 testes. Os aplicativos Kids, Família e Escola passaram na verificação de tipos dirigida aos arquivos afetados. Os endereços de estudo de Família e Escola encaminharam a visita sem sessão à página de login.

## Registro da conferência autenticada

Na [releitura final de staging](https://github.com/informach/sistema-zero/actions/runs/50892222980), a API devolveu todas as aulas previstas para o aplicativo correto. As seções referenciavam blocos existentes e nenhum bloco ficou fora das seções. As seis avaliações finais tinham dez questões, critério de aprovação em 70% e conclusão vinculada ao quiz. A tabela registra contagens da publicação observada. As duas formações de Computação para adultos não usam blocos de vídeo.

| Curso | Aplicativo | Aulas | Práticas | Simulados | Certificados configurados | Vídeos provisórios |
|---|---|---:|---:|---:|---:|---:|
| `matematica-olimpica-faisca` | Kids | 12 | 12 | 0 | 0 | 24 |
| `matematica-olimpica-explorador` | Kids | 18 | 18 | 0 | 0 | 101 |
| `matematica-olimpica-construtor` | Kids | 25 | 25 | 0 | 0 | 125 |
| `matematica-olimpica-inventor` | Kids | 32 | 32 | 0 | 0 | 154 |
| `matematica-olimpica-arquiteto` | Kids | 38 | 38 | 0 | 0 | 186 |
| `matematica-olimpica-visionario` | Kids | 42 | 42 | 0 | 0 | 199 |
| `matematica-olimpica-realizador` | Kids | 68 | 68 | 0 | 0 | 371 |
| `educacao-financeira-faisca` | Kids | 6 | 6 | 0 | 0 | 12 |
| `educacao-financeira-explorador` | Kids | 13 | 13 | 0 | 0 | 26 |
| `educacao-financeira-construtor` | Kids | 13 | 13 | 0 | 0 | 26 |
| `educacao-financeira-inventor` | Kids | 13 | 13 | 0 | 0 | 26 |
| `educacao-financeira-arquiteto` | Kids | 14 | 14 | 0 | 0 | 28 |
| `educacao-financeira-visionario` | Kids | 14 | 14 | 0 | 0 | 28 |
| `educacao-financeira-realizador` | Kids | 14 | 14 | 0 | 0 | 28 |
| `computacao-faisca` | Kids | 9 | 9 | 0 | 0 | 18 |
| `computacao-explorador` | Kids | 12 | 12 | 0 | 0 | 24 |
| `computacao-construtor` | Kids | 14 | 14 | 0 | 0 | 28 |
| `computacao-inventor` | Kids | 15 | 15 | 0 | 0 | 30 |
| `computacao-arquiteto` | Kids | 15 | 15 | 0 | 0 | 30 |
| `computacao-visionario` | Kids | 15 | 15 | 0 | 0 | 30 |
| `computacao-realizador` | Kids | 15 | 15 | 0 | 0 | 30 |
| `apoiar-a-preparacao-matematica` | Família | 9 | 16 | 1 | 1 | 24 |
| `ensinar-matematica-olimpica` | Escola | 11 | 20 | 1 | 0 | 30 |
| `educacao-financeira-realizador-responsaveis` | Família | 21 | 40 | 1 | 1 | 40 |
| `computacao-realizador-responsaveis` | Família | 22 | 42 | 1 | 0 | 0 |
| `educacao-financeira-realizador-educadores` | Escola | 21 | 40 | 1 | 0 | 40 |
| `computacao-realizador-educadores` | Escola | 22 | 42 | 1 | 0 | 0 |
| **Total** | | **523** | **617** | **6** | **2** | **1.658** |

## Reprodução local

Na raiz do repositório com as dependências instaladas, execute os comandos abaixo. Eles não publicam conteúdo.

```sh
python3 docs/aulas-interativas-tecnico/qa/conferir-cobertura.py
bun docs/aulas-interativas/construtor/matematica-olimpica/simulados/gerar-simulados-construtor.ts --check
bun docs/aulas-interativas-tecnico/educacao-financeira/_producao/bibliotecas-adultas.ts --check
bun test docs/aulas-interativas-tecnico/avaliacoes-adultas/*.test.ts docs/aulas-interativas-tecnico/computacao-adultos/formacoes.test.ts docs/aulas-interativas-tecnico/qa/curso-para-pais.test.ts docs/aulas-interativas-tecnico/qa/matematica-olimpica.test.ts
(cd packages/community-kids && bun test ./tests/computacao*.test.ts)
(cd packages/member-shell && bun test ./tests/aulas-*.test.ts ./tests/*-simulado.test.ts ./tests/pratica-financeira.test.ts)
```
