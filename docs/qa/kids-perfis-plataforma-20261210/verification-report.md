# Verificação da plataforma Kids por faixa

**Estado: publicado em staging, conferência autenticada pendente.** Lotes 1–8 implementados e revisados. CI/deploy canônico concluído com sucesso. Lote9 permanece aberto até a conferência autenticada e comparação publicada; os controles dos navegadores compartilhados ficaram bloqueados e uma janela isolada foi preparada para entrada.

Candidata de código: `033ebb2127`. PR: https://github.com/informach/sistema-zero/pull/342.
CI completo aprovado: https://github.com/informach/sistema-zero/actions/runs/48662584457 (31 checks; deploy corretamente pulado na branch de trabalho).

PR342 integrada à staging em `a61e0cc88e202713382f2b419b3cd511c374cf3a`, árvore completa idêntica à candidata qualificada. CI/deploy canônico concluído SUCCESS na tentativa final: https://github.com/informach/sistema-zero/actions/runs/48669828649 (32 jobs:31gates+deploy). Kids/Auth/Members/Hub/gateway/Família/Admin no SHA esperado, réplicas anteriores REMOVED. Logs confirmam sucesso dos migradores oficiais de Members/Auth/Hub. Evidências: deployment-verification.json e deployment-migration-proof.json.

## Evidência confirmada

| Verificação | Fonte e resultado | Limite |
| --- | --- | --- |
| Full review e revisões dos deltas | 25 achados resolvidos em 16 rodadas; nenhum pendente de revisão de código | Revisão de código não substitui CI nem teste publicado |
| Members, Hub, Kids, member-shell e UI completos | CI11: 4.292, 364, 1.807, 3.793 e 148 aprovados, respectivamente; zero falhas | Árvore exata e3e4acbff9; bancos opt-in têm qualificação separada |
| CSS compartilhado corrigido | Teste dirigido e confirmação independente: 29 aprovados / 593 asserts; equivalência das regras; pacote UI integral148/0 no CI11 | Contrato estrutural reparado sem mudar regras ou testes |
| Junção de perfis e quadros Pensa | SQL real compara quadro e duas versões antes/depois de aplicar/reverter; 312 testes dirigidos / 1.302 asserts | Banco descartável; não alterou dados reais de alunos |
| Sete faixas e estados do Início | Matriz remota: 84 combinações do Início, 21 de trilhas, teclado, navegação e preferências | UI/CSS/fontes reais com transporte controlado, sem autenticação publicada de sete alunos |
| Pinta | Diagnósticos 48646314132 e 48646520896: 60 cenários aprovados em desktop/toque | Fluxos permanentes mantidos no CI completo |
| Molda | Diagnósticos acima: transferência, envio e reabertura aprovados | Cenário específico, sem extrapolar para toda a suíte |
| Pensa nativo | API e PostgreSQL reais aprovados no CI7; concessão histórica de curso na fixture | Não concede IA nem recursos por papel de equipe |
| Carga inicial Studio | 372.498 bytes crus / 117.247 gzip; todos os orçamentos originais aprovados | Bytes de build, não latência ou p95 |
| Referência autenticada de staging | baseline-v3.json: sete rotas, 14 navegações, 200 e sem erros de página/rede | Versão3adf, última baseline estável antes da candidata; comparação publicada pendente |

Os quatro grupos de tipos e todas as suítes obrigatórias passaram no CI12 sobre a árvore exata033ebb2127. Total:31gates SUCCESS e deploy de branch corretamente SKIPPED. A repetição canônica de staging também terminou SUCCESS, incluindo o deploy. A primeira tentativa de publicação parou numa sondagem SSH readonly; a retomada explícita passou sem mudança de código, timeout ou barreira. A causa primária daquela falha não foi demonstrada pelos sinais sanitizados.

Diagnóstico remoto48661625292: sete fluxos pedagógicos aprovados; regressão do erro original e cem reinícios/dez encerramentos aprovados. A divisão Firefox conserva77casos selecionados em39+38. No CI12, shard1:39aprovados; shard2:37aprovados+1skip de toque pré-existente, preservado da seleção original; o WebDriver de teclado passou. Ambos e o agregador obrigatório terminaramSUCCESS. WebGL:5aprovados. Os jobs levaram10m24s e9m52s dentro do limite20min por execução. A fixture Auth real foi corrigida e18testes integrados passaram; autorizações de produto não mudaram.

## Preservações verificadas no código e nos testes

- Mural e Clube únicos, com produtos/licenças existentes e filtro de faixa pessoal no servidor.
- Portfólio histórico aprovado e ainda público, sem inventar a faixa de publicações legadas.
- Ranking mensal e liga semanal por faixa; controle parental preservado, sem apagar XP.
- Currículo da turma independente da idade pessoal; apoios não concedem permissões.
- Alunos de 18–24 permanecem no Kids; 25+ existentes conservam acesso/acervo, com aviso dispensável.
- Nunito, Baloo, tokens, paletas e identidade Zappy preservados.

## Limites e pendências

- CI completo da candidata e repetição canônica aprovados; rodadas canceladas anteriores não qualificam suas partes interrompidas.
- Deploy, versões/retirada de réplicas e migradores conferidos nas fontes citadas acima.
- Conferência autenticada das rotas e comparação de desempenho da candidata publicada pendentes.
- Ouvir teve controle e acionamento exercitados; saída audível não foi qualificada.
- Não há evidência de p95. As medições de páginas são amostras diagnósticas; main visível e fontes prontas não provam toda ação posterior pronta.
- Inventário do Admin confirmou os dois espaços globais Kids protegidos; esse endpoint exclui instituições e não constitui inventário institucional.

## Registro de verificação

Claim: Implementação revisada, CI completo e publicação aprovados; conferência autenticada ainda aberta.
Command: CI 48662584457; testes dirigidos descritos em execution.md; diagnósticos remotos e baseline autenticado.
Executed: Ver horários e fontes de cada execução vinculada.
Exit code: CI12 SUCCESS; testes dirigidos exit0; CI/deploy canônico SUCCESS na tentativa2.
Warnings: Limites listados acima; o scanner local Windows do Studio atingiu seu limite de 5 segundos numa tentativa de UI integral, mas a suíte UI passou integralmente no CI remoto sem ampliar prazo.
Errors: Achados e falhas anteriores corrigidos e revalidados; todos os32jobs da execução canônica final SUCCESS. Controles compartilhados de navegador bloqueados; autenticação na janela isolada ainda pendente.
Verdict: IN_PROGRESS.
