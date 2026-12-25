# 7. Aula: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador em `gen/t7-aula.mjs`; a Faísca, na parte 4, em `../faisca-uniformizacao-2026-12-24/gen/p7-aula.mjs`.
O ambiente da aula continua um só para as seis faixas. Abaixo está cada função que muda, com o que o Guia de Perfis Pedagógicos diz daquela faixa.
Os caminhos `kids/`, `aulas/` e `shell/` querem dizer `packages/community-kids/src/components/kids/`,
`packages/community-kids/src/app/(app)/cursos/[slug]/aulas/[lessonId]/` e `packages/member-shell/src/`.

## 1. O que mudou

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Resposta do projeto (ProjetoFalta, ProjetoIsso) | Arquiteto | O resultado aparece só na lista de objetivos. A faixa do pé para no Inventor (`aulas/lesson-player-client.tsx:652-680`) | A mesma faixa do pé, verde ou amarela, com o próximo passo | "Ofereça crítica específica e possibilidade de revisão" | A resposta fica sempre no mesmo lugar, perto do botão que a pessoa vai usar | Vê na hora se passou e o que rever, sem procurar na lista |
| Resposta do projeto | Visionário | Igual ao Arquiteto (`aulas/lesson-player-client.tsx:405`, `652-680`) | A mesma faixa do pé | "Ofereça devolutivas sobre critérios" | O resultado vem junto do critério que falta | Entende qual critério falta e escolhe como resolver |
| Resposta do projeto | Realizador | Igual ao Arquiteto (`aulas/lesson-player-client.tsx:405`, `652-680`) | A mesma faixa do pé | "Dê devolutivas sobre ações específicas, com oportunidade de revisão" | O retorno e o "Testar de novo" ficam juntos | Quem está começando sabe o que fazer depois de verificar |
| Alto da aula | Visionário | Só voltar ao curso e a barra com o número (`shell/lib/lesson-progress.ts:26-75`) | Entram o nome da aula e "Parte 1 de 5" | "Faça mentoria por marcos de trabalho" | Cada parte vira um marco com nome, visível o tempo todo | Sabe em que etapa está e quanto falta |
| Alto da aula | Realizador | Igual ao Visionário (`shell/lib/lesson-progress.ts:26-75`) | Entram o nome da aula e "Parte 1 de 5" | "Se há interrupções frequentes: deixe um registro de retomada" | Quem volta depois de dias reconhece o lugar sem abrir a lista | Retoma de onde parou sem reler a aula |
| "Como fazer" no alto | Visionário | A página existe, mas a aula não leva a ela. O Arquiteto já tem o botão (`kids/arquiteto/arquiteto-aula.tsx:77`) | Entra o botão, que abre em outra aba | "Mantenha tutoriais de entrada e consultas" | A consulta fica a um toque, sem perder a aula aberta | Tira a dúvida e volta para o mesmo ponto |
| "Como fazer" no alto | Realizador | Igual ao Visionário | Entra o botão, que abre em outra aba | "Ensine procedimentos desconhecidos e preserve recursos de acessibilidade e referência" | Não supõe que a pessoa adulta já conhece a plataforma | Quem nunca usou acha a explicação sem sair da aula |
| "O que você fez", no fim da aula | Visionário | Não existe (`shell/components/lesson-ui/celebration.tsx:60-216`). O Arquiteto já mostra os objetivos cumpridos (`kids/arquiteto/arquiteto-aula.tsx:180-200`) | Entra a lista dos objetivos cumpridos na última verificação. Some na aula sem projeto | "documentar decisões de modo recuperável" | O fim mostra trabalho feito, além de pontos | Tem um registro curto do que conseguiu |
| "O que você fez", no fim da aula | Realizador | Não existe (`shell/components/lesson-ui/celebration.tsx:60-216`) | A mesma lista | "construir registros úteis para retomar" | Um resumo curto, no momento em que a pessoa costuma parar | Lembra o que já fez quando voltar |
| O projeto não foi (AulaEntregaNao) | Explorador | Só a mensagem "Não foi possível enviar o projeto. Tente de novo." (`shell/components/studio/studio-block.tsx:1166`) | Entra "Chamar um adulto" ao lado de "Tentar de novo" | Não exigir "regular a frustração sem ajuda" | Se tentar de novo não resolve, existe um segundo caminho | A criança não fica presa num erro que não é dela |
| Falta confirmar o nome (AulaCertificadoNome) | Explorador | Só o texto pedindo o responsável (`shell/components/certificate-block.tsx:101`) | Entra "Chamar um adulto" | "Reconhece uma situação que precisa de adulto" | O botão faz o que o texto pede | O certificado sai mais rápido, com a pessoa certa ajudando |
| Meta do quiz | Construtor | "Meta: 60% de acertos" e "Você acertou 33%" (`shell/components/lesson-ui/quiz.tsx:237`, `282`, `312`) | "Meta: acertar 2" e "Você acertou 1 de 3". A conta do sistema é a mesma | Não presumir "domínio completo de frações ou porcentagem" | O número na tela é o que a criança pode contar | Entende a meta sem precisar de uma conta que ainda está aprendendo |
| Trazer a outra versão? (DuasVersoes) | Construtor | Só texto, com Cancelar e Trazer (`shell/components/studio/studio-block.tsx:1978-2001`, `shell/lib/lesson-copy.ts:523-528`) | Entram a figura e a hora das duas versões, que o Explorador já mostra (`shell/components/lesson-ui/duas-versoes-explorador.tsx`) | "salvar versões identificáveis" | Reconhecer pela figura é mais fácil do que decidir por um texto | Escolhe a versão certa sem adivinhar |
| Trazer a outra versão? | Inventor | Igual ao Construtor | A mesma mudança | "preserve versões para comparação" | As duas ficam lado a lado | Compara antes de trocar |
| Trazer a outra versão? | Arquiteto | Igual ao Construtor | A mesma mudança | "organizar versões" | A hora mostra qual é a mais nova | Não troca o trabalho novo pelo antigo |
| Trazer a outra versão? | Visionário | Igual ao Construtor | A mesma mudança | "Ensinar o fluxo de arquivos, versões, publicação e recuperação" | A recuperação fica clara na própria janela | Recupera o trabalho com segurança |
| Trazer a outra versão? | Realizador | Igual ao Construtor | A mesma mudança | "Encontra a versão pretendida" | Não exige saber como a plataforma guarda | Acha a versão que queria e continua |

### O que falta, os objetivos e a ajuda (25/12/2026)

A Helena pediu avisos e objetivos que a Faísca e o Explorador entendam sem ler, viu as telas prontas e aprovou. Também aprovou a ajuda no pé nas sete faixas. As tabelas valem para as sete, com a Faísca.

| Página | Faixa | Como era | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| O que falta para seguir (pé da aula) | Faísca | A frase "Para seguir: veja o vídeo até o fim (você já viu 40%)", com Ouvir | Um caminho de desenhos, com a palavra do bloco embaixo e o Ouvir. O trilho enche com o vídeo | "manter imagens visíveis"; não fazer "da leitura a porta de acesso à tarefa" | O desenho do pé é o mesmo do bloco na tela: a criança liga um ao outro | Sabe o que fazer sem ler |
| O que falta para seguir | Explorador | A mesma frase | O mesmo caminho, menor | "encontre o objetivo em uma imagem ou demonstração, antes de testar a leitura da instrução" | A palavra fica embaixo do desenho, como apoio a quem está aprendendo a ler | Vê o que já fez e o que vem depois |
| O que falta para seguir | Construtor | A frase com a porcentagem | O caminho e uma frase curta, sem porcentagem | Não presumir "domínio completo de frações ou porcentagem" | A barra mostra a quantidade que o número escondia | Entende quanto falta do vídeo |
| O que falta para seguir | Inventor ao Realizador | Só a frase com a porcentagem | O caminho, a frase e a porcentagem | "Faça mentoria por marcos de trabalho" (Visionário) | Os passos da parte ficam à vista de uma vez | Planeja a parte, em vez de descobrir um passo por vez |
| Falta ver o vídeo (aviso em cima da atividade) | Faísca, Explorador e Construtor | "Você já viu 40% do vídeo" | Uma barra que enche. O número entra no Inventor | Os mesmos trechos | A mesma medida, no aviso e no pé | Não depende de porcentagem |
| Objetivos do projeto | Faísca e Explorador | Frases com um círculo e a conta "1 de 2" | Cada objetivo em figuras: o personagem e os blocos. Um Ouvir em cada um. A figura nunca entrega a seta nem o número certo | Os mesmos trechos do caminho | As figuras são as dos blocos que a criança usa na mesa | Acha o bloco pela figura, sem ler a frase |
| Objetivos do projeto | Construtor ao Realizador | Frases com a conta | Entra a barra com uma parte por objetivo, e "Passou" ou "Ainda não" | "Ofereça devolutivas sobre critérios" (Visionário) | O que falta aparece antes de abrir a lista | Vê de longe quanto o projeto já cumpre |
| Pedir ajuda | Explorador, Construtor e Inventor | No alto da aula | No pé, ao lado do botão de seguir, como já era na Faísca e do Arquiteto em diante | Muda só o lugar | O mesmo botão no mesmo lugar nas sete faixas, perto de onde a criança trava | Não precisa procurar a ajuda quando muda de faixa |

## 2. O que ficou como está

Aqui só o desenho melhora. A função é a de hoje.

| Página | Faixas | Onde conferi |
|---|---|---|
| Vídeo e atividade | As seis | `aulas/lesson-player-client.tsx:276-650` |
| Falta ver o vídeo | As seis | `shell/components/lesson-video-gate.tsx`, `shell/lib/video-gate-copy.ts` |
| Aula em preparo | As seis | `shell/components/lesson-ui/blocks.tsx:261-290` |
| Resposta da atividade | As seis. A resposta já existe dentro da atividade e passa para o pé | `aulas/lesson-player-client.tsx:652-680` |
| Quiz do Explorador | Explorador | `shell/components/prediction-quiz.tsx:300-720` |
| Quiz com abertura, revisão, fim e pausa | Construtor ao Realizador. A meta em porcentagem continua do Inventor em diante | `shell/components/lesson-ui/quiz.tsx:230-320`, `shell/components/lesson-ui/quiz-review.tsx` |
| Estúdio na aula e Verificar projeto | As seis | `shell/components/studio/section-project-check.tsx`, `shell/components/studio/studio-block.tsx` |
| Seu plano e previsão antes de rodar. Lista de conferência no Construtor, Investigação e diário no Inventor | Explorador, Construtor e Inventor | `aulas/lesson-player-client.tsx:607-650`, `kids/inventor/inventor-aula.tsx:34` |
| Sem internet e guardando | As seis. O aviso é o mesmo, maior | `shell/components/lesson-draft-status.tsx`, `shell/components/lesson-sections.tsx:1503` |
| Recomeçar e Trazer o que você enviou | As seis | `shell/components/studio/studio-block.tsx:1944-1965`, `2003-2024` |
| Enviar o projeto | As seis. "Casos de teste" só no Arquiteto. No Explorador, a pergunta é "Como foi montar o seu jogo? (opcional)", já decidida pela Helena | `shell/components/studio/studio-block.tsx:1809-1922`, `shell/lib/lesson-copy.ts:441-456` |
| Projeto enviado | Explorador com janela. As outras com o selo e "Enviar de novo" | `shell/components/studio/studio-block.tsx:1924-1940` |
| Materiais | As seis | `shell/components/lesson-ui/blocks.tsx` |
| Certificado | As seis, com o número. No Realizador, só o texto muda: não manda pedir ao responsável | `shell/components/certificate-block.tsx:60-255` |
| Pedir ajuda | Explorador com quatro respostas e "Chamar um adulto". As outras com uma pergunta e "Enviar para a equipe"; o campo sai do pé e abre em janela | `kids/explorador/ajuda-da-aula.tsx`, `shell/components/lesson-sections.tsx:1111-1143`, `1292-1375` |
| Lista de aulas | As seis | `shell/components/lesson-ui/outline.tsx` |
| Aula trancada | Explorador vai para a aula que falta. As outras voltam ao curso | `kids/kids-locked-lesson.tsx` |
| Fim da aula, Explorador ao Inventor | Os números e a pergunta final de cada faixa | `kids/explorador/explorador-aula.tsx:455-600` |
| Fim da aula, Arquiteto | Liga, "O que você fez" e "Ver meu jogo" | `kids/arquiteto/arquiteto-aula.tsx:84-230` |
| Fim da aula, Visionário e Realizador | Moedas, dias, progresso do curso e "Ficar nesta aula" continuam. XP no alto e "Ver meu jogo" não entram | `shell/components/lesson-ui/celebration.tsx:60-216` |
| Foi para o Mural | As seis | `shell/components/lesson-ui/mural-celebration.tsx:20-130` |
| Avaliar o curso | Explorador com respostas de tocar. As outras com os cinco passos de hoje | `shell/components/lesson-ui/avaliar-curso-explorador.tsx`, `shell/components/lesson-ui/course-rating-flow.tsx` |

## 3. O que saiu da prancha por não ter base

- **Janela para confirmar a saída da aula:** não existe em nenhuma faixa. O X leva direto ao curso, e o trabalho já fica guardado.
- **"Copiar link" no certificado da aula:** hoje existe só na página de certificados.
- **"Tentar de novo" no aviso de sem internet:** a volta é sozinha nestas faixas.
- **Os quatro motivos no pedido de ajuda do Construtor em diante:** são do Explorador.

## 4. Faísca

O alto com três estrelas, a faixa do pé, "Verificar projeto" azul e a festa do fim são os de hoje (`kids/faisca/faisca-aula.tsx`, `shell/lib/lesson-copy.ts:407`). O que muda:

| Página | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|
| Me ajuda (AulaAjuda) | Um campo de escrever, com Falar (`shell/components/lesson-sections.tsx:1291-1375`) | Três figuras para tocar, Falar e "Chamar um adulto" | "Permitir resposta oral, por escolha, desenho" | Tocar numa figura não depende de escrever | Pede ajuda sozinha |
| Avaliar o curso | Cinco passos com estrelas e texto (`shell/components/lesson-ui/course-rating-flow.tsx`) | Uma pergunta, com três rostos e Falar | O mesmo trecho | Uma escolha por tela | Dá a opinião sem ler cinco telas |
| Trazer a outra versão? (DuasVersoes) | Só texto (`shell/components/studio/studio-block.tsx:1978-2001`) | As duas figuras lado a lado e "Chamar um adulto" | "manter imagens visíveis" | Reconhecer é mais fácil do que ler | Escolhe o desenho certo |
| Aula trancada | Só "Voltar ao curso" (`kids/kids-locked-lesson.tsx:55-81`) | "Ir para a aula" que falta, como no Explorador | "resultados fáceis de perceber" | Um botão leva ao próximo passo | Não precisa procurar a aula na lista |
| O projeto não foi | Só a mensagem (`shell/components/studio/studio-block.tsx:1166`) | "Tentar de novo" e "Chamar um adulto" | "Priorizar exploração acompanhada" | Há um segundo caminho | Não fica presa no erro |
