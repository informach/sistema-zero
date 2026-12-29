# Baseline da implementação

Fotografia UTC: 2026-11-30T00:22:10.155438+00:00.

- Checkout isolado: `C:/Users/tocha/projects/sistema-zero-fase1-20261129`, HEAD destacado.
- Base inicial da staging: `9466bba59773c1fd8ef8bdf15421e54308227acf`.
- Main observada: `f45209fca800525e6e819ce1102ead68dc14278d`. O plano histórico partiu de `7fe1073a8f918782aa55369b885a5bfe5d4441fe`.
- SHA256 dos contratos documentais: `ea39e5fa309746aed052dd3717426328886a35493d6a235f385e498ac732f831`.
- SHA256 da matriz de reaproveitamento: `4155a90f5999558316996edd9b217cb4538d5d77944ccb89448f9ce4f7b83ddd`.

A revisão dos lotes anteriores corrigiu 13 achados. A bateria SQL dos seis serviços do commit9466 foi aprovada; o grupo de tipos identidade/comunidade também passou após o ajuste da fixture. O CI global e o rollout canônico ainda estavam em andamento nesta fotografia. Isso não é apresentado como homologação final.

## Direitos produtivos observados

A [evidência de leitura](inventario-producao.json) contém agregados sem nomes, emails, identificadores de contas/perfis, documentos ou credenciais. As consultas foram feitas em transações READ ONLY, uma conexão por serviço, prazo máximo de8s por consulta. Não houve alteração de aplicação, dados, variáveis ou deploy de produção.

Auth:47 contas ativas (46 clientes e1superadmin),14 perfis ativos/prontos vinculados a13 proprietários. Não usar a família de refresh tokens como família comercial. O backfill preservará esses IDs e resolverá a entidade familiar pelo mapeamento explícito.

Members:132 concessões, distribuídas em39 grupos por produto, fonte, situação e política congelada. Há direitos vitalícios e concessões manuais além de recorrência. Não calcular o legado somente pelo catálogo atual nem pelo status da assinatura.

Desafio adulto:6 contas com6 concessões ativas;5 têm política de30dias,1 tem política de6meses. A maior validade observada é28/05/2027. A hipótese de quatro compradores que perderiam todo acesso em30dias não se confirmou. A área adulta não será removida emP1; retirada emP2 exige cumprir direitos ou alternativa individual aceita.

Catalog:19 ofertas, com estado, duração, recorrência e fulfillment fotografados. O anual atual é uma assinatura recorrente; o anual antecipado proposto é outro contrato. Nomes históricos de URL como30dias ou1ano não comprovam a duração atual; vale a política congelada da compra.

Payments:34 cobranças registradas (27 pagas,4pendentes,3falhas) e2assinaturas ativas. São contagens dos registros, sem tentativa de cobrança, cancelamento ou consulta ao provedor financeiro.

Oficinas:0 inscrições e0 registros de presença no momento observado. Criações compartilhadas têm registros reais; preservar o protocolo de arquivos, inclusive Studio/Pinta, ao substituir recursos declarados sem uso. Metadados não são prova suficiente de ausência de Python; não apagar projetos ou infraestrutura compartilhada com base nisso.

## Limites desta unidade

Esta fotografia inicial foi ampliada pela [revisão da baseline](baseline-revisao.json): main `6e5a593af4a261255d79e1c88db2d4745a4dda9b`, 36 arquivos alterados classificados e 22 fontes visuais com hashes. A observação inicial não é reescrita como se tivesse ocorrido depois.

O [inventário dos recursos](inventario-recursos.json) consultou45tabelas:18live vazias e27do Arquipélago. A direção confirmou que os dois saves do Arquipélago são testes da equipe, inclusive a conta tecnicamente customer; substituição limpa sem compatibilidade artificial. Os56manifests principais registrados do Studio foram lidos sem executar programas:40JavaScript,0Python explícito,16não classificados,0ilegíveis ou hashes divergentes. Isso não é uma varredura de arquivos pessoais não indexados. Preservar os dados/protocolos dos módulos compartilhados; não inventar um adaptador Python legado.

O [catálogo visual](catalogo-visual.md) registra a identidade própria de cada espaço e as 15 capturas da main congelada, aprovadas pelo ensaio automatizado e inspecionadas tecnicamente. O [registro dos contratos](contratos-runtime.md) identifica produtores, consumidores, autorização, erro e retomada sem chamar fundações de fluxos completos. P1-01 está [concluída e revisada](fechamento-p1-01.md); P1-02/03 não estão concluídas. Esse fechamento não é aprovação da oferta nem de telas futuras.
