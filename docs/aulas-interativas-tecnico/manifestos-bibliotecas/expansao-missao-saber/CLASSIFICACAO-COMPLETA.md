# Classificação completa de dificuldade e BNCC

Revisão editorial de 09/12/2026. Escopo: **todas as 896 atividades distintas das 16 bibliotecas
lógicas versionadas neste acervo**. São **868 atividades de prática e 28 bancos reservados**,
com **336 questões também classificadas individualmente**. Os nove recortes do antigo piloto
integram as bibliotecas canônicas das respectivas faixas; arquivos de compatibilidade e versões
avulsas não são contados novamente.

O levantamento cobre os manifestos disponíveis no repositório. Não é um recibo de consulta,
importação, consolidação ou publicação no banco de staging ou produção. Não acrescenta atividades
às faixas Faísca e Realizador, para as quais esta captura não contém bibliotecas específicas.

## O que consultar

| Arquivo | Conteúdo |
| --- | --- |
| [classificacao-atividades.csv](classificacao-atividades.csv) | Uma linha por atividade: biblioteca, faixa, assunto, dificuldade, justificativa, objetivos, pré-requisitos, apoios, códigos, evidências, limites e observações. |
| [classificacao-bncc-vinculos.csv](classificacao-bncc-vinculos.csv) | Uma linha por vínculo atividade–código: **1.808 vínculos**, com etapas, evidência e fonte. |
| [classificacao-questoes-reservadas.csv](classificacao-questoes-reservadas.csv) | As **336 questões** dos bancos, com dificuldade e códigos próprios. |
| [habilidades-bncc-utilizadas.csv](habilidades-bncc-utilizadas.csv) | Os **194 códigos distintos** utilizados, com texto da habilidade, página impressa e documento de referência. |
| [revisao-pedagogica.json](revisao-pedagogica.json) | Inventário estruturado completo, incluindo a assinatura do conteúdo examinado. |

Os CSVs usam UTF-8 com BOM e ponto e vírgula como separador. No Excel ou LibreOffice, importe
com esses parâmetros se as colunas não forem reconhecidas. Quebras de linha dentro das células
preservam justificativas e evidências sem criar atividades adicionais.

## Cobertura por faixa

Esta tabela descreve as **868 atividades de prática**. Os bancos, que reúnem temas e níveis
diferentes, aparecem separadamente; não recebem um nível único artificial.

| Faixa | Básico | Intermediário | Avançado | Práticas | Bancos reservados |
| --- | ---: | ---: | ---: | ---: | ---: |
| Explorador | 18 | 45 | 6 | 69 | 2 |
| Construtor | 21 | 70 | 18 | 109 | 4 |
| Inventor | 24 | 111 | 54 | 189 | 6 |
| Arquiteto | 25 | 129 | 67 | 221 | 8 |
| Visionário | 25 | 160 | 95 | 280 | 8 |
| **Total** | **113** | **515** | **240** | **868** | **28** |

As questões reservadas se distribuem em **131 básicas, 197 intermediárias e oito avançadas**.
Cada banco registra um intervalo de dificuldade para cada assunto, calculado a partir das
decisões editoriais de suas questões. O intervalo não é convertido em média ou nota do aprendiz.

## Como a dificuldade foi decidida

Foram examinados os enunciados, as respostas ou rubricas de referência, os critérios e as
restrições efetivas de cada recurso. Nos laboratórios, a análise inclui o caso inicial e o caso
de transferência. Nos quebra-cabeças, considera a montagem exigida e os movimentos disponíveis.
Nos bancos, considera a demanda de cada pergunta, inclusive quando diagnóstico e exame mudam
a estrutura de uma fração ou a classe de um sólido.

A unidade da classificação é **atividade × faixa × assunto**. A régua editorial, versão 1,
é a mesma da [proposta inicial](REVISAO-PEDAGOGICA.md):

| Dificuldade | Demanda observável na tarefa |
| --- | --- |
| Básico | Reconhecer ou aplicar uma relação central explícita; fazer uma escolha, previsão ou alteração delimitada. |
| Intermediário | Relacionar conhecimentos, coordenar condições, prever, testar e ajustar uma decisão. |
| Avançado | Escolher ou combinar estratégias sob uma restrição significativa, generalizar ou explicar e revisar uma conclusão com evidência. |

O ano da habilidade BNCC, a faixa de oferta, a referência curricular `levels`, a dificuldade e
o apoio necessário são dimensões distintas. Uma atividade avançada pode mobilizar um código
de anos anteriores; aplicar diretamente uma fórmula conhecida pode ser básico dentro de uma
faixa mais avançada. Texto longo, quantidade de peças, duração ou aparência tridimensional
não elevam o nível por si mesmos.

Os apoios descrevem condições de acesso ou mediação possíveis; não prometem funcionalidades
inexistentes. A ajuda de alguém para ler, operar ou registrar não transforma automaticamente
uma atividade avançada em básica. Pistas sobre a solução e apoios de acesso devem ser observados
separadamente durante o uso.

### Exemplos que mudaram ou confirmaram a classificação

| Recurso | Decisão | Fundamentação |
| --- | --- | --- |
| O bloco que se repete, antigo piloto | Básico; EF02MA11 | A regra repetitiva é dada e a criança prevê a próxima posição. Não exige criar um algoritmo com laço. |
| O que se repete, missão `sequencias-iniciais-1` | Intermediário | Relaciona bloco, posição e quantidade; a dificuldade não vem do número de perguntas. |
| Meu colar de padrões | Avançado | A criança cria a regra, prevê uma posição sem montar toda a sequência e confere depois. |
| Figuras que crescem, antigo piloto | Básico; EF03MA07 | A regra já está fornecida e a resposta aplica diretamente 4×4. |
| Passos independentes | Intermediário; EF01CO03 | Organiza precedências entre cartões prontos. A decomposição não é feita pela criança. |
| Cubo 2×2×2 e pentominós 6×10 | Intermediário | A passagem ao 3D ou o aumento do número de peças não demonstram, isoladamente, uma nova demanda avançada. |
| Cubo Soma | Avançado; vínculo parcial EF02MA14 | Exige coordenar montagem espacial; não pede medir volume, mesmo que o motor use volume para conferir. |
| Questão intitulada indução no banco Canguru J | Básico; EF08MA06 | A expressão n² é fornecida. A pergunta aplica a expressão, sem pedir demonstração por indução. |

## Como a BNCC foi vinculada

Cada código foi comparado com a ação solicitada, e cada vínculo registra **qual trecho da
habilidade é mobilizado**, em quais etapas e com quais limites. Os códigos existem no catálogo
curricular de referência do repositório, `docs/referencias/bncc-habilidades.json`, e os documentos
primários estão indicados abaixo.

Todos os vínculos são declarados **parciais**. Uma atividade pode trabalhar somente um recorte
de uma habilidade extensa; concluir essa atividade não demonstra domínio integral. A presença
de um tema financeiro não implica uso de planilha, uma composição geométrica não implica medida
de área ou volume e organizar cartões de uma solução pronta não implica decompor o problema.

As referências que entram na ficha importável contêm framework, código, documento e uso em
prática. Justificativas detalhadas e chaves de evidência ficam no catálogo editorial e nas tabelas.
Elas não acrescentam soluções à projeção do aluno. Uma nova atividade desconhecida não herda
códigos de outra com título ou tema semelhante.

### Casos sem vínculo direto

**893 atividades** têm pelo menos um código sustentado pelo conteúdo; **três** têm ausência de
correspondência específica registrada. Todas as 896 têm dificuldade e análise editorial.

| Identidade | Razão para não atribuir código específico |
| --- | --- |
| `investigacao.logica` | A pessoa escolhe uma afirmação de tema livre, busca contraexemplo e revisa. O enunciado não fixa conteúdo ou operação curricular suficientemente específica. |
| `laboratorio.l08.termos-grau-coeficientes` | Pede identificar grau e coeficientes, inclusive no polinômio nulo; não exige valor numérico, fatoração ou estudo de função que sustentem um código próximo. |
| `laboratorio.l17.credito-garantias` | Examina condições qualitativas de crédito e proteção. Não exige cálculo ou procedimento matemático específico. |

Nos bancos há **nove questões sem vínculo direto**: oito problemas de garantia pelo princípio
das gavetas e a aplicação geral da relação de Euler em `bank.diagnostic.canguru-s-3`. O segundo
caso descreve um poliedro convexo sem garantir que seja prisma ou pirâmide; atribuir EF06MA17
acrescentaria uma hipótese ausente. Esses bancos têm outros itens com códigos, mas as evidências
agregadas não transferem tais códigos para as nove questões sem correspondência.

Uma ausência justificada não é preenchida com uma habilidade ampla apenas para completar a
coluna. Uma futura produção da criança ou uma adaptação explícita do enunciado poderá sustentar
um vínculo novo; isso precisa de nova análise.

## Achados para revisão de conteúdo

Foram registradas **176 observações em 156 atividades**, incluindo notas operacionais dos bancos
reservados. Não são 176 erros matemáticos: há condições implícitas, limites de alinhamento e
diferenças entre título, descrição e tarefa, além de problemas que merecem correção posterior.
As observações estão nas tabelas e no inventário, sem alterar silenciosamente as perguntas.

Entre os achados concretos:

- Sequências finitas podem sugerir uma regra sem determinar matematicamente uma continuação única.
- Certas construções geométricas precisam explicitar regularidade, orientação ou não colinearidade.
- A conferência final retirou evidências de poliedros genéricos de EF06MA17, restrito a prismas e pirâmides, e separou vistas ortogonais de cortes e faces vistas em perspectiva em EF09MA17. As notas identificam as etapas afetadas.
- A revisão de continuidade restringiu EF04MA14 à preservação de uma igualdade, sem estendê-la à diferença entre quantidades desiguais; e EF06MA29 à ampliação ou redução de quadrados, sem incluir qualquer figura por similaridade de tema.
- Baricentro e pé de perpendicular não foram mantidos como evidências de habilidades específicas de ponto médio, distância, mediatriz ou bissetriz. Os vínculos das outras etapas dessas atividades foram preservados.
- No laboratório de figuras crescentes, os casos 6×6 e 7×7 usam EF04MA06; o piloto que pede 4×4 continua com EF03MA07. Na máquina de instruções, calcular a saída de expressões diferentes sustenta EF08MA06, sem afirmar que são algoritmos equivalentes para um mesmo problema.
- Em medidas trigonométricas reais, altura do instrumento e diferença de nível podem importar.
- Recuperar um inteiro a partir de uma fração unitária pode ser básico, enquanto reconstruí-lo
  a partir de cinco sétimos exige coordenar duas operações.
- Descrições que prometem dedução ou indução nem sempre correspondem às etapas, que apenas aplicam
  uma relação fornecida. A classificação usa a tarefa efetiva e registra a diferença.
- Diversificação, prazo e três cenários financeiros escolhidos não eliminam todas as possibilidades
  de perda. Taxas, impostos e limites presentes são dados dos exercícios, não orientação financeira
  atualizada para uma decisão real.

## Implementação e manutenção

As cinco fontes de curadoria em `packages/core/src/missao-saber/classification-data/` distinguem
acervo inicial, acervo final, laboratórios, piloto/peças e avaliações. `pedagogical-review.ts`
reúne o catálogo completo; `pedagogical-review-catalog.ts` valida os campos, códigos e identidades
e fornece cópias para os conversores. As fichas recebem as classificações e os códigos; os
manifestos foram regenerados para bibliotecas e avulsos.

O Admin consulta `pilot-pedagogical-review.ts`, que deriva os nove modelos da mesma fonte de
curadoria sem importar o acervo completo ou os bancos reservados para o navegador. O teste de
paridade compara esse recorte com o catálogo integral e a prova de bundle verifica os limites
entre autoria e projeção do aluno. A interface informa que dificuldade e BNCC já estão preenchidas;
a publicação continua exigindo conferência de cada variante e referências do currículo escolhido.

A continuação no PR #339 acrescentou uma conferência estrutural independente das 896 atividades
e das 336 questões, além de uma revisão semântica adicional dos resumos dos 379 laboratórios,
das 24 fichas de piloto/peças, de 118 combinações representativas de questões e de uma amostra
focada de 34 unidades completas do acervo. Essa segunda revisão não foi uma nova leitura integral
de todas as tarefas. Sete atividades receberam refinamentos de vínculos ou evidências; as
dificuldades e os hashes do conteúdo permaneceram iguais.

As identidades, os enunciados, as soluções e as políticas são preservados. O campo
`reviewedContentSha256` fixa o conteúdo examinado, incluindo variantes e faixa, excluindo apenas
os metadados acrescentados pela própria classificação. O gerador **recusa** mudança de conteúdo
sem nova revisão; não renova esses hashes automaticamente. Também recusa duplicações, lacunas,
revisões órfãs e evidências apontadas para etapas inexistentes.

Para reproduzir ou conferir, use os geradores abaixo. Acrescente `--check` a cada comando para
conferir os arquivos existentes. As suítes completas de contrato, banco e navegador executam no
CI remoto, conforme o fluxo do repositório.

```bash
bun --no-env-file docs/aulas-interativas-tecnico/manifestos-bibliotecas/generate.ts
bun --no-env-file scripts/missao-saber/generate.ts
bun --no-env-file scripts/missao-saber/generate-labs.ts
bun --no-env-file scripts/missao-saber/generate-pieces.ts
bun --no-env-file scripts/missao-saber/generate-review-queue.ts
bun --no-env-file scripts/missao-saber/generate-classification-tables.ts
```

`status: reviewed` registra a análise editorial desta entrega. **Não houve validação empírica
com aprendizes.** A próxima observação em uso deve começar por um tema e uma faixa, confrontando
a dificuldade proposta com as estratégias, os apoios e as decisões reais, sem classificar a
capacidade global da criança. Cursos e trilhas continuam usando seus contratos próprios; esta
entrega classifica as atividades do acervo e prepara os metadados para compor a progressão.

A aplicação na plataforma usa a prévia e importação normal do Admin. Se houver piloto antigo
importado, consulte [CONSOLIDACAO-OPERACIONAL.md](CONSOLIDACAO-OPERACIONAL.md). Nenhum comando desta
revisão foi executado contra o banco da plataforma para publicar ou mover atividades.

## Fontes curriculares

- Ministério da Educação. [Base Nacional Comum Curricular](https://cdn.mec.gov.br/basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf).
- Conselho Nacional de Educação. [Computação — complemento à BNCC, anexo ao Parecer CNE/CEB nº 2/2022](https://basenacionalcomum.mec.gov.br/images/historico/anexo_parecer_cneceb_n_2_2022_bncc_computacao.pdf).
- Textos e páginas de cada habilidade: catálogo curricular versionado em
  `docs/referencias/bncc-habilidades.json` e tabela `habilidades-bncc-utilizadas.csv`.

Os conceitos institucionais de faixa, apoio e registro de aprendizagem seguem o Guia dos Perfis
Pedagógicos e o PPP do Sistema Zero de 07/12/2026, citados na proposta inicial. A régua de três
níveis é uma decisão editorial desta implementação, não uma escala psicométrica validada.

## Revisão dos percursos individuais em 21/12/2026

As 27 sugestões para casa alteradas no #632 foram conferidas por modo. A adaptação
fica em `packages/core/src/activity-labs/individual-guidance.ts`. A captura da fonte
continua separada para que a próxima geração preserve as sugestões do Sistema Zero.

- Construtor recebeu dez propostas com desenhos, sequências, deslocamentos e objetos
  simples. A criança pode registrar e conferir cada previsão sozinha.
- Arquiteto recebeu cinco exemplos de equações e sistemas com verificação pela
  substituição ou pela interpretação de unidades.
- Visionário recebeu doze investigações. O produto de 29 por 31 ficou no modo sobre
  identidades. Os outros modos tratam de seus próprios objetivos, como conferir
  multiplicidades, restos, gráficos e equivalência.

A comparação com os conteúdos anteriormente revisados confirmou mudanças apenas
nas orientações para casa. As duas situações de cada laboratório, os critérios,
as soluções, os níveis e os vínculos curriculares permanecem iguais. A conferência
automatizada dos 896 registros e das 336 questões reservadas continua obrigatória
para detectar alterações futuras.
