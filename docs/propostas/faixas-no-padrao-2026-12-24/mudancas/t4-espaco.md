# 4. Meu espaço: o que mudou de função

Data: 24/12/2026. Faixas: Explorador ao Realizador. Pranchas em `gen/t4-espaco.mjs`.
Perfil, conquistas, dias seguidos, Do meu jeito, diário, nome, personagem, quarto, certificados, ranking e a porta do Arquipélago.
Os caminhos `app/`, `kids/` e `shell/` querem dizer `packages/community-kids/src/app/(app)/`, `packages/community-kids/src/components/kids/` e
`packages/member-shell/src/`.

## 1. O que mudou

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Conquistas, Dias seguidos e Do meu jeito | Construtor | Tudo numa página só, muito comprida (`app/perfil/page.tsx:185-431`) | Cada assunto ganha a sua página, com uma porta em Meu espaço. O Explorador já é assim | "Se se perde entre muitas partes: isole" | Um assunto por página, e a porta diz o que tem dentro | Acha o que procura sem rolar a página inteira |
| As mesmas três | Inventor | Igual ao Construtor | As mesmas páginas | Não exigir "acompanhar muitas novidades simultâneas" | Menos coisa disputando a atenção na mesma tela | Vê primeiro o que é dela e entra só no que quer |
| As mesmas três | Arquiteto | As partes ficam num bloco que abre e fecha, na mesma página (`app/perfil/page.tsx:264-304`) | As mesmas páginas | "Se a ferramenta consome toda a atenção: simplifique a operação" | Grupos com título e endereço próprio, no lugar de um bloco comprido | Chega direto na parte que quer mudar |
| As mesmas três | Visionário | Igual ao Arquiteto | As mesmas páginas | "Use sínteses" e "consultas disponíveis durante a execução" | Resumo primeiro, detalhe ao abrir | Lê o resumo em segundos e abre só o que interessa |
| As mesmas três | Realizador | Igual ao Arquiteto | As mesmas páginas | "Apresente partes compreensíveis" | Nada fica guardado num bloco fechado, e cada porta tem nome por extenso | Quem tem pouca prática com computador não precisa procurar |
| Conquistas: o que falta | Construtor | Só as duas próximas aparecem, e a explicação só surge com o mouse em cima (`kids/badge-showcase.tsx:15`, `42`, `95`) | Cada conquista diz o que fazer e quanto falta, como "5 de 7". "Ver todas" abre a lista | "Mantém um registro do que falta" | O que já foi e o que falta aparecem separados, sem depender do mouse | Sabe o próximo passo de cada conquista |
| Conquistas: o que falta | Inventor | Igual ao Construtor | O mesmo | "acompanhar metas próximas com apoio de um plano" | A barra mostra o avanço de cada meta | Escolhe uma meta e acompanha |
| Conquistas: o que falta | Arquiteto | Igual ao Construtor | O mesmo | "registre decisões e pendências" | A pendência fica escrita, sem ter de abrir nada | Planeja o que fazer primeiro |
| Conquistas: o que falta | Visionário | Igual ao Construtor | O mesmo | "Reconhecer forças e necessidades com exemplos, sem reduzir-se a desempenho ou comparação" | A medida é a da própria pessoa, sem lugar em lista | Vê o avanço dela, sem se comparar |
| Conquistas: o que falta | Realizador | Igual ao Construtor | O mesmo | "reduzir dependência de memória" | O número fica à vista | Volta depois de semanas e entende onde estava |
| Meu diário: página própria | Inventor | Um cartão no meio do perfil, com os cinco últimos testes (`kids/inventor/inventor-espaco.tsx:24-112`) | Página própria, com "O que eu achava" e "O que aconteceu" lado a lado. O app já guarda os dois (`lib/diario-de-testes.ts:41-62`) | "Observe como registra uma hipótese e retoma o trabalho depois de uma pausa" | A comparação fica lado a lado, sem precisar lembrar | Aprende com o teste e acha os mais antigos |
| Meu diário | Arquiteto | Some ao sair do Inventor. Já combinado com a Helena | O diário continua, em tabela | "registre decisões e pendências" | O registro continua no mesmo lugar | Não perde o hábito nem o que já anotou |
| Meu diário | Visionário | Não existe. Já combinado com a Helena | O diário continua, em tabela | "documentar decisões de modo recuperável" | Resumo em linhas, com o resultado à direita | Recupera o motivo de uma escolha antiga |
| Meu diário | Realizador | Não existe | O diário continua, em tabela | "Usar registros para retomar uma tarefa e reduzir dependência de memória" | O registro é da pessoa, fica guardado e tem data | Retoma o trabalho depois de uma pausa |
| Como prefiro receber ajuda | Arquiteto | Só no Inventor (`app/perfil/page.tsx:232-246`). Já combinado com a Helena | As três escolhas continuam: primeiro um exemplo, explicação falada, ajuda só por mensagem | "Pergunte como deseja receber ajuda" | A escolha fica em Do meu jeito, junto dos outros apoios | Pede ajuda do jeito dela, sem se expor |
| Como prefiro receber ajuda | Visionário | Não existe | As três escolhas continuam | "Pedir apoio e esclarecer como deseja participar" | Crescer não tira apoio | Diz uma vez e não precisa explicar de novo |
| Como prefiro receber ajuda | Realizador | Não existe | As três escolhas continuam | "Pergunte quais apoios, limites de exposição e meios de comunicação a pessoa prefere" | A pergunta fica escrita, com palavras do dia a dia | Recebe ajuda em particular e no formato que entende |
| Posição na liga "Só para mim" | Visionário | Só o Arquiteto escolhe (`kids/platform-preferences.tsx:108-122`). O servidor já respeita a escolha em qualquer faixa | A escolha continua | "Conheça suas preferências de privacidade" | Quem decide o que os outros veem é a própria pessoa | Usa a liga sem aparecer para a turma |
| Posição na liga "Só para mim" | Realizador | Não existe | A escolha entra, com o texto "Mostrar na lista" | Não exigir "Exposição pública, competição" | O mesmo lugar e a mesma forma do Arquiteto | Participa sem ser vista |
| Certificado aberto na tela, "Mostrar" | Explorador | Só dá para baixar o arquivo (`kids/explorador/espaco/certificados.tsx:128-140`) | "Mostrar" abre o certificado grande na tela | Cuidado para não "Presumir familiaridade com todos os dispositivos" | Ver não depende de abrir um arquivo | Vê o que ganhou com um toque e mostra em casa |
| Certificado aberto na tela | Construtor | Uma lista de texto com "Baixar PDF" (`shell/components/own-certificates.tsx:216-246`) | A mesma janela, com a capa do curso na lista | Não exigir "Domínio de atalhos, exportação, formatos" | A figura vem antes do arquivo | Reconhece o curso pela capa e vê na hora |
| Certificado aberto na tela | Inventor | Igual ao Construtor | A mesma janela | "não usar habilidade operacional como filtro" | Um caminho simples ao lado do arquivo | Não precisa saber de arquivos para mostrar |
| Certificado aberto na tela | Arquiteto | Igual ao Construtor, com "Copiar link de validação" | A mesma janela, com Baixar e Copiar link juntos | "simplifique a operação mantendo o problema intelectual" | As duas formas de mostrar ficam no mesmo lugar | Confere o nome antes de mandar para alguém |
| Certificado aberto na tela | Visionário | Igual ao Construtor | A mesma janela | "Ensinar o fluxo de arquivos" (a faixa ainda pode não saber) | Ver primeiro, baixar depois | Confere sem encher o aparelho de arquivos |
| Certificado aberto na tela | Realizador | Igual ao Construtor | A mesma janela | Não exigir "independência operacional" | Palavra por extenso ao lado do ícone | Vê o certificado sem procurar na pasta de downloads |
| Copiar link do certificado | Visionário | Só o Arquiteto tem (`app/certificados/page.tsx:52`) | O botão continua | "Preparar uma mensagem para um público definido" | Nada é publicado sozinho: a pessoa escolhe para quem manda | Mostra para uma escola ou um curso sem mandar arquivo |
| Copiar link do certificado | Realizador | Não existe | O botão entra | Finalidade "pessoal, cultural, cotidiana, acadêmica ou profissional" | Um toque, com o nome do que faz | Usa o certificado onde precisar, se quiser |
| O próximo certificado | Construtor | Só o Explorador tem (`kids/explorador/espaco/certificados.tsx:172-198`) | Mostra o curso começado, quantas aulas faltam e "Continuar o curso" | "Descreve uma conquista e um próximo passo" | O que ganhou e o que vem depois ficam na mesma página | Volta ao curso dali mesmo |
| O próximo certificado | Inventor | Não existe | O mesmo | "encontra o que precisa para retomar" | O próximo passo fica sempre no mesmo lugar | Retoma o curso com um toque |
| O próximo certificado | Arquiteto | Não existe | O mesmo | "Observe sua organização para retomar um projeto" | A pendência aparece ao lado do que está pronto | Vê o que está aberto |
| O próximo certificado | Visionário | Não existe | O mesmo | "consegue retomar uma tarefa" | Um marco pronto e o próximo, juntos | Decide se continua agora |
| O próximo certificado | Realizador | Não existe | O mesmo | "deixe um registro de retomada" | A retomada fica escrita, com quantas aulas faltam | Volta depois de uma pausa sem procurar |
| Ranking abre em "Minha liga" | Construtor | Abre em "Ranking do mês" (`app/ranking/ranking-hub.tsx:81`, `116-119`) | Abre na liga. O ranking do mês fica na outra aba | Não exigir "Aceitar comparação pública de desempenho" | Primeiro o grupo menor, que recomeça toda semana | Vê uma meta possível antes de uma lista longa |
| Ranking abre em "Minha liga" | Inventor | Igual ao Construtor | O mesmo | Não exigir "Regular emoções sem apoio quando há conflito, comparação ou exposição" | A comparação maior só aparece para quem pede | Menos chance de abrir e se ver longe do topo |
| Ranking abre em "Minha liga" | Arquiteto | Igual ao Construtor | O mesmo | Não exigir "gosto por competição" | O mesmo | Escolhe se quer ver o ranking maior |
| Ranking abre em "Minha liga" | Visionário | Igual ao Construtor | O mesmo | "sem reduzir-se a desempenho ou comparação" | O mesmo | Escolhe se quer ver o ranking maior |
| Ranking abre em "Minha liga" | Realizador | Igual ao Construtor | O mesmo | Não exigir "Exposição pública, competição" | O mesmo | Escolhe se quer ver o ranking maior |
| Desfazer sempre na barra do personagem | Explorador | Desfazer só aparece no aviso, quando uma peça tira outra (`shell/components/cosmetics/avatar3d/configurator-explorador.tsx:441-459`) | O botão fica na barra, como a Faísca já tem na proposta | "proponha um experimento reversível" | Desfazer no mesmo lugar do quarto e das ferramentas | Experimenta e usa "Me surpreenda" sem medo de perder o que fez |
| Desfazer no personagem | Construtor | Igual (`shell/components/cosmetics/avatar3d/configurator.tsx:688-708`) | O mesmo | "recupera uma etapa sem perder a intenção do projeto" | O mesmo | Volta um passo sem montar tudo de novo |
| Desfazer no personagem | Inventor | Igual ao Construtor | O mesmo | "Se muda muitas coisas sem saber o efeito: ensine a investigar uma alteração por teste" | O mesmo | Compara com e sem uma peça |
| Desfazer no personagem | Arquiteto | Igual ao Construtor | O mesmo | "idade maior não elimina essas necessidades" (sobre os apoios) | Crescer não tira apoio | Continua com o botão que já conhece |
| Desfazer no personagem | Visionário | Igual ao Construtor | O mesmo | "versões, publicação e recuperação" são conteúdo a ensinar | Crescer não tira apoio | Continua com o botão que já conhece |
| Desfazer no personagem | Realizador | Igual ao Construtor | O mesmo | "ofereça tentativa reversível" | O botão tem a palavra escrita | Tenta sem receio, mesmo com pouca prática |
| Nome do quarto | Visionário | O perfil diz "Meu quarto" e a página diz "Meu ambiente 3D" (`app/perfil/page.tsx:335`, `408`; `app/quarto/page.tsx:39`) | "Meu quarto" nos dois | "linguagem juvenil", sem nome de criança nem nome técnico | Um lugar, um nome só | Sabe que chegou onde queria |
| Nome do quarto | Realizador | Igual ao Visionário | "Meu quarto" nos dois | Não exigir "uso de linguagem técnica" | Um lugar, um nome só | Entende sem precisar saber o que é 3D |
| Recados sobre a família | Realizador | "ficam com o seu responsável, na área dos pais" e "por escolha da sua família" (`app/perfil/learner-profile-form.tsx:248`, `app/ranking/ranking-hub.tsx:402-403`) | O nome completo fica "com quem cuida da conta", e o recado do ranking não fala da família | "Ofereça iniciação sem linguagem infantilizada" | Tom de adulto, sem supor quem cuida da conta | A pessoa adulta não é tratada como criança |

### Na Faísca
As pranchas ficam em `../faisca-uniformizacao-2026-12-24/gen/p3-espaco.mjs` (tablet e celular em `p11-entrada.mjs`).

| Página | Faixa | Como é hoje | O que muda | O que o Guia diz | Razão de design | O que melhora |
|---|---|---|---|---|---|---|
| Baixar o certificado | Faísca | A criança baixa o PDF (`shell/components/own-certificates.tsx:216-246`) | "Mostrar" abre na tela, e "Chamar um adulto" cuida do papel. A família já baixa na área dela (o mesmo componente, com `skin="parents"`) | "Abrir arquivos" está entre as "aprendizagens, não garantias da idade" | Um botão grande que mostra na hora, sem arquivo | A criança vê o que ganhou sem se perder na pasta de downloads |
| Telefone na janela do nome | Faísca | Campo opcional (`app/perfil/learner-profile-form.tsx`) | Sai, como já saiu no Explorador do app (`kids/explorador/espaco/mudar-nome.tsx`) | Não exigir "recuperar acesso à conta sem adulto" | Um campo só na janela | A criança responde só o que sabe responder |
| Porta do ranking | Faísca | A porta aparece mesmo com o ranking desligado (`app/perfil/page.tsx`, "Partes do meu espaço") | A porta só entra quando a família liga o ranking. Aí a página é a do Explorador | "sem ranking obrigatório" | Não oferecer porta que leva a um recado de desligado | Não entra num lugar que não funciona para ela |

### O que pede trabalho no servidor ou na aula
- **Quanto falta em cada conquista:** hoje o app só sabe o que já foi ganho. Dias, moedas e trilhas dá para contar; as outras pedem um número novo do servidor.
- **Diário do Arquiteto em diante:** hoje só a aula do Inventor guarda o teste (`kids/inventor/inventor-aula.tsx:166`, `192`). As outras precisam guardar também.
- **Como prefiro receber ajuda:** o app guarda a escolha, mas não achei nenhum lugar que a use. Falta o Zappy e a equipe lerem.

### O que saiu da prancha
- **Portfólio** do Visionário e do Realizador: o Guia do Visionário diz para não exigir "portfólio público". O que foi publicado continua no perfil público.
- **Buscar** no diário e no portfólio: não achei no Guia nem no app um motivo.
- **"A sua família acompanha"** no Meu espaço do Construtor em diante: no app o aviso dessas faixas fica no Início.
- **Falar** na janela do nome, no Construtor e no Inventor: no app só o Explorador tem.
- **A cor do fundo da foto**, **Tirar foto do quarto** e **Guardar tudo na caixa** do Construtor em diante: no app só o Explorador tem.

### O que voltou para a prancha, porque o app tem
- Selos de trilha e **Meus blocos**, do Explorador ao Realizador, em Minhas conquistas. A Faísca vê o cartão em Meu espaço.
- Telefone opcional na janela do nome, do Construtor em diante.
- Busca e filtros do quarto e "Quais roupas", no Explorador.
- Refazer, paredes, grade, chegar perto, tecido, copiar cores e "Colocar em cima de", no quarto do Construtor em diante.
- Seta de quem sobe e de quem desce na liga, e o ranking desligado também no Realizador.
- Uma frase em cada porta de Meu espaço também no Explorador (`kids/explorador/espaco/meu-espaco.tsx:156-222`).
- Nomes, figuras, frases e total das conquistas do app: 35, e 32 no Realizador (`packages/community-kids/src/lib/conquistas-explorador.ts`).
- Quantos sobem e quantos descem na liga: sempre a mesma quantia, a quinta parte do grupo (`packages/members/src/domain/gamification/league.ts:30-36`).
- As frases de "Como prefiro receber ajuda" (`kids/inventor/inventor-espaco.tsx`).
- Na Faísca: o selo da faixa, "Minhas conquistas" com as do app, "Minhas faixas", "Quando eu abro o Início", o protetor de dias, "Vou viajar", o saldo de moedas, "Mudar a cor" e as famílias de peças do quarto.
- Recados que faltavam: primeira vez no quarto, certificado em conferência, ranking fora do espaço e ranking em conferência.

## 2. O que ficou como está

- **Meu espaço**, seis faixas: os quatro números do percurso já existem do Construtor em diante (`app/perfil/page.tsx:197-231`, `264-304`), e as seis portas e "Acabou de ganhar" do Explorador também (`kids/explorador/espaco/meu-espaco.tsx:76-241`).
- **Conquistas**, seis faixas: medalhas, selos de trilha (`kids/badge-showcase.tsx:55-78`), faixas (`kids/my-bands.tsx:20-54`) e gavetas (`kids/my-tools.tsx:41-124`). No Explorador, `kids/explorador/espaco/conquistas.tsx:65-151`.
- **Dias seguidos e férias**, seis faixas: protetor, viagem e o calendário de 14 dias do Construtor em diante (`kids/streak-protection.tsx:110-186`). No Explorador, os dias em botões (`kids/explorador/espaco/dias-seguidos.tsx`).
- **Do meu jeito**, seis faixas: botões maiores, menos movimento, cores e o que abre no Início (`kids/platform-preferences.tsx:58-107`). "O que você já criou até aqui?" só no Arquiteto (`:123-136`), porque nas outras faixas a resposta não muda nada nesta página.
- **Mudar o nome**, seis faixas: `kids/explorador/espaco/mudar-nome.tsx` e `app/perfil/learner-profile-form.tsx:217-250`.
- **Meu personagem**, seis faixas: partes, preço, experimentar, comprar, "Peças de", pose e foto (`shell/components/cosmetics/avatar3d/configurator.tsx` e `configurator-explorador.tsx`). As cinco partes do Explorador valem em todas; é só outra arrumação das mesmas peças.
- **Meu quarto**, seis faixas: oito famílias, busca, filtros, preço, Construir, No quarto, duas versões (`shell/components/cosmetics/room/morada-room-builder.tsx` e `room-builder-view-explorador.tsx`). "Girar" vira botão do Construtor em diante; hoje a pessoa gira arrastando.
- **Certificados**, seis faixas: baixar, número, data, em conferência e "Ver mais" (`shell/components/own-certificates.tsx:186-280`).
- **Ranking e liga**, seis faixas: as cinco ligas até o Arquiteto e a linha de quem desce no Construtor e no Inventor (`app/ranking/page.tsx:129-130`), as setas (`kids/league-board.tsx:149-160`), quanto vale cada XP na aba do mês (`lib/xp-sources.ts:35-48`) e o pódio.
- **Arquipélago**, seis faixas: a mesma porta de hoje (`shell/components/arquipelago-porta.tsx`).


### Meus blocos nas sete faixas

O cartão mostra a paleta já liberada pelo Members para o perfil, incluindo os blocos de faixa e de curso. Agrupa cada extensão pela gaveta principal e mostra o nome e o desenho de cada ação. Os blocos do núcleo ficam em “Blocos do Estúdio”. Uma extensão sem blocos do perfil fica de fora. O cartão não concede acesso nem altera o projeto.

A primeira extensão começa aberta. A criança pode abrir ou fechar as outras. O botão “Abrir o Estúdio” acompanha o acesso ao Estúdio livre. A Faísca vê figuras grandes e o botão de ouvir, sem contagem. O Explorador também pode ouvir e já vê as quantidades. Do Arquiteto em diante a apresentação é mais compacta.

Para conferir uma mudança de catálogo, rode `bun test tests/meu-espaco.test.tsx` e `node tests/espaco-browser.mjs --nome=Espaco,Conquistas` em `packages/community-kids`. As imagens e palavras da Cena Viva vêm do próprio editor. Para as demais extensões, confira a correspondência em `src/server/rotulos-dos-blocos.ts` e se dois blocos da mesma gaveta ficaram com o mesmo nome.

### Primeira abertura de Meu espaço

Depois da validação da sessão, o navegador pode baixar estilos e fontes enquanto chegam a faixa e os apoios de uso. O conteúdo do perfil só aparece após a conferência de identidade. A leitura do perfil e a dos acessos às ferramentas são as mesmas do menu, compartilhadas somente dentro da requisição. A chave exigida para “Meus blocos” continua sendo a do Estúdio.

Se o serviço de perfil ou de faixa estiver indisponível, a tela oferece “Tentar de novo” antes de apresentar informações de outra faixa. Se a falha temporária afetar apenas os blocos, a nova tentativa fica no cartão. Uma negativa de acesso ou uma coleção vazia mantém o cartão oculto. A nova leitura consulta o servidor e confere novamente a sessão.

Na Faísca, a liga só é consultada quando o ranking pode aparecer. A partir do Construtor, a posição do mês completa a frase do cartão separadamente. Rode `bun test tests/meu-espaco-leitura.test.ts` em `packages/community-kids` para conferir a ordem das leituras e o controle de acesso. Em staging, abra `/perfil` com um perfil de teste, em contextos novos de navegador. Compare o primeiro byte, a primeira pintura e a exibição do cartão nas mesmas larguras. Confirme as ações e a quantidade de blocos antes de comparar os tempos.
