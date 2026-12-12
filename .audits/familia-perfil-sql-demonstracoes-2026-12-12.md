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
