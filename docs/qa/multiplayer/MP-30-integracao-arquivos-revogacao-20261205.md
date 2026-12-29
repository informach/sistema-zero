# MP-30 integração: revogação da fixture de arquivos próprios

Estado: correção qualificada; MP-30 à MP-38 continuam abertas.

O CI canônico 47488215995 aprovou os outros jobs, inclusive os três navegadores e tipos globais. No job ci, o bloco de Auth/P1-02 passou; a última prova de arquivos próprios do Member Shell falhou ao executar UPDATE direto sobre a matrícula. O PostgreSQL recusou a operação com independent_access_required: a origem independente e o acesso atual precisam ser revogados juntos. A suíte longa do Estúdio, posterior a esse passo, não chegou a executar.

A fixture já concedia o Molda pelo escritor independente real. Agora revoga pela ação de Admin e sua unidade de trabalho real, preservando a origem manual, o pagador original, os responsáveis distintos e todas as verificações de bytes, reserva, revogação e confirmação. Nenhum trigger ou guard de produção foi alterado. O ator de Admin é controlado pela fixture; isto não comprova autenticação HTTP de Admin. Storage e assinatura continuam dublês explícitos, sem objeto R2 real.

A qualificação isolada anterior de Auth cobria 22 arquivos e não incluía este último arquivo do Member Shell. Esse limite foi identificado no CI e corrigido na conferência.

## Evidências

- [SQL positivo e controle negativo](https://github.com/informach/sistema-zero/actions/runs/47493185822), fonte 81f1f719bd4c033b5452709b5870e6b6c3f16db0: a versão anterior reproduziu especificamente a constraint; o teste corrigido passou com 19 asserções, zero falhas e omissões. Auth/Members HTTP, codecs e PostgreSQL 16 descartável reais.
- O mesmo run terminou reprovado no typecheck por alcançar o heap padrão de 4 GiB do Node. Não foi tratado como execução global verde.
- [Tipos completos e formatação finais](https://github.com/informach/sistema-zero/actions/runs/47493864742), fonte `c94f2cb5e3f50b236d460bf935152809b329fc0f`: sucesso, com o mesmo teto de heap de 8 GiB usado no CI canônico. Member Shell e Members conferidos, um compilador por vez. SQL não foi repetido porque a fonte permaneceu igual.
- O único blob de fonte foi comparado com os dois runs antes de integrar. A primeira execução completa do CI continua reprovada/cancelada; o aceite global precisa de uma execução nova.

Nenhum banco compartilhado, deploy ou alteração em produção.
