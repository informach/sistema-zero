# Computação para adultos e EJA

As 27 atividades têm três etapas. O Básico começa por seis atividades de entrada, para quem nunca estudou Computação: arquivos, ordem e repetição, um valor que o programa guarda, tabelas, achar um erro e golpes. Onze atividades usam a mesma sequência: organizar uma ação, alterar as entradas de uma simulação e tomar uma decisão. As outras têm um formato próprio do assunto, como filtrar uma tabela, escrever um rótulo, preencher um molde ou abrir a ficha de cada arquivo. O mapa registra as etapas confirmadas pela plataforma. As notas pessoais ficam na aba e podem ser baixadas como texto.

| Nível | Contexto | Evidências |
| --- | --- | --- |
| [Básico](basico.json) | Balcão da cooperativa | [Reservas, dados pessoais, informação e convivência](mapa-basico.json) |
| [Intermediário](intermediario.json) | Central de serviços | [Custos, redes, trabalho compartilhado e licenças](mapa-intermediario.json) |
| [Avançado](avancado.json) | Oficina de automação | [Geração de programas, limites, robótica, auditoria e entregas](mapa-avancado.json) |

A [matriz do curso](../../computacao/roteiros/BNCC.md) apresenta as 26 habilidades usadas como referência. Em EJA, escolha o contexto com a pessoa e ajuste o apoio à etapa cursada. A simulação individual permite discutir o que negociar. Para observar colaboração, peça à dupla que registre posições diferentes e a mudança acordada. Para observar autoria, solicite o painel acessível, a apresentação com créditos ou o cronograma revisto em um editor de sua escolha.

## Conferência

Na raiz, execute `bun docs/aulas-interativas/realizador/bibliotecas/computacao/gerar.ts`. O gerador usa o Biome instalado no repositório para formatar os três manifestos e os três mapas. A fonte de cada nível fica em `packages/community-kids/public/computacao-realizador`. As etapas em `telas` usam o motor comum `packages/community-kids/public/computacao-comum/rodadas.js`, e `mapa` diz a ordem dos cartões: as chaves das atividades antigas continuam no começo do manifesto. Ao editar os roteiros, use `bunx biome format --write packages/community-kids/public/computacao-realizador/*/roteiro.json` na raiz. A validação usa o Core e a correção de tentativas. Rode `bun test ./tests/computacao-oficina-realizador.test.ts` em `packages/community-kids`.

Importe os três manifestos em ordem, preservando as chaves de atividade. Na trilha publicada, mantenha o curso primeiro e a avaliação final depois das bibliotecas.
