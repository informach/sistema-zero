# Dificuldade dentro da faixa e revisão do acervo

O primeiro recorte da proposta, em 09/12/2026, foi **Padrões de repetição · Explorador (7–8)**.
A solicitação posterior ampliou a revisão para todo o acervo. As quatro entradas abaixo integram
agora as **896 classificações com revisão editorial**, descritas em
[CLASSIFICACAO-COMPLETA.md](CLASSIFICACAO-COMPLETA.md). `status: reviewed` significa leitura e
análise do conteúdo. Não houve validação com aprendizes, e testes de software não produzem esse
resultado. Este documento conserva a régua e os exemplos que fundamentaram a proposta.

## Dimensões diferentes

| Campo | O que organiza | O que não permite concluir |
| --- | --- | --- |
| Faixa | Oferta, linguagem, contexto e mediação de referência | Capacidade garantida pela idade |
| Dificuldade na faixa e no tema | Relações e decisões exigidas pelo recurso | Nível global da criança |
| `record.levels` | Referência curricular de 0 a 12; 10–12 correspondem aos anos do Ensino Médio | Básico, intermediário ou avançado |
| Pré-requisitos | Conhecimentos a observar, ensinar ou apoiar | Incapacidade ou bloqueio permanente |
| Apoios | Condições para perceber, comunicar, operar e aprender | Redução automática do desafio ou do mérito |
| Realização | O que foi feito, em qual situação e com quais ajudas | Domínio geral pela conclusão da atividade |

O mesmo conteúdo pode receber uma classificação para cada faixa em que for proposto. Um curso
pode abranger um intervalo de dificuldade: a atividade final opcional não redefine todas as aulas.
A classificação pertence ao conteúdo, não ao perfil do estudante. Ela não concede ferramentas,
licença, publicação, acesso à IA nem conclusão de uma trilha.

Ausência de classificação continua sendo **pendência de revisão**. Não se atribui básico por
padrão, por ano escolar, pelo título ou pela posição do item no acervo.

## Régua editorial, versão 1

| Dificuldade | Demanda que fundamenta a classificação |
| --- | --- |
| Básico | Reconhecer ou usar uma relação central explícita; fazer uma escolha, previsão ou alteração delimitada. |
| Intermediário | Relacionar conhecimentos apresentados; variar uma condição; prever, testar e ajustar uma decisão. |
| Avançado | Escolher ou combinar estratégias sob nova restrição significativa; explicar, comparar e revisar com evidência. |

Mais tempo, texto, exercícios, cliques ou objetos não tornam uma tarefa avançada. Laboratório,
3D e código textual também não definem dificuldade. O apoio para ler ou usar o aparelho continua
disponível em todos os níveis. Ajuda instrucional que indica a solução e apoio de acesso devem
ser registrados separadamente.

Os descritores institucionais “Ainda não observado”, “Com modelo ou colaboração”, “Com pista
durante a tarefa” e “Com autonomia nesta situação” descrevem uma realização. Não devem ser
convertidos nos três níveis de dificuldade.

## Os quatro recursos examinados

| Recurso e identidade portátil | Proposta | Evidência no conteúdo e justificativa |
| --- | --- | --- |
| **O bloco que se repete** — `informach.missao-saber` / `missao-saber-explorador-bloco-repete` | Básico | A regra de duas figuras é declarada; pede prever a próxima posição. Uma relação explícita e decisão delimitada. |
| **O que se repete** — `informach.missao-saber.acervo` / `sequencias-iniciais-1` | Intermediário | A atividade combina bloco, posição e quantidade. Inclui distinguir posições de tipos de figura e contar ocorrências em vários blocos. O fundamento não é a quantidade de oito itens. |
| **O bloco que se repete**, laboratório — `informach.missao-saber.laboratorios` / `laboratorio.l09.padrao-repetido` | Intermediário | Pede prever uma posição, mudar o comprimento do bloco e comparar outro caso. Não é avançado apenas por ter formato de laboratório. |
| **Meu colar de padrões** — `informach.missao-saber.acervo` / `investigacao.sequencias-iniciais` | Avançado | Pede criar a própria regra, prever uma posição sem montar toda a sequência e depois conferir construindo. A restrição, a autoria e a conferência fundamentam a classificação. |

Os campos de cada proposta registram objetivo, justificativa, pré-requisitos e apoios existentes
ou formas de mediação descritas nos guias. “Um adulto pode ler” não promete narração automática
no aplicativo; uso de desenho em papel não promete um editor de desenho dentro da resposta.

As entradas vivem no catálogo privado `packages/core/src/missao-saber/classification-data/`,
carregado por `pedagogical-review.ts`. A busca exige namespace **e** key exatos. Todo o acervo
atual tem classificação explícita; uma identidade futura desconhecida continua sem marcação.
Esse módulo não integra o barrel público e não deve ser importado pelo player.

### Evidências a observar na validação

1. No recurso básico, pedir que a pessoa mostre qual bloco recomeça; uma escolha correta isolada
   não prova compreensão geral.
2. Em “O que se repete”, observar como relaciona agrupamento, posição e quantidade. Desenhos ou
   objetos podem tornar a decisão visível.
3. No laboratório, registrar a previsão anterior à mudança, o resultado e a comparação entre
   casos. Explicações são registros para revisão, sem acerto automático por extensão de texto.
4. No colar, preservar a regra escolhida pela criança, a previsão anterior à montagem e a
   conferência posterior. A pessoa que registra ou opera não assume a autoria da decisão.

### Pendências concretas da leitura editorial

- O item `sequencias-iniciais-1-5` deve tratar o bloco repetido visível no trecho apresentado;
  exemplos finitos não demonstram que uma continuação é a única possível. Uma adaptação do
  enunciado deve ser explícita e versionada, sem alterar silenciosamente a captura original.
- A dica de entrada genérica do laboratório de figuras menciona decimal/fração. Isso exige
  revisão de copy; não é motivo para aumentar a dificuldade.
- Os níveis propostos precisam ser conferidos com as condições de acesso e o ensino prévio
  reais. Os três rótulos não substituem o objetivo nem a descrição da tarefa.

## Unificação do antigo piloto

Os três destinos de prática correspondentes são:

| Biblioteca de origem | Biblioteca de prática na expansão |
| --- | --- |
| `missao-saber-explorador` | `missao-saber-acervo-explorador` |
| `missao-saber-construtor` | `missao-saber-acervo-construtor` |
| `missao-saber-inventor` | `missao-saber-acervo-inventor` |

As nove atividades conservam o namespace `informach.missao-saber`, suas keys e áreas temáticas.
O destino usa `informach.missao-saber.acervo`; um cabeçalho de biblioteca não substitui a origem
dos itens. As nove atividades têm classificação individual na curadoria completa.

O piloto e o laboratório chamados “O bloco que se repete” são recursos diferentes: uma pergunta
delimitada e uma investigação com dois casos. Não deduplicar pelo título ou pelo motor de origem.

Se o piloto já estiver importado, uma nova importação em outro destino não comprova migração.
A operação precisa preservar identidades persistidas, revisões, tentativas, vínculos de trilha
e direitos existentes. Slugs comerciais não podem ser trocados silenciosamente. Os JSONs e a
proposta pedagógica não são recibos de execução dessa operação em staging ou produção.

Os bancos `bank.diagnostic.mirim-1` e `bank.exam.mirim-1`, da biblioteca
`missao-saber-avaliacoes-explorador`, continuam reservados e fora da prática. O lote não muda
suas políticas nem utiliza itens de avaliação para completar a sequência.

## Cursos, trilhas e validação no uso

Trilhas podem combinar cursos e atividades existentes sem copiar conteúdo. Esta amostra contém
quatro atividades reais: não foi identificado, na busca de metadados locais, um curso Explorador
dedicado a esse tema. “De novo, de novo” aparece no acervo Faísca, e não foi transferido de faixa
para forçar uma trilha mista. A composição de uma trilha não exige que todos os formatos apareçam.

A sequência sugerida começa pela relação explícita, relaciona bloco/posição/quantidade, permite
variar o bloco e termina com autoria e conferência. Retomadas e alternativas continuam possíveis;
dificuldade não exige uma progressão rígida ou bloqueio automático.

Para validar e manter a classificação:

1. Conferir se objetivos, pré-requisitos, apoios e justificativas representam as versões reais.
2. Verificar o funcionamento de importação, edição, filtro e retomada, conservando versões
   anteriores e identidades.
3. Observar participantes no uso e registrar discrepâncias entre a proposta e a tarefa vivida.
4. Ajustar a régua e registrar a decisão editorial. A marca `reviewed` não declara, sozinha,
   validação no uso ou eficácia pedagógica.
5. Revisar cada alteração futura de conteúdo por tema × faixa. Uma atividade nova não recebe
   dificuldade nem códigos automaticamente, e um enunciado alterado invalida o hash da revisão.

Uma pendência já observada para o lote de crescimento: o laboratório de figuras crescentes
propõe n×n mais peças fixas na faixa Explorador, enquanto o piloto Construtor pede apenas a
aplicação de 4×4. A faixa inicial da expansão usa vínculos com anos da fonte. Isso deve ser
reavaliado pedagogicamente, sem reutilizar a conversão de anos em faixa para gerar dificuldade.

## Referências institucionais

Guia dos Perfis, seções “Como consultar o guia” e “Como registrar a aprendizagem”; PPP de
07/12/2026, pp.32,34,38,64 e67. Esses documentos distinguem faixa, apoio, desafio e evidência.
A taxonomia básico/intermediário/avançado acima é a proposta editorial desta implementação,
não uma escala já validada pelos documentos ou pelos testes técnicos.
