# Quatro planos de implementação completos

Fonte técnica exclusiva: main atualizada `7fe1073a8f918782aa55369b885a5bfe5d4441fe`. Sem levantamento de staging.

- [Índice, decisões e cobertura dos requisitos](../../superpowers/plans/2026-11-29-implantacao-por-publico.md).
- [Fase1 — Famílias](../../superpowers/plans/2026-11-29-fase-1-familias.md).
- [Fase2 — Instituições](../../superpowers/plans/2026-11-29-fase-2-instituicoes.md).
- [Fase3 — Escolas](../../superpowers/plans/2026-11-29-fase-3-escolas.md).
- [Fase4 — Consolidação](../../superpowers/plans/2026-11-29-fase-4-consolidacao.md).
- [Design e UX por espaço](diretrizes-visuais.md).

Os planos contêm52 tarefas,96 requisitos,22 entregas técnicas e37 grupos de aceite planejados. Cada público é liberado completo, com conteúdo, formação, suporte e implantação próprios. F4 amplia e consolida.

Oficinas ao vivo, Arquipélago e Python não tiveram uso produtivo segundo a direção; substituição limpa, sem compatibilidade artificial. Responsáveis permanecem no Kids. Community vira portal institucional em F2; saída do aluno adulto preserva direitos ainda válidos ou alternativa aceita individualmente.

Regenerar propostas e depois os planos:

```powershell
python docs/familias-e-escolas/revisao-integrada/verificar.py
python docs/familias-e-escolas/planos-implementacao/gerar.py
python docs/familias-e-escolas/planos-implementacao/verificar.py
```

`dados.py`, `fases_institucionais.py` e `fase_consolidacao.py` contêm as tarefas. `gerar.py` mantém os Markdown em `docs/superpowers/plans` e o leitor/pacote em `output/planos-implementacao-sistema-zero-2026-11-29/`. `matriz.json` é gerada. Editar as fontes, não o Markdown gerado. `atualizar_diretrizes.py` registra o adendo inicial da versão técnica1.5; não é etapa rotineira de geração.

Verificação documental não executa testes de aplicação nem implanta os planos. Os probes tipados são contratos de aceite a ligar às operações reais durante a implementação, com suíte Bun/DB/E2E conforme cada tarefa.
