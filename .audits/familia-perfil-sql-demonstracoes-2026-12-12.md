# Perfil SQL de demonstrações com volume

A prova adicional mede o leitor nativo de fatos da demonstração e a projeção
de suas capacidades em PostgreSQL isolado com migrações oficiais. São 20 mil
trabalhos não relacionados e um trabalho alvo, com alocações financeiras
correspondentes. Inventário e fatos Auth são sintéticos; nenhuma conta, compra,
mensagem ou dado de usuário é criado em staging por essa medição.

O percurso termina a transação de inventário antes de preparar fatos e abre
outra transação para a cobertura, mantendo um único relógio físico por
operação. Há aquecimento e dez amostras sequenciais, com verificações de
leitura, edição e término comercial. As consultas relevantes são capturadas
para EXPLAIN ANALYZE/BUFFERS e GENERIC_PLAN. O relatório exporta somente SHA,
versão do PostgreSQL, contagens, tempos, aliases e nós dos planos.

As funções de coleta e resumo dos planos foram extraídas para o suporte dos
testes, compartilhadas com a medição financeira existente. A prova não fixa
um limite de latência nem afirma uso de índice antes de observar o resultado.
O artefato é `familia-demo-plans-<SHA>`, arquivo `familia-demo-plans.json`.
A execução e as medições desta nova prova ainda estão pendentes na nuvem.

O job SQL `150475213838` de `2aede4a36a` passou e gerou a linha de base em
PostgreSQL 18.7: cinco leituras SQL, quatro consultas perfiladas, p50 de
24,29 ms e p95 de 29,36 ms. Três Seq Scans em `access_work_starts` descartavam
20 mil linhas cada. A rodada geral falhou em um erro de tipos na fixture,
independente dessa medição; não se considera a rodada inteira aprovada.

Foi declarado no modelo Drizzle o índice `(work, profile_id)`, com geração
oficial de `0329_work_coverage_lookup`. SHA256 do SQL:
`30a9c0a319f7210cf50ad70296dd9d026b902d12b5cc96a2dd6fb527cca6f8f9`.
As duas tabelas envolvidas estavam vazias em staging na consulta documentada
em `familia-base-publica-pensa-2026-12-12.md`. A prova passa a exigir ausência
de Seq Scan da tabela de trabalhos nos planos customizados e genéricos das
consultas medidas. A medição após o índice ainda deve concluir na nuvem.
