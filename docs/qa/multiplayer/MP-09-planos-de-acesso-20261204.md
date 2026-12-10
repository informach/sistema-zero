# Planos das consultas de períodos de acesso

Data: 04/12/2026. Correção da fundação usada pela integração Multiplayer. Nenhum banco compartilhado foi acessado.

## Diagnóstico

Na fundação completa, os testes de 8.192 períodos e 8.192 definições excediam o limite SQL de cinco segundos. A consulta direta isolada usava o índice composto e era rápida, portanto aumentar o timeout não corrigiria a causa.

[Perfil completo 47282599808](https://github.com/informach/sistema-zero/actions/runs/47282599808) reproduziu as duas falhas. O [perfil interno 47284079094](https://github.com/informach/sistema-zero/actions/runs/47284079094) capturou 5.202 varreduras sequenciais dentro da função. O plano havia sido escolhido numa relação pequena e analisada, mas continuava em uso após o crescimento. Um exemplo estimava custo 3,12 para uma linha, lia 130 páginas e examinava mais de nove mil linhas a cada avanço do cursor.

O algoritmo de heap/cursor continua limitado; o plano reutilizado tornava cada consulta muito mais cara. A [documentação oficial do PostgreSQL 16](https://www.postgresql.org/docs/16/runtime-config-query.html#GUC-PLAN-CACHE-MODE) descreve a diferença entre planos genéricos reutilizados e planos específicos aos parâmetros, inclusive nas instruções de PL/pgSQL. A [regra de seleção automática](https://www.postgresql.org/docs/16/sql-prepare.html) pode manter o genérico quando seu custo estimado parece favorável.

## Comparação controlada

[Execução 47285644827](https://github.com/informach/sistema-zero/actions/runs/47285644827), SHA `68f9f289565c77ab3c57fbf5a8ed5ec9e8e76151`, com bancos próprios independentes. O ensaio aquece a função numa tabela pequena analisada e depois importa os históricos grandes. O autovacuum fica suspenso somente nessas duas tabelas descartáveis para reproduzir o intervalo normal antes de uma atualização de estatísticas.

| Caso | Automático | Específico por parâmetros |
| --- | --- | --- |
| 8.192 períodos, três consultas | 4.943 / 4.935 / 4.904 ms | 250 / 250 / 254 ms |
| 8.192 definições separadas | excedeu 5.000 ms | 2.262 ms |

O ramo automático reprova de propósito e o corrigido passa. O digest das regras de acesso e os resultados esperados não mudam. A criação das fixtures é medida separadamente; o limite de cada consulta permanece cinco segundos.

Oportunidade: impacto 5, confiança 5, esforço 1, pontuação 25. Os planos internos identificaram o trabalho dominante antes da alteração. A mediana do primeiro caso caiu de 4.935 ms para 250 ms, aproximadamente 19,7 vezes mais rápida.

## Alteração e preservação

`0255_mp_entitlement_access_parameter_plans.sql` foi criada pelo gerador customizado oficial do Members. Ela configura `plan_cache_mode=force_custom_plan` somente em `members.entitlement_access_definition_component(text[],timestamptz)`.

- O corpo, ordenação, desempate e limites da função permanecem iguais.
- Não há cálculo novo, ponto flutuante diferente, relógio novo ou RNG.
- Nenhuma linha é transformada, removida ou requalificada como direito.
- Configuração da sessão e configuração global permanecem `auto`.
- O novo snapshot tem o mesmo corpo do anterior e o `prevId` gerado correto.
- As 255 migrations anteriores ficam intactas. A história revisada passa a 256, com o novo SQL e seu hash registrados no manifesto; o histórico publicado anterior continua preservado.
- O teste estático dos quatro donos passa em oito casos e 534 asserções.

O rollback operacional, caso necessário, é uma nova migration customizada com `ALTER FUNCTION ... RESET plan_cache_mode`. Isso restaura a escolha automática e pode restaurar a lentidão; não se deve apagar o journal nem editar a migration aplicada. Nenhum rollback ou deploy foi executado.

## Aceite da integração

[Qualificação 47286378498](https://github.com/informach/sistema-zero/actions/runs/47286378498), SHA `e90bfea3f4470afad4c828df7b39eec5e6903554`: a seleção completa da fundação SQL/kernel/cliente passou em 564 testes, sem falhas, além dos oito testes estáticos do histórico. Os typechecks completos de Multiplayer e Estúdio passaram.

O typecheck Members inicialmente esgotou o heap padrão de 4 GiB do runner de QA. Foi repetido, sem mudar suas fontes, com os 8 GiB já definidos no CI canônico: [execução 47287213642](https://github.com/informach/sistema-zero/actions/runs/47287213642), SHA `b08e9a50c9c77ce9a3112037c9e8a07ea13b3f95`, concluída com sucesso. O run inicial fica vermelho por esse problema do runner; não é apresentado como uma execução global verde.

Na seleção completa, a cadeia grande resolveu em 398 ms, as 8.192 definições em 3.201 ms e o histórico que excede o orçamento foi recusado em 3.795 ms. Todos preservam o teto original de 5.000 ms. O ensaio específico aqueceu o plano e mediu 393/390/396 ms na cadeia e 3.025 ms nas definições. As fixtures realmente gravam e selam os dados, e o teste confirma que a configuração da sessão continua `auto`.

O recibo foi produzido pelo script oficial em PostgreSQL descartável. Antes de importá-lo, foram comparados todos os hashes e timestamps locais: 256 migrations Members e cinco Multiplayer. Os arquivos de fonte qualificados também foram comparados byte a byte com a árvore local, normalizando somente CRLF/LF.

Esse gate aceita a correção do plano de consulta e a história de SQL. A construção Rust reproduzível, as paridades de release e o restante do CI canônico continuam gates da entrega completa; não se confundem com a seleção de testes executada aqui. Nenhuma MP-30 à MP-38 foi encerrada por essa prova. O novo remoto do Admin ainda exige a integração revisada do seu histórico antes de uma futura promoção.
