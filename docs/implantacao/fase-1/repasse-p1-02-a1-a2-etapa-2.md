# Repasse — P1-02, A1+A2, etapa 2

**Prioridade confirmada pela usuária após a conferência:** retomar agora a
etapa 2 da P1-02 e preservar o trabalho parcial da P1-10. Essa direção substitui
a anterior de avançar a P1-10 durante a conferência desta entrega.

Autorização da coordenação em 02/12/2026: **a frente externa da P1-02 pode iniciar
a implementação da etapa 2**. A classificação da etapa 1 atingiu o critério
combinado de cobertura com revisões justificadas. P1-02 permanece em andamento;
P1-10 continua parada até a entrega integral. Revisão, ajustes, integração,
implantação e aceite final continuam com a coordenação.

## Base qualificada

- A staging avançou com `7d579dd29`, `26ea8b8c5` e `3cb0e8f1e`, contratos e
  persistência parciais da P1-10 (incluindo Members `0206_milky_microbe`).
  Preservar esses commits ao atualizar o checkout. Eles ainda aguardam revisão e
  não estão cobertos pelo aceite operacional de `ceba6c387` abaixo. Não avançar
  outro bloco da P1-10 antes da entrega da etapa 2 solicitada agora.
- Fonte: `ceba6c387dbeb4f0ac24cdac4d7bfe8f0e5e4f74`, que inclui a entrega
  `f4216447a` e as correções 053 da coordenação.
- [CI e implantação](https://github.com/informach/sistema-zero/actions/runs/46924502736):
  18 jobs aprovados; deploy 143645940837 concluído às 17:55:14 UTC.
  Tipos 46924502504, SQL 46924502481 e interfaces 46924503031 aprovados.
- Members, Gateway, Auth e Admin confirmados SUCCESS nesse SHA. Migrations
  Members 0204/0205 conferidas por hash/carimbo e restrições. **Não reescrever
  nenhuma delas nem o prefixo do journal.** A 0206 publicada também deve ser preservada. Conferir o journal atual antes
  de gerar qualquer DDL nova, sempre pelo gerador oficial.
- Evidência: [operação na staging](evidencias/2026-12-02-classificacao-aprendizagem.json).
  Roteiro e limites: [classificação](classificacao-aprendizagem.md).

## O que foi aplicado

Captura `3391e843-fc5f-4d5d-9327-e40790e85b3a`: 19 pessoas e 91 vínculos pessoa/aula.
Registrados 9 adultos/16 vínculos e 7 crianças/55 vínculos, com confirmação explícita
das crianças. Foram materializadas sete canônicas e preenchidas apenas oito
origens vazias de evidências. Foram conferidos 71 bindings únicos no PostgreSQL.

Restam três cadastros inativos, com 1, 5 e 14 aulas. A captura
fa0942b4-ecc5-4b10-a157-e698f6a112ce contém somente esses casos. Cada um tem
needs_review e motivo persistido; nenhum binding, preenchimento ou acesso foi
criado para eles. Cobertura final: 3 sujeitos/20 vínculos; decisões atuais:
16 `classified` e 3 `needs_review`.
O detalhe fica no Admin, sem reproduzir identificadores de alunos neste repasse.

## Escopo da implementação

1. Trocar os consumidores de aprendizagem previstos em A1+A2 para os contratos
   e repositórios nativos já preparados, usando o sujeito atestado pelo Auth.
   ID enviado pelo navegador, proprietário financeiro ou curso atual não
   substituem a autoridade do sujeito. Não introduzir fallback ao adulto/criador.
2. Retirar as entradas de escrita antigas do recorte completo de aprendizagem.
   A classificação cobre11 fontes, mas não retirou nenhum writer. Preservar os
   fatos históricos, os bindings e os recibos; retirar chamadas legadas não é
   apagar tabelas nem copiar dados para fabricar uma nova origem.
3. Preservar isolamento adulto/criança, origem histórica e as cercas/travas da
   remoção adulta. A remoção do comprador não pode apagar o histórico infantil
   nem retirar o segundo responsável. A área adulta continua necessária enquanto
   houver compras vigentes; esta tarefa não autoriza removê-la.
4. Tratar os três casos inativos como revisões justificadas. Não classificá-los
   automaticamente pelo curso, reativá-los ou liberar leitura ambígua. Eventual
   regularização exige fatos Auth atuais e nova decisão administrativa com CAS.

## Critério de entrega e corte

- O gate atual libera a **implementação** da etapa 2. Writers antigos podem ter
  produzido fatos depois da classificação: coordenar sua retirada e repetir
  captura/conferência antes do corte efetivo. Não tratar a captura de hoje como
  prova permanente de ausência de fatos tardios.
- Provar os leitores e escritores reais no contexto nativo, inclusive histórico
  classificado, ausência de binding recusada, isolamento de namespaces e remoção
  adulta concorrente. Conferir todos os call sites previstos, sem deixar rota,
  worker ou job escrevendo pelo proprietário antigo.
- Executar os checks dirigidos pertinentes, revisão da etapa e gates remotos do
  SHA final. A prova A8 com Auth/Members/Hub reais permanece obrigatória; seu CI
  anterior não substitui o aceite integrado depois do corte.
- Entregar SHAs, arquivos tocados, migrations e evidências, registrando o repasse
  em coordenacao-frentes.md. A coordenação revisa e faz os ajustes necessários.
  Não ativar remoção V2, fontes de acesso P1-03, venda, P1-10 ou produção por este
  aceite parcial. Não declarar a P1-02 concluída antes do aceite integrado.

## Reconciliação tardia antes do repasse

Às 18:23 UTC, a nova conferência encontrou uma navegação criada depois da
classificação inicial: quatro sujeitos/21 vínculos pendentes. A captura
`79f4ee4b-975f-4134-b13c-553836720948` mostrou somente uma aula nova de criança
ativa e já canônica, além dos três inativos conhecidos. A aula foi vinculada
com nova confirmação explícita e CAS do recibo anterior, sem outro perfil ou
preenchimento de origem.

Conferência final às 18:26 UTC: 72 bindings únicos (16 adultos/56 infantis),
20 decisões, 19 heads, sete canônicas distintas, oito origens de evidências
preenchidas e zero selos inválidos. Permanecem somente os três inativos com
20 vínculos e justificativas persistidas. A etapa 2 continua liberada, conforme
a prioridade confirmada pela usuária. A existência desse fato tardio reforça
a obrigação de reconciliar novamente no corte dos writers antigos.
