# Menu, festas, avisos, esperas e erros: o que muda de função

Data: 24/12/2026. Página 12 do canvas, do Explorador ao Realizador. O desenho melhora em todas as telas; aqui está só o que muda no que o app **faz**.

Onde conferi: `packages/` do app, no commit 82f415fbe8. Para encurtar, `kids/` é `community-kids/src/components/kids/` e `app/` é `community-kids/src/app/(app)/`.

## O que mudou

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Quer sair? | Explorador e Construtor | “Sair” sai no primeiro toque (`kids/user-menu.tsx:492-503` e `:340-352`) | Entra a pergunta “Quer sair agora?”, com “Continuar aqui” e “Sair” | Explorador: “reconhecer como voltar de uma ação”. Construtor: “Ensinar arquivos, salvar e retomar explicitamente” | “Sair” fica logo abaixo de outra opção no menu. Toque sem querer precisa de volta | Ninguém sai no meio de uma atividade sem querer, e a criança lê que o trabalho fica guardado |
| Chamar um adulto, só em parte fechada | Construtor e Inventor | O botão “Ver com o meu responsável” abre direto a página de assinatura, em outra aba (`kids/kids-locked-product.tsx:103-114`) | Antes vem a tela para mostrar a um adulto. A mesma página abre em “Um adulto está aqui” | Construtor: “construir um pedido de apoio com perguntas organizadoras”. Inventor: “Mantenha uma via privada para pedir ajuda” | Quem decide a assinatura é o adulto. A criança não deve cair sozinha numa página de compra | A criança sabe o que fazer e tem o que mostrar. O adulto chega à mesma página de hoje |
| Curso feito | Construtor ao Realizador | Só o Explorador tem a festa (`app/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx:742-764`). Nas outras, a última aula acaba sem falar do certificado | Entra a festa, com a capa, “Próximo curso” e “Pegar o certificado” (este só se o curso tiver) | Construtor: “Descreve uma conquista e um próximo passo”. Inventor: “acompanhar metas próximas com apoio de um plano”. Arquiteto: “Faça acompanhamento por entregas pequenas”. Visionário: “Faça mentoria por marcos de trabalho”. Realizador: “Registra um próximo passo, retoma o trabalho” | O fim de um curso precisa de um fecho e de um caminho claro | A pessoa vê que terminou, acha o certificado na hora e sabe para onde ir |
| Conquista nova | Construtor | Só o Explorador é avisado na hora (`app/cursos/[slug]/aulas/[lessonId]/lesson-player-client.tsx:743-751`) | Entra a janela da conquista no fim da aula | “Reconhecer interesses, avanços e aspectos que deseja desenvolver” | O retorno vale mais perto do que foi feito | A criança liga a conquista ao que acabou de fazer |
| Baú ainda fechado | Construtor ao Realizador | Só o Explorador conta o que falta (`kids/band-tracks/track-chest.tsx:143-145` e `:199-226`). Nas outras há só a frase “Abre quando a unidade terminar” | Tocar no baú diz quantos cursos ou etapas faltam, qual é o próximo e leva até ele | Construtor: “Mantém um registro do que falta”. Inventor: “registrar pendências”. Arquiteto: “registre decisões e pendências”. Visionário: “acompanhar resultados”. Realizador: “Registra um próximo passo, retoma o trabalho” | O baú parece um botão e não responde. Quem toca espera uma resposta | A pessoa sabe o que falta e continua com um toque |
| O tempo está acabando | Construtor ao Realizador, quando há limite de tempo | Aviso no canto que some em 15 segundos (`kids/usage-guard.tsx:103-108`) | O aviso fica até a pessoa tocar em “Certo” | Não exigir: Construtor, “Autonomia completa na organização do tempo e das tarefas”; Inventor, “Organização autônoma de todas as tarefas e compromissos”; Arquiteto, “Planejamento de longo prazo e gestão do tempo já consolidados”; Visionário, “Organização e autorregulação completamente prontas”; Realizador, “Rapidez de resposta” | Aviso que some não serve para quem está olhando o jogo ou o vídeo | A pessoa vê o aviso e escolhe onde parar |
| O tempo de hoje acabou | Construtor ao Realizador, quando há limite de tempo | Um cartão com texto, sem botão (`kids/usage-guard.tsx:284-300`) | Mostra o curso e a aula de amanhã, e o botão leva à escolha de perfis, como no Explorador (`kids/explorador/tempo.tsx:55-119`) | Construtor: “retoma uma criação anterior usando suas anotações ou uma imagem”. Inventor: “retoma o trabalho depois de uma pausa”. Arquiteto: “Observe sua organização para retomar um projeto”. Visionário: “organizar retomadas”. Realizador: “deixe um registro de retomada” | A tela de hoje não tem saída nem diz onde foi que parou | Amanhã a pessoa sabe por onde começar, e outro perfil pode usar o aparelho |
| Sem internet | Construtor ao Realizador | Só o Explorador é avisado (`kids/platform-frame.tsx:47`, `kids/explorador/estados.tsx:161-182`) | Entra a mesma faixa amarela, com as mesmas duas frases | Construtor: “Ensinar arquivos, salvar e retomar explicitamente”. Inventor: “interpretar mensagens são conteúdos a ensinar”. Arquiteto: “Diferencia arquivo local, serviço remoto e conexão de rede”. Visionário: “Explica o que deixa de funcionar sem conexão”. Realizador: “sabe uma ação segura quando o serviço não funciona” | O sistema precisa dizer em que estado está, antes de algo falhar | A pessoa entende por que uma parte não abre e continua no que já está aberto |
| Versão nova | Construtor ao Realizador | Aparece “Ops! Algo deu errado”, e “Tentar de novo” não resolve (`app/error.tsx:64-76`). Só o Explorador tem o aviso certo (`:58`) | Entra “Chegou uma versão nova!”, com “Atualizar” | Construtor: “Escolher entre ajuda, pausa, divisão da tarefa ou nova tentativa”. Inventor: “interpretar mensagens são conteúdos a ensinar”. Arquiteto: “organizar outro caminho se o primeiro não ajudou”. Visionário: “versões, publicação e recuperação”. Realizador: “sabe uma ação segura quando o serviço não funciona” | O botão da mensagem tem que resolver o problema da mensagem | Um toque resolve. Hoje a pessoa tenta de novo sem sair do lugar |
| É preciso entrar de novo | As seis | Quando o acesso vence, o app mostra o aviso de troca de perfil: “Outra pessoa entrou aqui” no Explorador, “O perfil mudou em outra aba” nas outras (`member-shell/src/lib/session-fetch.ts:77-84`, `kids/session-boundary.tsx:11-18`) | Entra uma janela própria, “Entre de novo para continuar”, com o botão “Entrar” | Explorador: “mostre como recuperar um erro de operação”. Construtor: “Ensinar arquivos, salvar e retomar explicitamente”. Inventor: “interpretar mensagens são conteúdos a ensinar”. Arquiteto: “organizar outro caminho se o primeiro não ajudou”. Visionário: “versões, publicação e recuperação”. Realizador: “sabe uma ação segura quando o serviço não funciona” | A mensagem precisa dizer o que aconteceu de verdade | Ninguém se assusta achando que outra pessoa mexeu na conta |
| Não deu para sair, e o baú que não abriu | Construtor ao Realizador | Aviso no canto que some sozinho (`kids/user-menu.tsx:124`, `kids/band-tracks/track-chest.tsx:155`) | Vira janela, com “Tentar de novo” | Construtor: “Escolher entre ajuda, pausa, divisão da tarefa ou nova tentativa”. Inventor: “interpretar mensagens são conteúdos a ensinar”. Arquiteto: “instruções segmentadas permanecem disponíveis”. Visionário: “versões, publicação e recuperação”. Realizador, não exigir: “Rapidez de resposta” | Falha pede uma ação, e a ação fica junto da mensagem | Dá para ler com calma e tentar de novo ali mesmo |

Uma troca que vem de decisão já tomada: na festa do **Explorador**, o Mural sai da lista “o que chegou de novo” (`kids/explorador/momentos.tsx:225`), porque ele já entra na Faísca.

## O que eu tinha desenhado e saiu

- **A internet voltou.** O aviso novo saiu das seis: a faixa amarela já some sozinha.
- **Só para adultos, no Explorador.** O menu volta às cinco opções do app.
- **Pergunta antes de sair, do Inventor em diante.** Para voltar basta tocar no próprio nome (ou pôr o PIN, se a família criou um) (`kids/student-entry.tsx:158-170`).
- **Conquista nova, do Inventor em diante.** Fica como hoje, sem janela.
- **Rostos em “O perfil mudou”, do Construtor em diante.** Volta o botão “Continuar com meu perfil”.
- **Faixa chegando, no Explorador.** O app só mostra essa frase do Construtor em diante.
- **Aniversário em tela separada, do Construtor em diante.** Aniversário e faixa nova são uma festa só, como hoje. Saíram também as novidades que eu tinha listado por minha conta.
- **Resumo do curso (aulas e XP), lista “Guardado neste computador”, botões a mais** em página que não abriu, página que não existe, conquista, ferramenta nova e “Foi além”.

## O que ficou como está

| Página | Faixas | Onde conferi |
|---|---|---|
| Menu da conta, com as mesmas opções | As seis | `kids/user-menu.tsx:288-367` e `:412-504` |
| Menu com grupo aberto, e a gaveta do celular (o Fechar já existia, mas não aparecia) | Construtor ao Realizador | `kids/mobile-nav.tsx:95-162` |
| Esquecer este aparelho | As seis | `kids/user-menu.tsx:226-256` e `:371-403` |
| Não deu para sair; chamar um adulto | Explorador | `kids/user-menu.tsx:257-287`, `kids/explorador/convivio-pecas.tsx:173-199` |
| Apoios: os quatro, na mesma ordem | As seis | `kids/apoios-da-pagina.tsx:46-128`, `ui/src/components/ui/apoios-menu.tsx:28-219` |
| Tem novidade | As seis | `kids/platform-renovation-notice.tsx:60-89` e `:94-170` |
| Aniversário e faixa nova | As seis | `kids/explorador/momentos.tsx:193-270`, `kids/track-celebrations.tsx:178-258` |
| A próxima faixa está chegando | Construtor e Inventor | `app/criar/page.tsx:91` e `:413-418`, `community-kids/src/lib/next-band-tools.ts:47-64` |
| Trilha completa | As seis | `kids/explorador/momentos.tsx:278-322`, `kids/track-celebrations.tsx:261-346` |
| Foi além | Explorador ao Visionário | `kids/explorador/momentos.tsx:324-364`, `kids/track-celebrations.tsx:351-425` |
| Ferramenta nova | As seis | `kids/explorador/momentos.tsx:367-425`, `kids/tools-celebration.tsx:37-121` |
| Curso feito, conquista nova, baú fechado, tempo, sem internet e versão nova | Explorador | `kids/explorador/momentos.tsx:428-573`, `kids/band-tracks/track-chest.tsx:199-248`, `kids/explorador/tempo.tsx:20-119`, `kids/explorador/estados.tsx:126-182` |
| Baú pronto, abrindo e aberto | As seis | `kids/band-tracks/track-chest.tsx:88-103` e `:469-531`, `kids/chest-reward.tsx:19-117` |
| Esperas e demora | As seis | `kids/faixa/esperas.tsx:86-119`, `:216-278` e `:353-433` |
| Página, ou parte dela, que não abriu | As seis | `kids/explorador/estados.tsx:53-81`, `app/error.tsx:64-76`, `kids/home/home-retry.tsx:5` |
| Página que não existe | As seis | `kids/explorador/estados.tsx:84-114`, `app/not-found.tsx:14-32` |
| O perfil mudou | As seis | `kids/explorador/estados.tsx:191-254`, `kids/session-boundary.tsx:11-18` |
| A família acompanha | Explorador ao Visionário | `kids/family-watch-notice.tsx:18-76`, `app/page.tsx:207` e `:340-344` |
| O perfil continua aqui (25 anos) | Realizador | `kids/age-continuation-notice.tsx:6-49` |
| Avisos curtos no canto | As seis | `app/perfil/learner-profile-form.tsx:166`, `kids/explorador/espaco/mudar-nome.tsx:179`, `kids/kids-space-detail.tsx:182`, `kids/use-kids-space-report.ts:55` |
