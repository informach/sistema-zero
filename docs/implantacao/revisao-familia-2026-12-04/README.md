# Revisão da implementação da proposta Família

**Encerramento solicitado pela direção: fechar os ajustes em curso, enviar à staging remota e parar.**
Base61c tem CI e implantação concluídos. Lotes posteriores continuam sem aceite final.
A revisão cobre o código recebido na staging e seus consumidores. Não é declaração de que toda a
proposta comercial, os conteúdos e as fases futuras já estejam implementados ou liberados para venda.

## Fonte e composição

- Proposta: Sistema_Zero_Familia_Proposta_Completa.pdf,76 páginas, fornecida pela direção.
- SHA256: `a4255c02316a4c15d14c7f083cc59158a659c87b1a7e82caf166bb94502061bf`.
- [Fonte editável](../../propostas/sistema-zero-familia-2026-12-03/index.html) e
  [decisões técnicas preservadas](../../propostas/sistema-zero-familia-2026-12-03/decisoes-tecnicas-preservadas.md).
- Baseline remoto inicial: f8d3b9bbbfcf95ad07797cb9fb294f28a1187986. Último lote externo recebido:
  c02a3e6e46, incluindo limpeza de gravações e resposta imediata da navegação. Esses
  lotes finais foram recebidos na integração de encerramento, sem nova revisão completa.
- Última composição publicada pela coordenação: `824eef54166e6850141a31ed7e5663e848a8da08`.
  SQL47552816970 passou nos12serviços, inclusive os três cenários Auth/Members115.
  Interfaces47552816927: oferta passou; catálogo falhou na fixture de desenho que
  ainda não compunha a fachada privada adulta. Tipos47552816944: operação passou;
  quatro grupos falharam por tipos do novo contrato/consumidores115. Ajustes em curso,
  sem relaxar schemas, guards ou prazos. CI global47552816938 ainda sem aceite.
- Última composição inteiramente implantada/qualificada continua sendo
  `61c448e45d8eaed45b75999d35e0cade13493e77` (CI47505615964). O job obrigatório ci
  de47523291513 também passou, mas seu deploy foi recusado pelo gate IaC, corrigido
  posteriormente sem aplicar as exclusões propostas. Commit publicado não é implantação.
- Correções94–116 e119 foram publicadas;117 (consentimento/retenção de gravações),
  118 (caminhos booleanos da memória) e120 (modelo avaliado no atendimento) estão
  corrigidas no código, aguardando a composição qualificada. Auth real3/21 e SQL4/16
  qualificam115 separadamente; transporte e conjunto ainda sem aceite.
  Há47itens adultos sem binding no inventário readonly: classificação é gate, não
  importação automática. Escola/Jornada em outra worktree permanecem fora do aceite.
- AI recebeu bootstrap externo no SHAe01; a etapa2 dos consumidores foi recebida no
  código e está em revisão, ainda sem corte operacional qualificado. Corte de emissão privada das demonstrações,
  template de retenção e prova do worker após nova implantação continuam pendentes.
- Worktree da revisão: D:/sz-familia-proposta-review-20261204. A branch local chamada staging,
  em outra worktree, contém39 commits Jornada/Escola ainda não publicados. O ff-only recusou sem
  mudar essa worktree. Esses lotes não foram antecipados nem recebem aceite por este relatório.

A direção autorizou continuar incorporando os lotes remotos enquanto a outra sessão publica.
Recebimento, correção, qualificação, deploy e aceite comercial permanecem estados distintos.

## Ponto de parada e retomada

Foram fechados no código os ajustes115–121 em curso: autoridade dos rascunhos,
presencial compacto, gravação/consentimentos, objetivo de memória, duração factual
das autorizações, modelo avaliado no atendimento e prazo original dos reparos de IA.
O ensaio desenho→jogo foi recomposto com a fachada real e fontes declaradas em memória;
Root repetiu2/14. Pensa:89/654 na composição da frente e Root15/61 no pacote, sem
inferência real. Tipos do contrato foram corrigidos com schemas concretos por operação,
sem `any`, casts ou perda da validação. A confirmação dos tipos continua sendo remota.

A última orientação substitui a integração local: enviar para staging REMOTA e deixar
a branch staging local como estava. Os lotes inéditos de Jornada/Escola não entram
neste envio nem são renumerados. A prévia, sem mexer nas árvores, encontrou44 caminhos
conflitantes, incluindo migrations, e foi descartada. Não houve merge dessa branch.

Ainda exigem retomada: CI completo/tipos/interfaces da composição final, integração
operacional e desempenho no runtime exato; revisão restante da etapa2 de IA, inclusive
financeiro/Marketing; revisão dos últimos lotes de limpeza de gravações/navegação.
Corte privado das demonstrações, template e prova de worker após deploy permanecem
pendentes. Não executar corte com os writers antigos ativos. Preservam-se os gates
comerciais e de histórico descritos abaixo. A revisão completa não está concluída.

Merge de encerramento485f7a3737: snapshot e prazo de consentimento117 preservados
junto com limpeza recebida no remoto; três conflitos conciliados. Focais18/47Members
e12/63Core verdes, com fontes e HTTP externos simulados. Fixtures novas usam a
admissão real antes do ACK. SQL dessa limpeza, tipos e navegador da composição final
continuam pendentes. Nada dessa integração altera a branch staging local.

## Correções qualificadas no código recebido

| Área | Resultado |
| --- | --- |
| Identidade e privacidade | Nome privado separado do apelido público; autoridade atual do responsável/equipe; revogação, suspensão e prazo original conferidos; Mural familiar não expõe rascunhos. |
| Acesso e aprendizagem | Fonte positiva, contexto e continuidade30/90 conservados; retirada de segurança serializa com execução; falha de dependência não concede acesso nem vira inventário vazio. |
| Financeiro | Base única por família, créditos/consentimentos, extras/calendário, saída anual, recuperação e conciliação manual corrigidos; recibos imutáveis, comandos originais e pagamentos incertos preservados. |
| Bônus e Fiscal | Conciliação única por componente, valores líquidos factuais, DPS assinada durável e ajuste explícito de substituição; nenhum valor monetário vem do navegador. |
| Bibliotecas e duplas | Acervo dinâmico, guias e sugestões; páginas completas sem prefixos24/50/200; cursores UTC6 por sujeito/finalidade; sessão do documento e respostas tardias isoladas em Família/Kids. |
| Experiência | Retomada fiel ao progresso, estados de erro explícitos, variante confirmada antes de começar, validação pendente sem falsa conclusão; identidade visual mantida em computador/tablet/celular. |
| Jogo de Treino | Categoria oficial composta no mapa e na prova da paleta; Zappy recebe caminhos completos dos40 blocos, preservando os gates da aula e as três áreas do projeto. |
| Serviço central de IA | Etapa1 com reservas duráveis, custos incertos preservados, CAS e sessão/papel atuais. Etapa2 dos consumidores recebida e em revisão; corte operacional próprio pendente. Nenhum fornecedor real foi chamado no review. |

O [registro de achados](achados.md) contém causa, reprodução, correção e limites de cada bloco.
A [revisão anterior do Admin](../admin-melhoria/revisao-2026-12-04.md) foi preservada; seus resultados
só são reabertos quando há regressão. Não se soma toda repetição de teste como cobertura única.

## Correspondência com a proposta

| ID da proposta | Regra principal | Página | Revisão |
| --- | --- | --- | --- |
| D01 | Duas portas, mesmo produto; interesses sem diagnóstico obrigatório | 9–13, 61 | Portas e contrato comercial conferidos; abertura pública ainda exige aceite final |
| D02 | Cursos diretos e trilhas por referência; progresso pessoal | 23–24, 33–34 | Retomada/estados corrigidos; migração dos cursos parentais/Jornada ainda parcial |
| D03 | Dois adultos e duas crianças, até três extras | 14–18, 48 | Contratos e entregas conferidos; calendário de extras corrigido na FAM-25 |
| D04 | Preços canônicos e mesmos direitos nas duas portas | 45–48 | Preços canônicos/cotação/proporcionalidade qualificados; sem preço duplicado nas portas |
| D05 | Catálogo digital completo e novidades na vigência | 16–19, 34–39 | Catálogo digital coberto pelo contrato; percursos/conteúdo vendável ainda exigem qualificação |
| D06 | Oficinas e serviços por vaga separados | 17–18, 46 | Separação comercial preservada; oficinas completas não recebem aceite nesta revisão |
| D07 | Avulsos preservados e compra redundante bloqueada | 19, 42–45 | Avulso preservado; duplicidade e crédito corrigidos, migração produtiva ainda pendente |
| D08 | Bibliotecas: construção significativa, níveis, variantes e mediação | 35–39 | Player/editorial parciais; fontes e segurança corrigidas, variantes não suportadas sem aceite |
| D09 | Descoberta Kids/Atividades e Família/Aprender/Bibliotecas | 36–39 | Catálogo/guia/sugestão parentais e Para fazer Kids recebidos; paginação, isolamento e duplas corrigidos 75–89; demonstração adulta parcial |
| D10 | Dois responsáveis confirmados, mesma gestão e restrições por criança | 14–16, 60–61 | Autoridade atual e guardas qualificadas; gestão financeira pelo segundo adulto ainda parcial |
| D11 | Nome privado e apelido público, incluindo moderação | 15–16, 31–32, 61 | FAM-01/02 corrigidas; nomes privados e moderação qualificados |
| D12 | Mural adulto e familiar por referência, sem rascunhos expostos | 31–32 | Fonte Auth/Hub e prazo qualificados; FAM-90 remove corte48/96 com páginas, dedup SQL e vida SSR, pendente dos gates finais |
| D13 | Apps separados; Jornada e motores comuns; direitos individuais | 6–8, 65–66 | Separação preservada; Jornada compartilhada parcial e Escola sem aceite |
| D14 | Login adulto e aparelho infantil; entrega segura entre os apps | 16, 63, 65 | Entrega de aparelho servidor/UI13/49; Auth/Study continuam autoridade |
| D15 | Família sucede comunidade adulta e área parental sem perda | 19–21, 62–63 | Renomeação/ponte preservadas; migração/corte produtivos dos avulsos ainda sem aceite |
| D16 | Domínio, recuperação, arquivos e redirecionamentos seguros | 62–63 | R2 real, preflight e chave Admin/Gateway conferidos; domínio/corte produtivo pendentes |
| D17 | Dúvidas privadas sem promessa individual; suporte e proteção próprios | 24, 39–40 | Revisão Admin e caminhos atuais preservados; responsáveis nominais e operação pendentes |
| D18 | Capacidade factual, horas, filas, cobertura e reforço | 54–56, 67 | Revisão Admin referenciada; capacidade observada não equivale a aceite da equipe |
| D19 | Autoria, revisão e continuidade da equipe | 54–56 | Autoria e revisão conferidas no Admin; acordos de equipe/conteúdo fora do aceite de código |
| D20 | Crédito único, primeira base, titular, bônus e reversões | 43–46, 60 | Correções FAM-11/12/13/15/16/19/21/22/25 qualificadas; recorrência zero parcial |
| D21 | Anual com novo aceite; carência, pausa e devolução por componente | 20, 44, 47–48 | Anual/avisos/saída e recuperação corrigidos24/33–74; provedores e abertura mantêm gates próprios |
| D22 | Continuidade 30/90 por fonte; segurança e retenção próprias | 38, 47, 61–63 | FAM-03/04/17 e demos corrigidas;30/90 de cursos adultos novos ainda é gate, sem adaptação fictícia do V1 |
| D23 | Sem produto clínico/instituições; Escola em etapa própria | 6, 58–60, 65 | Escola sem aceite; trabalho local não publicado preservado |
| D24 | Avulsos reais preservados; testes fora de receita/retencão/bônus | 19–20, 63 | Avulsos e filtros conferidos na revisão Admin; migração real ainda não executada |
| D25 | Bolsas próprias preservadas como expansão, sem simular cobrança | 17, 70 | Bolsa independente preservada; não convertida em compra, débito ou bônus |
| D26 | Abertura depende de evidências, sem eficácia ou receita presumidas | 64–71 | Sem aceite de abertura |

## Provas e limites

| Prova | Resultado observado | Limite |
| --- | --- | --- |
| Funnel composto |109 testes/920 verificações | PostgreSQL descartável; inclui fonte Auth/Gateway real, com fornecedores financeiros controlados. |
| Referrals completo |71/433 | Ledger e consumers reais em bancos próprios; sem movimentação financeira externa. |
| Fiscal |88/247 aplicação/HTTP/assinatura e16/75PG | XML e persistência qualificados; não houve emissão/cancelamento real. |
| Leituras/sugestões Members |20/297 na composição75–81 | Auth controlado nessa bateria;201 sugestões e51tentativas reais. |
| Guardas/duplas89 |22/114 em quatro arquivos, mais9/47Study | Mesma TX/prazo e páginas51; o teste preenchido usa a fonte Auth controlada. |
| Auth/Gateway/Members nativos |6/33, incluídos no grupo anterior | Dois GUIDs, login/SID/JWT/guarda reais; password hasher e contas/grants de teste. Não cobre Study infantil/R2/compra. |
| Família e Kids89 |17/94 e50/180 | Componentes reais; transporte e parte do router controlados; wrappers não são casos internos extras. |
| BFF e contrato/política89 |17/62 e3/16 | Borda/cursores/política reais; fontes upstream identificadas como dublês. |
| Mural familiar90 |11/43 SQL e TCP Auth/Hub;15/42 UI/presenter | As provas preenchidas usam Auth de protocolo; a prova TCP usa Auth/Hub nativos e nomes controlados. Inclui49 jogos,100 republicações e troca de seed SSR idêntico. |
| Paleta do Jogo de Treino91 | RED3/2 e GREEN5/6 | Mesma árvore real e catálogo do servidor; prova focal, sem motor/jogo ou login remoto. |
| R2 real na staging | PUT200; troca de bytes400/BadDigest; limpezaHEAD404; preflight204 | Um objeto sintético no bucket testes-privado; não é autoria completa pela interface ou teste de200 MB. |

[Protocolo R2 e fonte oficial](protocolo-r2.md),
[evidência R2](evidencias/r2-protocolo-2026-12-05.json) e
[coerência da chave Admin/Gateway](evidencias/admin-gateway-chave-2026-12-05.json).
Não foi necessário alterar CORS, variável ou bucket de produção. O objeto temporário foi removido.

As capturas do catálogo/guia das bibliotecas em 390/768 px e do checkout em 768 px foram inspecionadas.
O navegador automatizado verifica cinco larguras com CSS/fontes reais e transporte controlado.
O script das duplas alcançou 51 itens por cliques nas rodadas de interfaces b65552664 e 6ea991d13.
Nenhuma dessas provas substitui um tablet físico ou o aceite pedagógico do conteúdo.

## Verificações remotas

- Composição `61c448e45`: CI global47505615964 concluído com sucesso, incluindo deploy-staging.
- Composição `47e9179b1`: todos189gruposStudio foram executados; somente a fixture
  de conflitos antigos reprovou. Corrigida em61c448e45 com prova dos30pares.
  Outros16jobs e todos os serviços passaram. Clássico10mil blocos47501422013 verde.
- Composição `eb244694c`: dezesseis jobs paralelos e todos os serviços passaram;
  o global47496500146 parou no contador antigo dos exemplos, corrigido na FAM-92.
  Tipos completos verdes; diagnóstico SSH47496500161 verde.
- Composição `3bf7ae2f3`: SQL47494277501 **onze grupos verdes** e tipos47494277473
  **cinco grupos verdes**. Global47494277464 cancelado antes de deploy, pois continha a
  mesma omissão comprovada no Estúdio e corrigida na composição seguinte.
- Composição `69b6b9115`: tipos47492851493 e interfaces47492851291 verdes; global47492851285
  passou nos outros dezesseis jobs e nos testes dos serviços, mas falhou na conformidade da
  paleta do Estúdio (FAM-91). SQL47492851323 acusou o isolamento da fixture de prazo do bônus,
  corrigido e qualificado em3bf. Nenhuma dessas falhas recebe aceite por repetição seletiva.

- Composição 6ea991d13: SQL 47479814830, **onze grupos verdes**; interfaces 47479814781,
  **dois jobs verdes**; tipos 47479814884, **cinco grupos verdes**. O CI global 47479814812
  passou nos quatro grupos de tipos, mas falhou na expectativa antiga das permissões do
  Payments no teste do Gateway. Correção local qualificada; nova rodada e deploy pendentes.
- Base 5c68fae3a: tipos 47485685387 e interfaces 47485685418 **verdes**; os dezesseis outros
  jobs do global passaram, mas ci 47485685375 falhou na fixture antiga do worker fiscal.
  Corrigida em 1398f68e6, pacote fiscal 166/519 verde com 18 skips PG; não se declara CI completo.
- Tipos325d9e252:47474470324, **cinco grupos verdes**, antes do delta89.
- SQL67d:47470792469, **onze grupos verdes**; interfaces47470792396, **dois jobs verdes**.
- Imagem/migração Auth 47470792552 e diagnóstico SSH47470792532: **verdes**.
- CI67d47470792507: falhou por inferência na fixture87; restante obsoleto cancelado depois de
  typecheck-3 e ci obrigatório reprovarem. Corrigido eme62bfb641; UI9/70 e tipos focados exit0.
  Não se apresenta essa execução como CI global aprovado.
- O fechamento exige CI global completo, seguido de deploy e leitura dos SHAs/saúde efetivos.
  Push da branch de revisão não implanta o Railway.

Os dados detalhados, snapshots e limites estão em
[evidencias/composicao-2026-12-05.json](evidencias/composicao-2026-12-05.json).

## Implantação e critérios de abertura

O [roteiro financeiro](implantacao-financeira.md) exige Payments antes do Fiscal e retirada do
writer Fiscal antigo antes de iniciar o novo. As contagens lidas na staging eram0, sem claims,
reservas, entregas ou outbox fiscal PENDING/DEAD; são fotografia pontual e precisam de nova
conferência na janela de troca. A barreira do Fiscal foi executada depois dessas leituras: processo antigo retirado e composição61c implantada, com evidências próprias; não repetir a parada sem nova mudança incompatível.

A assinatura familiar permanece fechada por FAMILY_COMMERCE_ENABLED. Esta revisão não emitiu
cobrança, devolução, nota fiscal, e-mail ou mensagem real, nem alterou produção. O teste externo
R2 foi limitado a um arquivo sintético privado no bucket de testes, com limpeza confirmada.

Continuam com critérios próprios, sem serem ocultados como defeitos resolvidos: Jornada/Escola
não publicadas, adapters ainda ausentes do player de bibliotecas, conteúdo vendável/revisão
humana, oficinas completas e vagas, meios de devolução ainda não implementados, migração dos
avulsos/contratos em produção, domínio/redirecionamentos, tablet físico e responsáveis nominais
pelas filas. Custo observado sem medição de Pensa/Mural não equivale a custo total. A direção
precisa qualificar conteúdo, operação e condições comerciais antes de abrir a oferta.

O [histórico preservado](historico-da-revisao.md) mantém as composições anteriores sem misturá-las
com o estado atual. O repasse entre frentes permanece em
[coordenacao-frentes.md](../fase-1/coordenacao-frentes.md).


## Novos lotes recebidos durante a revisão

Os lotes até59ca96370 foram incorporados sem interromper a frente de implementação.
[FAM-94–104](achados.md) registram correções e provas de continuidade/remoção
privada das demos, interface, cotação e paginação avulsa. O corte de emissão
continua fechado até a publicação coerente e a atestação explícita da origem.
A existência do cron e o CAS real foram conferidos separadamente; a integração
completa da nova fila em staging ainda precisa ser registrada após deployment.


### Gates da composição posterior a61c

3a4b4f2cb iniciou os gates completos; tipos apontaram opção Drizzle inválida e
fixtures desatualizadas. Os quatro cenários SQL antigos reprovados eram
expectativas da políticaV4: foram ajustados paraV5 com prova adicional do recibo
privado, preservando os testes históricos. A prova negativa de JSON inválido
aceita a recusa de qualquer um dos dois CHECKs pertinentes, sem relaxar os dados
permitidos. Os quatro cenários foram repetidos em PG real:4/70.

b28ac7b2b passou identidade/comunidade e operação nos tipos; a expansão dos
contratos revelou fixtures adicionais e uma união de DTOs no BFF. A correção
separa o parse dos dois protocolos, sem cast ou remoção da verificação de
owner/demo/step/hash. BFF19/93 e HTTP da loja15/78 verdes. Ainda é necessária
a aprovação completa da próxima composição e sua implantação efetiva.
