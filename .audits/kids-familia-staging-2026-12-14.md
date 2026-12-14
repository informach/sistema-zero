# Validação de Kids e Família em 14/12/2026

**Decisão de QA — manter a promoção para produção bloqueada.** A versão compartilhada de staging reproduziu falhas em contas novas. A correção passou por validação isolada e precisa ser conferida depois da implantação. Há dependências de configuração, dados e política na seção final.

Base de código `staging` em `efb8ea4b`. Revisão em `qa/kids-familia-20261214`. O identificador do deploy no Railway e o commit do Git são evidências distintas. Não foi possível confirmar o SHA exato de cada serviço em execução. Nenhuma política, cobrança, permissão ou configuração de produção foi alterada.

## Falhas e correções

| Prioridade | Reprodução e efeito | Mudança e evidência |
|---|---|---|
| Bloqueante | Um adulto novo abre Criar. A primeira concessão de blocos sem vínculo de origem faz o progresso, as missões, o ranking, o avatar e a casa recusarem a leitura com HTTP 409. | A sessão própria é conferida antes de gravar blocos novos. A origem e a concessão ficam na mesma transação. Leituras sem sessão própria não gravam. Reproduzido com Auth e Members em PostgreSQL antes da mudança e coberto em `p1-02-own-gamification.test.ts`. |
| Bloqueante | No fluxo de criação pela conta, o próprio registro da criança passava a contar como histórico de origem desconhecida. Aparelho autorizado e login bem-sucedido seguidos de 409 em progresso e persona. | O Auth envia o instante de criação com precisão de microssegundos. Members registra a origem antes do perfil na mesma transação e o Auth confere o recibo. Testes com admissão simultânea, diferença de um microssegundo, recibo incompleto, histórico prévio e entrada real da criança. A admissão institucional continua separada. |
| Alta | Minha lista de certificados retornava 404. | Rotas privadas de lista e exportação no gateway, com sessão ativa e limite por titular. A lista passou no navegador e pelo gateway. Exportação coberta pelo contrato de rota, sem emissão real em staging. |
| Alta | Links antigos do Kids perdiam a volta para Compras. Parâmetros repetidos podiam quebrar a confirmação e o login. | O proxy do Família reutiliza a lista de destinos do login. Recados exige sessão. Kids reconhece as rotas de estudo e descarta parâmetros inválidos. Testes de redirecionamento e de destinos externos. |
| Alta | Resposta atrasada podia reabrir a área infantil após a confirmação do limite. Ao sair, dois eventos do navegador disparavam duas pausas. | O relógio descarta respostas superadas, envia uma pausa por saída e retoma ao voltar. Testes nas duas ordens de eventos e com resposta tardia. |
| Desempenho | Hidratação repetia a consulta de progresso do adulto. Foco e visibilidade podiam gerar leituras simultâneas de recados. | O progresso inicial fornecido pelo servidor evita a consulta na montagem. Navegação e prêmios continuam atualizando. Consultas simultâneas de recados são agrupadas e descartadas quando a tela sai. |

## O que foi executado

### Staging compartilhado, versão anterior às correções

- Chromium em 390 e 1.366 px nas entradas públicas. Cadastro e boas-vindas de uma conta adulta sintética, preparação familiar, saída, bloqueio de rota sem sessão e novo login. Busca de cursos, busca sem resultados, inclusão em Minha lista, recarga, verificação de persistência e remoção.
- Em 1.280 px, 29 carregamentos com HTTP 200 em 27 rotas autenticadas. A amostra inclui início, progresso, ranking, recados, ajuda, conta, família, responsáveis, duplas, acompanhamento, oficinas, aprender, certificados, bibliotecas, comunidade, mural, desafios, como fazer, avatar, quarto, criar e editores. Sem excesso horizontal detectado. Erros internos ocorreram mesmo com o documento em HTTP 200.
- Tempos do navegador em milissegundos, por posição ordenada arredondada para cima. Primeiro byte com mediana 461 e p95 644. Carregamento com mediana 900 e p95 1.346. Uma máquina, uma conta, cache reaproveitado e duas revisitas. A amostra não mede capacidade sob carga nem prontidão para interagir com os editores.
- A conta de teste não tinha assinatura. O mural restrito recusou acesso. Duas amostras de modelos do avatar e da casa retornaram 200 com conteúdo GLB. O cadastro infantil mostrou “Ainda não disponível” e a resposta da página trouxe responsabilidade e declaração de idade ausentes. A cotação de assinatura retornou 409. Não houve compra, publicação de termos ou aceite em nome de terceiros.

### Versão corrigida em ambiente isolado

Builds dos dois aplicativos e Chromium com Auth, Members, Hub, Institutions, gateway e PostgreSQL locais. O cenário de paridade usa uma conta sintética e o perfil que o Auth admite. O teste agora busca o perfil registrado e trata as boas-vindas no primeiro acesso. A inicialização usa portas distintas, fonte de recados no banco novo e faixa etária consultada nos serviços locais.

| Verificação | Resultado observado |
|---|---|
| Suítes de aplicação | Kids 2.024 aprovados. Família 656 aprovados. Gateway 662 aprovados e 2 ignorados na execução local. |
| Navegador | 17 cenários no Kids e 3 no Família aprovados. Incluem entrada, redirecionamento, controles móveis, progresso do adulto, certificados e negativa do curso adulto para a criança. |
| Banco | 528 testes em 14 arquivos de família e responsáveis, 26 de acesso por aparelho, 18 de admissão no Auth, 17 de admissão canônica no Members e 62 de integração da série P1-02 passaram. Não somar com as suítes de pacote, pois há sobreposição. |
| Arquivos do Estúdio | A prova LG04 recebeu o perfil de teste com faixa habilitada. BFF, gateway HMAC, Members, PostgreSQL e S3rver em loopback passaram por 18 asserções sobre bytes regionais, confirmação perdida, dois escritores, corrupção e exclusão. O armazenamento local é compatível com S3. Não houve prova de gravação no R2 de staging. |
| Criança autenticada | Código de acesso solicitado pelo adulto, resgate pelo navegador e entrada pelo Kids. 19 rotas em 390 e 1.280 px, 38 documentos em HTTP 200 sem excesso horizontal. Inclui editores, perfil, trilhas, criação, recados, oficinas e comunidade. Mural e clube receberam os espaços da carga inicial local. Sem credenciais do R2 privado, os modelos 3D e miniaturas falharam localmente. Sem catálogo completo de aulas publicadas. |
| Tempo de uso | Nas 38 navegações de documento em sequência, ocorrências de 429 do relógio observadas no navegador caíram de 18 para 8. São execuções distintas, sem controle de latência. Em 36 trocas pelos links da interface não houve respostas HTTP de erro e o relógio avançou 15 s entre confirmações. Manter o limite do gateway e repetir sob a carga esperada. |

## Condições para liberar

1. Conferir o CI focado do último commit, integrar em staging e aguardar o CI completo, inclusive navegadores e implantação. Verificar a versão de cada serviço. A atualização de Auth e Members precisa estar completa para o recibo incluir a origem do perfil.
2. Repetir com adulto novo a sequência início → Criar → progresso → ranking → avatar → quarto → certificados. Conferir também uma conta anterior à implantação. Para registros sem origem comprovada, levantar o histórico por domínio e usar o processo de revisão já previsto no sistema. A correção não atribui dados antigos automaticamente.
3. Disponibilizar em staging as versões aprovadas das políticas de responsabilidade e declaração de idade, conferir fonte de acesso e criar a criança pela interface de Família. Validar segundo responsável, limites, alteração e revogação do aparelho, troca de perfil e bloqueio do curso exclusivo do adulto.
4. Se a assinatura fizer parte da liberação, conferir ofertas, configuração do Funnel e meios de pagamento de teste. Validar cotação, pedido, retorno, cancelamento, expiração e restauração dos direitos sem cobrança real.
5. Com dados de teste autorizados, concluir uma aula, retomar em outro dispositivo, emitir e exportar certificado, salvar e reabrir projetos de cada ferramenta, verificar miniaturas e 3D, recados, oficina e moderação. Repetir em celular físico e navegadores suportados. Medir erros, latências de API e renderização com concorrência representativa.

## Verificações complementares

- A primeira correção da origem do adulto causou uma regressão na reserva interna do Estúdio. O teste de PostgreSQL `studio-sealed-writer.test.ts` reproduziu o retorno 403. A reserva da própria conta passou a usar os blocos da faixa Realizador sem gravar uma concessão permanente na ausência de sessão própria. O teste do gravador e os de concessões e rotas passaram. A leitura pura e os critérios para criar uma concessão continuam separados.
- A suíte compartilhada passou com 3.921 testes e três cenários de Docker ignorados. Os três passaram em execução separada. Para a imagem local, o build usou os certificados do ambiente, uma camada de cópia consolidada e leitura dos arquivos pelo usuário do contêiner. O Dockerfile versionado ficou intacto. A repetição do gateway com Redis passou nos 664 testes.
- A conta local emitiu um código que abriu Criar no navegador da criança. O encerramento do acesso devolveu aquele navegador ao login e preservou a sessão do outro aparelho. Um limite de 15 minutos persistiu após recarga e chegou ao Kids com o uso diário descontado. Retirar o limite também se refletiu no Kids.
- A instalação isolada não reproduz todos os serviços de staging. Houve recusas ou indisponibilidade nas consultas auxiliares de responsáveis, exclusões, alterações de consentimento e Arquipélago. Esses fluxos precisam de verificação ponta a ponta com configuração completa.
