# Testes da integração após a reordenação das migrations

Em 04/12/2026, o CI da integração encontrou dois testes ainda presos aos números anteriores à preservação do histórico remoto Members. A correção muda somente os testes e seu helper; nenhuma migration, timestamp, esquema ou dado foi alterado.

O teste de snapshots agora encontra o delta gerado pelo manifesto revisado, confere o nome exato do arquivo, as 21 tabelas novas e a preservação de todas as tabelas anteriores. Também percorre os 16 snapshots customizados seguintes, exigindo o mesmo corpo e a cadeia de `prevId` correta. A tabela de vínculo nativo de autoria passa a fazer parte da lista explícita.

Os pontos de parada do ensaio ficam nomeados no helper. O teste de acesso exige a contagem exata do estágio anterior às notificações, em vez de usar a contagem antiga 251. A contagem total revisada continua 255, e qualquer mudança inesperada no histórico ainda bloqueia sua execução.

[Diagnóstico SQL 47282599808](https://github.com/informach/sistema-zero/actions/runs/47282599808), SHA `023ba500e08f95bc28667170027278a8daa9716a`, comprovou em PostgreSQL descartável próprio:

- preservação dos snapshots e da cadeia gerada;
- preservação de reserva financeira de 45 segundos durante o upgrade;
- repetição idempotente com dados preenchidos;
- upgrade do ponto de acesso sem qualificar recibos históricos;
- histórico remoto publicado recebendo o delta completo sem perda dos dados editoriais.

O diagnóstico terminou com 544 testes passando e duas falhas de desempenho nos históricos grandes de acesso. Essas falhas permanecem em investigação; este relatório não declara a fundação inteira aprovada. A instrumentação de planos e a workflow de diagnóstico são exclusivas da branch de QA e não entram no produto.

Os três arquivos corrigidos foram comparados com a árvore qualificada. As únicas diferenças posteriores são a ordenação de um import e a quebra de uma expressão pelo Biome. Formatação e `git diff --check` passaram.
