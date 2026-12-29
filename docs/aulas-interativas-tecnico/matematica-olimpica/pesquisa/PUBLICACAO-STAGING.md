# Matemática publicada em staging

> Registro histórico. Os totais e as revisões abaixo correspondem ao lote daquele cadastro. Consulte o [catálogo de trabalho](../README.md) para conferir mudanças posteriores.

A titular autorizou a publicação para homologação. O cadastro foi publicado pelas APIs oficiais, com a conta administrativa real e sem alterações em produção.

Na [matriz de trilhas](https://admin-staging-f8fe.up.railway.app/admin/faixas/matriz), abra a linha **Matemática** e escolha a faixa. Os links **Abrir curso e aulas** e **Testar atividades da biblioteca** permitem conferir os materiais e experimentar as atividades. Responsáveis e educadores têm formações separadas.

| Publicação conferida pela API | Quantidade |
| --- | ---: |
| Catálogos de curso | 9 |
| Trilhas de alunos | 7 |
| Trilhas de responsáveis e educadores | 2 |
| Bibliotecas de prática | 21 |
| Atividades de prática | 2.812 |
| Bibliotecas com edições de simulado por faixa | 35 |
| Revisões de atividade publicadas, incluindo simulados | 2.847 |
| Anexos de apoio associados aos cursos | 32 |

As 35 edições de simulado usam **16 provas autorais**, com 306 questões distintas. Dezenove edições adicionais permitem que uma prova compartilhada apareça na faixa correta, inclusive no Realizador/EJA. Os testes comparam suas etapas e critérios com a prova de origem. Essas edições não são apresentadas como provas novas. A escolha do nível oficial depende da escolaridade e das regras de participação.

## O que continua em produção

Os nove catálogos estão publicados. As 253 aulas e 1.214 partes de vídeo continuam planejadas, com zero vídeo final associado. A publicação do catálogo permite organizar e revisar a preparação; ainda não oferece o curso teórico gravado ao aluno. O avatar docente e a voz definitiva do Zappy continuam pendentes. Nenhum vídeo provisório ou progresso foi inventado.

A prática principal está nas atividades interativas. PDFs e arquivos Word são apoios opcionais. Os materiais revisados preservam a linguagem de cada público. A busca de caracteres conferiu as fontes, os 33 PDFs, com 4.348 páginas, e os 33 arquivos Word, sem encontrar travessões. Essa busca complementa a leitura editorial; não mede naturalidade ou aprendizagem.

## Como a publicação foi conferida

O operador `publicar-staging.ts` publica atividades, bibliotecas, cursos e trilhas em etapas retomáveis. A identidade do autor real permanece registrada. A política compartilhada da plataforma admite essa aprovação na homologação identificada pelo nome e ID do ambiente Railway. Permanecem as verificações de hash, versão, prévia e integridade. Não houve segunda revisão independente.

O Members e o Auth foram implantados pela barreira canônica a partir de `514bdf4d514f33ed98a4a7c426fed39bfaeb34af`. A conferência confirmou as implantações `1186eda6-4cef-46e9-9f4b-90811ecee8a4` e `ac1b9976-5636-481c-aa23-bd66440229b6`, ambas em `SUCCESS`. A versão anterior havia substituído a política de homologação; a atualização restaurou o código integrado antes da retomada dos lotes.

O [recibo geral](cadastro-staging.json) e os recibos de cada curso contêm os IDs reais e os estados relidos. A auditoria compara todas as bibliotecas com suas contagens publicadas. Resoluções reservadas continuam separadas dos apoios consultáveis antes da prova.

Os cinco testes de contrato matemático passaram, com 4.706 verificações. Eles cobrem importação, publicação, avaliações completas sem solução na projeção do aluno, integridade dos bancos, cobertura dos cursos e disponibilidade das bibliotecas na faixa correta.

A conferência da publicação passou por 20 verificações no [navegador real](publicacao-testada-staging.json), com nove cursos em computador e celular, nove trilhas e as 56 bibliotecas relidas no BFF. Outra rodada passou pelas 19 verificações das [interações](teste-staging.json), incluindo cinco peças na mesma fila, reinício, resposta incorreta e correta, laboratório e etapas do simulado. Não houve erro JavaScript de página nas duas rodadas.

Os testes de navegador da equipe usam uma sessão real do Admin e não gravam tentativas de aluno. A área do aluno exigiu seu próprio código de acesso, indisponível na sessão desta execução. Por isso, não se declara teste de matrícula, progresso ou premiação de aluno. A revisão e o teste das atividades continuam disponíveis diretamente na matriz.

A checagem integral de estilo e formatação passou: `bun run ci --diagnostic-level=error --max-diagnostics=10`, 27.459 arquivos, sem erros. Um recibo da frente OLITEF precisava apenas da formatação canônica; seu conteúdo foi comparado antes e depois e permaneceu igual.

O CI completo continua no fluxo normal de staging. A implantação manual e os testes focados não substituem sua aprovação. Antes de uma promoção para produção, continuam necessários os vídeos finais, a revisão independente e o ensaio com estudantes.
