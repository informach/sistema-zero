# Revisão completa da implementação da proposta Família

**Em andamento. Não é aceite de publicação, migração ou produção.**

Pedido da direção em 04/12/2026: revisar e corrigir tudo que entrou na staging referente à nova
proposta. A revisão cobre implementação, integração, autorização, dados, operação e experiência;
não transforma módulos futuros não iniciados em entregas concluídas.

## Fonte e composição

- Fonte de produto: `C:/Users/tocha/Downloads/Sistema_Zero_Familia_Proposta_Completa.pdf`, 76 páginas.
- SHA-256 do PDF: `a4255c02316a4c15d14c7f083cc59158a659c87b1a7e82caf166bb94502061bf`.
- Fonte editável versionada: [proposta consolidada](../../propostas/sistema-zero-familia-2026-12-03/index.html).
- Complemento: [decisões técnicas preservadas](../../propostas/sistema-zero-familia-2026-12-03/decisoes-tecnicas-preservadas.md).
- Snapshot remoto inicial: `f8d3b9bbbfcf95ad07797cb9fb294f28a1187986`.
- Snapshot local adicional da Jornada: `26aaf211f`, oito commits ainda sem publicação no início
  da revisão. Sua leitura não autoriza publicar os contratos de banco juntos ou antecipar o
  estágio seguinte. Consultar [recebimento da Jornada](../escola/recebimento-coordenacao-2026-12-04.md).
- Worktree da revisão: `D:/sz-familia-proposta-review-20261204`, branch
  `review/familia-proposta-completa-20261204`. Nenhuma edição na worktree das outras frentes.

O inventário considera as alterações da nova proposta e os consumidores que elas atingem,
inclusive módulos comuns preexistentes. Renomeações, arquivos gerados e melhorias alheias não
são confundidos com funcionalidades de produto entregues. Novos avanços remotos serão
registrados e conferidos antes da integração final.

## Critérios e andamento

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
| D09 | Descoberta Kids/Atividades e Família/Aprender/Bibliotecas | 36–39 | FAM-18 qualificada e FAM-27 Admin paginado; experiência parental de guias/demonstração ainda incompleta |
| D10 | Dois responsáveis confirmados, mesma gestão e restrições por criança | 14–16, 60–61 | Autoridade atual e guardas qualificadas; gestão financeira pelo segundo adulto ainda parcial |
| D11 | Nome privado e apelido público, incluindo moderação | 15–16, 31–32, 61 | FAM-01/02 corrigidas; nomes privados e moderação qualificados |
| D12 | Mural adulto e familiar por referência, sem rascunhos expostos | 31–32 | FAM-05 corrigida; fonte Auth/Hub reais e recusa de prazo qualificados |
| D13 | Apps separados; Jornada e motores comuns; direitos individuais | 6–8, 65–66 | Separação preservada; Jornada compartilhada parcial e Escola sem aceite |
| D14 | Login adulto e aparelho infantil; entrega segura entre os apps | 16, 63, 65 | Entrega de aparelho servidor/UI13/49; Auth/Study continuam autoridade |
| D15 | Família sucede comunidade adulta e área parental sem perda | 19–21, 62–63 | Renomeação/ponte preservadas; migração/corte produtivos dos avulsos ainda sem aceite |
| D16 | Domínio, recuperação, arquivos e redirecionamentos seguros | 62–63 | Qualificação operacional pendente |
| D17 | Dúvidas privadas sem promessa individual; suporte e proteção próprios | 24, 39–40 | Revisão Admin e caminhos atuais preservados; responsáveis nominais e operação pendentes |
| D18 | Capacidade factual, horas, filas, cobertura e reforço | 54–56, 67 | Revisão Admin referenciada; capacidade observada não equivale a aceite da equipe |
| D19 | Autoria, revisão e continuidade da equipe | 54–56 | Autoria e revisão conferidas no Admin; acordos de equipe/conteúdo fora do aceite de código |
| D20 | Crédito único, primeira base, titular, bônus e reversões | 43–46, 60 | Correções FAM-11/12/13/15/16/19/21/22/25 qualificadas; recorrência zero parcial |
| D21 | Anual com novo aceite; carência, pausa e devolução por componente | 20, 44, 47–48 | Anual/avisos/âncora/retorno FAM-24 corrigidos; saída anual sob revisão33–40/41 |
| D22 | Continuidade 30/90 por fonte; segurança e retenção próprias | 38, 47, 61–63 | FAM-03/04/17 corrigidas; início atômico e30/90 por fonte qualificados |
| D23 | Sem produto clínico/instituições; Escola em etapa própria | 6, 58–60, 65 | Escola não iniciada |
| D24 | Avulsos reais preservados; testes fora de receita/retencão/bônus | 19–20, 63 | Avulsos e filtros conferidos na revisão Admin; migração real ainda não executada |
| D25 | Bolsas próprias preservadas como expansão, sem simular cobrança | 17, 70 | Bolsa independente preservada; não convertida em compra, débito ou bônus |
| D26 | Abertura depende de evidências, sem eficácia ou receita presumidas | 64–71 | Sem aceite de abertura |

## Método de correção e validação

1. Conferir requisito, código e consumidores; separar defeito reproduzível de módulo não iniciado.
2. Registrar causa, efeito observável, severidade e escopo do achado. Os R01–R17 e C01–C13 da
   [revisão do Admin](../admin-melhoria/revisao-2026-12-04.md) só são reabertos se houver regressão.
3. Reproduzir cada defeito antes de alterar; corrigir no domínio dono e testar a regressão e os
   consumidores afetados, sem afrouxar autorização ou afirmar integração por um dublê.
4. Rodar testes focados em série e usar os gates do repositório para tipos, SQL e navegador.
   Manter a identidade visual de cada espaço e exercitar os fluxos críticos suportados.
5. Fazer revisão independente das correções, incorporar avanços remotos e qualificar a composição
   final. Preservar a ordem das migrations e a execução saudável do CI/deploy.
6. Entregar os achados corrigidos e suas provas, os limites reais e a matriz atualizada. Não declarar
   pronta a proposta completa, Escola ou Jornada enquanto seus aceites estiverem abertos.

Sem produção, cobrança, envio real de mensagens ou consulta a dados de clientes nesta revisão.
Dados sintéticos e bancos locais descartáveis não representam aceite de fornecedores externos.

Composição adicional recebida: remoto `f442cc3a4`, com primeira mensalidade reduzida pelo crédito
e autorização do titular do outro adulto; merge `ab0288852`. Migrations Funnel0033/0034 preservadas.
CI do snapshot096: nove jobs SQL e cinco de tipos verdes; CI global encontrou um teste antigo
de identidade pública que ainda esperava o nome privado. Ajustado para o contrato de apelido
(sem fonte Auth, `nickname: null`), com regressão própria verde. Deploy não foi aprovado por esse run.

A matriz descreve o trecho efetivamente recebido e seus limites; não é aceite integral da oferta.
Aceite das regras na primeira participação implementado e qualificado (FAM-26); navegador no CI. Conteúdo
vendável, integrações de fornecedores, dispositivos físicos, domínio e revisões humanas mantêm
gates próprios. Os achados corrigidos e os ainda abertos estão no relatório adjacente.


Recebimentos adicionais desta rodada:683d308ab(mensalidade de extras),b01a21f5f(Conta/retirada) e
1a2fbc8ee(duas páginas de oferta) preservados na composição. As páginas novas estão404 por padrão
via FAMILY_COMMERCE_ENABLED. O destino /conta/assinar entrou depois, emeb66c896d, com BFF e acompanhamento. A abertura
das portas permanece BLOQUEADA até o aceite integrado do checkout e das condições financeiras;
prova visual das páginas sem navegar o destino não é aceite de compra. Não desativar essa cerca
para demonstrar uma venda. A variável só pode ser habilitada no roteiro de abertura qualificado.

FAM40 integrada43fcbd730(execução financeira única), FAM41 integrada29268beb0(indicadores de caixa),
FAM43/44/45 integradas7ff1a5ab8+d2b76deea(autoridade/lista/estado na Conta). Não foi feito PUT Efí,
cobrança ou estorno real. Detalhes e limitações ficam em achados.md.


Recebimento adicional eb66c896d/6f07c92ee integrado emb737c6321: checkout na Conta (Pix/cartão),
crédito e acompanhamento. Revisão inclui novos riscos de sessão/aceite, sem considerar uma tela
nova como autorização de venda. Extensão49 à criação durável e composição51 integradas, com105/807 SQL verdes.
FAM52–55 qualificadas em23/304 BFF/UI. Referrals38 e seu tail58 qualificados em70/427 SQL locais.
Setup de família56 e a nova conciliação manual59/60 ainda estão em fechamento. O relatório marca separadamente código corrigido, prova simulada,
integração local com banco/serviços reais e aceite operacional ainda ausente.


Verificação antecipada779735148 (branch de revisão, sem deploy): interfaces e cinco grupos de tipos
rodaram; quatro grupos verdes, financeiro apontou erros de composição que foram corrigidos e
aguardam repetição. As duas páginas de oferta tiveram build Astro real e checks em cinco larguras;
artefatos pais390/Kids1440 foram inspecionados visualmente pela coordenação. Novo browser do
checkout usa componentes, fontes e CSS reais com transporte controlado e está incluído no gate.
Nenhum desses resultados é teste físico de tablet ou prova de pagamento na operadora.


## Estado atual da composição em05/12

Recebidos até7ed8be17f. Branch de revisão remota08f2546d0 inclui setup56/61, retomada63,
proteções62/64, fechamento59/60, consulta readonly66 e lote de trilhas editoriais. Referrals69
preserva as migrations remotas e usa a conciliação única por componente;71/433 SQL locais verdes.
Interface do checkout em768px foi inspecionada visualmente com CSS/fontes reais, sem overflow;
a prova automatizada cobre cinco larguras. Transportes controlados não equivalem a operadora.

Permanecem em correção65–68 (fila de extras, autoridade, prova de encerramento, comando/paginação)
e70–72 (DPS assinada imutável, DTO financeiro estrito e substituição só pelo ajuste comprovado).
O CI08f confirmou SQL de Referrals/Payments/Funnel, mas tipos encontraram quatro erros em fixtures:
JSON unknown no teste Auth e retornos booleanos de métodos opcionais de revisão. Corrigidos com
validação de recibo e contratos corretos, sem casts de fuga; repetição cloud pendente.

A inspeção Railway somente leitura confirmou Payments ainda no SHA d7b33ee (03/12), anterior ao
produtor de conciliação manual. Auth também continua nessa versão, com falha posterior de healthcheck.
Push da branch de revisão não implantou esses serviços. O fechamento inclui CI composto e confirmação
do ambiente; enquanto isso, esta revisão continua em andamento. Evidência detalhada e limites em
[evidencias/composicao-2026-12-05.json](evidencias/composicao-2026-12-05.json).
