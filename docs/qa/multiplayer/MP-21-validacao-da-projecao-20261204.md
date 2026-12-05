# Validação semântica da projeção destinada ao SDK

Em 04/12/2026, a revisão da vista autoral encontrou confirmações estruturalmente válidas que ainda podiam conter jogadores duplicados, épocas conflitantes ou placares/objetivos diferentes das regras. Os testes novos reproduziram as duas classes de falha antes da correção.

A correção fica no validador canônico `confirmedProjection`, já compartilhado por previsão e ponte. Participantes são únicos, a própria vaga precisa estar presente e cada jogador precisa de uma época única. Anfitrião e jogador da vez, quando informados, precisam participar. As equipes e os objetivos públicos correspondem integralmente às definições: IDs únicos e conhecidos, membros conectados sem duplicação, alvo correto, progresso limitado e conclusão coerente.

O vencedor histórico não é comparado com a ocupação atual da vaga: sua época continua preservada mesmo depois de outra pessoa entrar. A correção não muda o kernel ou os estados reais produzidos por ele.

## Evidências

- Teste novo: 3 passam e 56 asserções. Percorre os 41 estados reais da fixture e testa 15 alterações adversárias.
- Vista autoral: 13 passam e 1.166 asserções, incluindo entrada/saída reais e checkpoint seguro.
- Cliente completo: 54 passam e 4.854 asserções em seis arquivos, 31,80 segundos.
- Typecheck completo do cliente e Biome: sem erros.
- [Qualificação 47286378498](https://github.com/informach/sistema-zero/actions/runs/47286378498), SHA `e90bfea3f4470afad4c828df7b39eec5e6903554`: seleção completa da fundação SQL/kernel/cliente com 564 testes passando e nenhuma falha; tipos completos de Multiplayer e Estúdio passam.

A execução geral dessa qualificação ficou vermelha porque o runner de tipos Members esgotou o heap padrão de 4 GiB. A repetição com o orçamento de 8 GiB do CI canônico passou na [execução 47287213642](https://github.com/informach/sistema-zero/actions/runs/47287213642), com as mesmas fontes. O run inicial continua sendo registrado como falha de ambiente; não é apresentado como sucesso global.

A [execução 47287793524](https://github.com/informach/sistema-zero/actions/runs/47287793524), SHA `e98169a96a5e053f91efad6ebabe127de956058d`, passou os cinco adaptadores nos três modos: 15 combinações e 1.462 checagens. Todos os hashes de estado e apresentação coincidem com a qualificação anterior aos novos validadores. Os tipos completos do cliente e o perfil oficial também passam. O [recibo consolidado](MP-33-projecao-confirmada-harness-20261204.json) conserva as evidências reais; as fontes explicitamente inventariadas foram comparadas com a árvore qualificada.

É uma qualificação local pelo kernel, não uma homologação online ou um atestado do artefato final completo. Esta entrega não marca as MP-30 à MP-38 completas.
