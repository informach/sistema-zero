# Revisão da staging e levantamento da fase 1

Abra [index.html](index.html) para navegar pelas 21 tarefas. O [relatório](relatorio.md) registra a revisão dos lotes 1–19 e as correções; o [levantamento completo](levantamento-fase1.md) detalha o trabalho necessário sobre a base corrigida. A [matriz](matriz-fase1.json), o [inventário](inventario-lotes.json) e as [evidências](evidencias.json) permitem conferir a rastreabilidade.

Os planos originais continuam baseados na main registrada em sua elaboração. Este adendo incorpora a autorização posterior de usar staging como ponto de partida. Presença de código antigo não equivale a tarefa nova concluída. Não executar o lote 20 antigo em substituição à fase 1.

A [consulta final da main](atualizacao-main.md) registra a atualização posterior da outra frente e o que P1-01 precisa preservar/reconciliar. Os arquivos de execução dessa entrega observada já são equivalentes na staging.

As correções foram integradas em staging. Aprovação de tipos, CI completo e implantação são verificações distintas; o relatório aponta os respectivos resultados e links. Nenhum resultado local representa homologação de produção. A implantação da nova fase 1 é o trabalho seguinte, com seu aceite completo.

Regeneração documental leve, a partir de um checkout atualizado da staging revisada, com dependências locais instaladas:

```powershell
python docs/familias-e-escolas/revisao-staging-fase1/gerar.py
python docs/familias-e-escolas/revisao-staging-fase1/inventariar.py
python docs/familias-e-escolas/revisao-staging-fase1/verificar.py
```

Esses comandos não executam a futura funcionalidade. O relatório e a seleção de evidências são mantidos pela revisão; não são sobrescritos pelo gerador. Não confundir esses comandos com os verificadores integrados das propostas anteriores, que também geram PDFs e executam verificações pesadas.

Copiar estes entregáveis para um workspace compartilhado não atualiza seu código, índice ou HEAD. O verificador deve rodar na base revisada; um checkout antigo pode corretamente acusar a ausência de arquivos novos das correções.
