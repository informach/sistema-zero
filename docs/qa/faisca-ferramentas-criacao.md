# Criação no Faísca · 5 a 6 anos

Revisão sobre `staging` em `f99216ee`. O guia de perfis orienta a oferecer escolhas visuais, uma ação por vez, retorno perceptível e alternativas ao arrasto. A simulação usou toques no navegador, com leitura limitada ao mínimo e sem digitar nomes de projetos. A avaliação de compreensão por crianças e a mediação de um adulto ainda precisam ser observadas em uso real.

## Projetos e verificações no navegador

| Ferramenta | O que foi feito | Resultado observado |
| --- | --- | --- |
| Pensa | Escolher o sapo, desenhar o lugar e montar três ações. Desfazer, refazer, contar a história, voltar à galeria e abrir de novo. Duplicar e desfazer a exclusão da cópia. | A história restaurada manteve a ordem de pular, ganhar estrela e ficar feliz. A passagem ao Estúdio mostrou os três passos. O playground termina a passagem com um aviso. |
| Pinta | Combinar estrela, olhos e boca. Aumentar, copiar, diminuir e trocar a ordem. Em outro desenho, usar Levar para posicionar o sol, preencher com Balde, fazer o chão, apagar e desfazer. Partir do Fantasminha e duplicar. | Os desenhos ficaram na galeria. O personagem e o fundo exportados apareceram na Cena Viva. Levar aceitou o destino por toque. |
| Molda | Construir com peças, pintar, virar o cone, girar o telhado, subir, mover, descer, copiar, tirar, desfazer, olhar de dois lados e reabrir. Criar também a casa pronta. | A orientação do objeto e a vista da mesa mudaram separadamente. A criação reabriu. A coluna de ações e cores coube em 1024 × 768 e 1280 × 800. |
| Cena Viva 2D | Importar a estrela e o fundo, colocar Começar e Pular, rodar, reabrir, tirar e recuperar cenário pelo +. Confirmar a retirada da estrela programada e desfazer. Rodar, parar, voltar ao começo, ampliar e entrar em tela cheia. | O jogo rodou com a imagem no Chromium e no Firefox. O cartão oferece Tirar da cena para os dois tipos. O personagem com programa exige confirmação. Desfazer restituiu a estrela e seus blocos. |
| Cena Viva 3D | Trazer a montagem, alterar as peças no Molda, concluir e atualizar a biblioteca em uma segunda aba. | A prévia aberta trocou os bytes do GLB anterior pelos da nova exportação. |
| Mesa vazia | Tirar a única peça de um modelo marcado como vinculado, tocar em Pronto!, desfazer e concluir de novo. | O Molda guardou a mesa vazia. Nenhum modelo vazio foi enviado. O aviso apareceu no balão com Ouvir. Desfazer restaurou a peça e a conclusão seguinte enviou o modelo. |

## Como repetir as verificações de integração

1. Usar os playgrounds dos quatro pacotes com `?faixa=faisca`. No Estúdio, manter o parâmetro ao recarregar o endereço do editor.
2. Para testar dados reais entre playgrounds, usar os resultados de `listGalleryForStudio` e `exportAssetForStudio` no namespace local `playground`. Substituir os itens de demonstração nos adaptadores do Estúdio durante o teste. Para o modelo, manter o nome original do arquivo com extensão .glb e o mesmo identificador da biblioteca nas duas revisões.
3. Na volta, associar a criação a `canResyncToStudio` e capturar a saída de `resyncToStudio`. Gravar a revisão com `savePersonalAsset` em outra aba da mesma origem do Estúdio. Conferir no jogo aberto que os bytes antigos saíram e os novos entraram. O evento de armazenamento ocorre na outra aba.
4. Para reproduzir o erro de ponteiro sem extensão, executar os testes de `preview/__tests__/inputBridge.test.ts`. Eles simulam getters de clientX e clientY que lançam uma exceção, verificam que o último toque válido foi preservado e que o próximo toque funciona.

## Verificações automatizadas

As seleções abaixo somaram 1.082 testes aprovados, sem contar as repetições de arquivos individuais. O comando de tipos de cada pacote de criação passou. O Biome emitiu os mesmos 18 avisos de especificidade encontrados nas duas folhas de estilo originais.

| Pacote | Escopo | Testes |
| --- | --- | ---: |
| Pensa | Quadro, galeria, história, modelo e quadro inicial | 63 |
| Pinta | Editores por faixa, exportação e sincronização | 281 |
| Molda | Oficinas por faixa, galeria, exportação e sincronização | 208 |
| Estúdio | Cena Viva, editor Faísca, entrada, interceptadores, biblioteca e atualização de imagens | 327 |
| Member Shell | Apresentação, passagem de ideias, rotas, permissões, aulas e integração do Pinta | 203 |

## Limites da verificação

A ligação entre playgrounds foi instrumentada localmente. Não houve teste de persistência remota com contas reais, publicação, passagem autenticada do Pensa ao Estúdio ou reprodução espontânea da exceção de permissão no Firefox. Os testes de interface cobrem os fluxos acima. Voz do serviço, hardware de tablet, leitores de tela e as combinações de cada bloco, ferramenta e aula ainda precisam de validação específica.

## Segunda rodada de validação em blocos de aula

Em navegador Chromium com toque e área de 1024 × 768, montei os componentes de aula dos pacotes no ambiente local. Um receptor de teste capturou o que o editor entrega ao portal. A confirmação do receptor não comprova o envio ao professor.

| Atividade | Verificação |
| --- | --- |
| O sapo na lagoa | No Pensa, escolhi Montar uma história no quadro vazio. Coloquei sapo, lagoa, Pular, Ficar feliz e Ganhar estrela. Recebi os cinco grupos e os cinco itens. Recarreguei a página e abri a história de quatro páginas. |
| Minha nave | No Molda, acrescentei um cone, subi, girei, virei, pintei de roxo, movi e dupliquei. Pronto entregou um documento. A nave voltou com 364 triângulos depois de recarregar, ante os 300 iniciais. |
| Minha lua | No Pinta, preenchi o céu de azul, desenhei a lua e as estrelas e toquei em Pronto. A captura trouxe o documento, a raiz e os recursos. |

Os testes automatizados também cobrem a reabertura da história no mesmo bloco, a saída da galeria do Pinta de uma imagem antes armazenada em memória e a prévia da Cena Viva quando a criança usou um desenho em Quem. A ponte do Pensa transmite os identificadores de figuras e ações. Um desenho do Pinta pode ser trazido pelo botão de adicionar no palco 2D. O texto livre da criança continua com a voz local.

Na homologação, conferir separadamente a vaga do perfil, a versão publicada, os rascunhos da conta, as permissões e os envios efetivos. O resultado de cada teste precisa distinguir o navegador local do portal autenticado.

## Segunda rodada com uma família de teste

O portal de staging servia a revisão `852ce6dc` durante estes testes. O perfil de cinco anos tinha uma vaga familiar atribuída. A compra foi simulada na homologação. Os resultados dessa versão separam os problemas observados no portal dos testes das correções no repositório.

| Percurso no portal | Resultado na versão servida |
| --- | --- |
| Pinta → Pensa → Estúdio | Desenhei e reabri Estrelinha, escolhi a lagoa e três ações, desfiz, refiz e contei a história. Ao criar o jogo apareceu o gato no lugar do desenho. Trazer a estrela diretamente pela biblioteca funcionou. |
| Cena Viva 2D | O comando da pose 2 mudava o número, mas o desenho de um quadro continuava igual. |
| Molda → Cena Viva 3D | Montei Vila Colorida com as cinco formas e reabri a criação. Alterei a bola e conferi a nova cor e o novo tamanho no jogo. Repeti a edição a partir da aba aberta pelo Estúdio. O jogo aberto recebeu a alteração. A versão servida não oferecia subir e descer. |
| Reexecução da cena 3D | Em uma abertura o navegador não carregou o módulo externo do Three.js. Rodar de novo recuperou o palco. |
| Matemática | Concluí as três rodadas de Cada passarinho no seu ninho. Uma falha de rede foi recuperada com Tentar de novo. O início registrou 10 XP adicionais e cinco moedas. |
| Cursos | As páginas de oito cursos da Jornada, Matemática e Educação Financeira bloquearam a entrada apesar da vaga. Repetir depois do deploy, incluindo saída, retorno e efetivação do progresso. |

### Como verificar as correções

- Em um jogo novo feito a partir da história, conferir o desenho e o fundo exportados pelo Pensa. São cópias do quadro naquele momento. A criação de um jogo novo não deve alterar o jogo antigo.
- Com a bancada vazia, tocar em Jeito e Trocar pose. A bandeira aparece junto com o comando. Um toque em Desfazer remove a pilha inteira. Refazer deve restaurar a pose no palco. Repetir com a bandeira já presente. Alternar entre poses 1 e 2 usando um desenho de um quadro, uma figura com quadros e uma peça.
- Com o som ligado, tocar em Rodar para cada um dos três efeitos e para a nota dó. O arquivo `packages/studio/e2e/cena-viva-faisca.spec.ts` mede sinal de áudio no navegador e verifica o estado da cena. Os 18 casos passaram em Chromium e Firefox somados. Com o som desligado antes da primeira execução ou entre partidas, Rodar não cria novas fontes. Com o som ligado novamente, a nota e o sino voltam a tocar. A reprodução física em um tablet ainda precisa de conferência.
- Com PostgreSQL local, o teste de integração em `packages/auth/tests/proposta/p1-02-course-native.test.ts` passou a abrir a lista, o curso e a aula. Para a conta familiar antiga, exigir vaga ativa atribuída ao perfil, compra paga e autorização explícita da Jornada Kids. Manter negados perfis sem essa vaga e cursos de outros produtos.

A simulação usa toques e escolhas visuais de uma criança em fase de alfabetização. A facilidade de uso por crianças reais ainda precisa de observação. O teste na mesma sessão também não comprova a sincronização em outro aparelho.

## Repetição com conta de teste na versão servida em staging `5efc9a5e`

A família de teste usou o pagamento simulado de homologação e uma vaga atribuída a um perfil de cinco anos. A verificação abaixo usa o portal Kids com essa sessão, sem privilégios de equipe.

- **Pinta → Pensa → Cena Viva.** Fiz uma cópia da história e gerei um novo jogo. A estrela desenhada e o cenário Lagoa chegaram juntos. Programei pulo, cara feliz, uma estrela, pose, som, nota e crescimento por toque. O palco rodou sem erro de acesso ao ponteiro. O contador do jogo chegou a uma estrela, mas a lista da história mostrou duas de três ações feitas.
- **Molda → Cena Viva 3D.** Reabri Vila Colorida, selecionei a bola roxa apoiada, tentei descer e recebi “Já está apoiada!”. Subi a bola, pintei de vermelho e toquei em Pronto. Ao reabrir Meu projeto 2, a bola vermelha apareceu sobre a vila no palco 3D.
- **Aulas.** Na Jornada Faísca, em Cada moeda conta, recolhi seis moedas com as setas, peguei a chave e acendi o farol. Abri o livro, mudei o modo de página e o zoom e baixei o PDF. Experimentei as regras do contador e cumpri os seis itens. No Estúdio da aula, criei a variável moedas com valor inicial zero. O verificador aceitou o objetivo e a parte seguinte abriu, com crédito de 30 XP e 15 moedas. Também concluí etapas de Conhecer o combinado e três rodadas de Cada passarinho no seu ninho.
- **Adequação ao guia.** O projeto da aula usa o editor completo de Jogo 2D, com programa inicial e verificador próprios. Para chegar ao encaixe precisei ampliar, deslocar a bancada várias vezes, arrastar com precisão e digitar o nome da variável. Planejar mediação nessa atividade para uma criança em alfabetização. Trocar automaticamente o editor alteraria o exercício.

### Regressões encontradas nessa repetição

- O passo de ganhar uma estrela reconhecia apenas o comando antigo. A correção aceita também Mais estrelas com valor 1. Os testes rejeitam retirar, iniciar e acrescentar duas estrelas.
- Com a aba ocupada, o evento de criação podia chegar depois do limite de 600 ms e deixar um comando solto. O próximo gesto cancela o toque pendente. A verificação ignora blocos já encaixados e criações que não geram histórico. O teste de navegador simula um segundo de atraso antes de entregar a criação.

### Conferências adicionais no portal e na bancada local

- Entrei nos oito cursos da Jornada vinculados ao perfil. Todos mostraram a lista e uma aula aberta. A rota de Meu primeiro desenho no Pinta ficou indisponível nessa conta. Aulas com Pinta, Pensa e Molda incorporados foram verificadas localmente com adaptadores de teste. Abrir o curso não comprova o funcionamento de cada etapa.
- Reabri a cópia da história, tirei um cenário, desfiz e testei a retirada do personagem programado. Ver os blocos preservou o programa. Tirar tudo removeu a pilha. Desfazer recuperou o desenho e os sete comandos. No palco da conta de teste, um analisador Web Audio detectou sinal nas fontes de palma e Dó. Em uma execução no mudo nenhuma fonte nova iniciou. Ao religar, as duas iniciaram de novo.
- Em 1280 × 800, o plano do Pensa reduzia a altura disponível para a seleção. A pergunta de confirmação ficava abaixo do limite visível. A correção compacta as fileiras quando há espaço na horizontal e revela a confirmação ou a bandeja dentro do painel. O teste cobre uma altura de 140 px em Chromium e Firefox.
- Na primeira atividade de Uma ilha com profundidade, as setas do teclado funcionaram em staging, mas o toque só movia a câmera. A correção reutiliza o controle virtual do Estúdio e mostra as quatro setas abaixo do jogo da aula para Faísca com toque e movimento 3D. Testei localmente com o projeto da ilha, peguei a chave, ampliei o palco, atravessei a ponte e acendi o farol. Recomecei e conferi os controles em 1024 × 768. A ponte estreita exige vários ajustes de direção. Vale observar essa parte com crianças antes de rever o desenho do percurso.

### Novas medições e aula de descoberta

- Na janela em que o Kids serviu `e21461b1`, reabri a história da estrela. A mesma pilha de sete comandos mostrou “Tudo feito”. O jogo terminou com uma estrela, cara feliz e pose 2. Na versão anterior, também testei escolher a pose 1 e voltar à 2 pelo menu do bloco.
- Medi a área com tinta na imagem usada pelo jogo. A estrela ocupava 76 × 73 em uma tela transparente de 256 × 256. No navegador local, a nova leitura da mesma imagem para Quem? ocupou 234 × 224. Para Onde? a medida continuou 76 × 73. A mudança vale para novas escolhas de personagem do Pinta no Pensa e preserva o original.
- Abri a primeira aula de cada um dos oito cursos da Jornada. Em Cadê Todo Mundo?, terminei o vídeo, revelei os três bichos, virei páginas do livro, toquei no arbusto sem a regra, encaixei a regra e toquei no arbusto e nas pedras. As três descobertas ficaram guardadas. No projeto da aula, encaixei o bloco de visibilidade no evento de toque e escolhi o item do evento. Toquei no arbusto e nas flores. Só esses esconderijos desapareceram. O verificador confirmou os dois objetivos e creditou 30 XP. A entrega à equipe é uma ação separada da verificação.
- No Chromium local, os testes de importação, edição, reabertura, download, reimportação e execução da exportação passaram para os jogos 2D e 3D. O teste não publicou os jogos.

A entrega de teste de O primeiro achado foi confirmada uma vez em staging, sem recado e sem publicação no mural. O portal mostrou “Projeto enviado!” e habilitou Concluir aula. Depois de três estrelas, Continuar abriu Complete a busca. O índice marcou 33% e identificou a primeira aula como concluída. A seleção conjunta de Cena Viva, entrada e controle virtual passou com 295 testes. Os sete testes de navegador de atividades jogáveis no Kids também passaram, incluindo o registro de participação por toque na seta.

### Continuação e desenho sobre um fundo pintado

Na segunda aula de Cadê Todo Mundo? a regra da primeira entrega estava no programa. Fiz as cinco descobertas sobre o contador, acrescentei Somar 1 em achados, toquei duas vezes no mesmo lugar e revelei os dois bichos restantes. O contador chegou a três, a mensagem de vitória apareceu e o verificador aceitou os quatro objetivos. Na parte seguinte, substituí a raposa por um sapo e as pedras por um cogumelo. Consegui vencer com o mesmo programa. Essa segunda versão ficou em rascunho.

Em staging, no modelo Céu com sol, pus o contorno de um triângulo verde na frente do céu. Tocar no meio com o Balde pintou o céu. O Mexer também selecionou o fundo. Na correção local, repeti o mesmo toque, preenchi apenas o triângulo e usei Levar para colocá-lo embaixo à esquerda. O céu permaneceu azul. A mesma regra de sobreposição vale para as duas ferramentas no Faísca. Os testes cobrem também a forma vazia sobre um quadrado pintado, um elemento menor à frente, formas ocultas ou trancadas e a preservação do comportamento dos outros editores.

### Repetição no Kids e ajuda no editor

Com a versão `d330c334` no Kids de staging, usei as quatro setas de toque na aula Uma ilha com profundidade. Peguei a chave, atravessei a ponte e acendi o farol. Reabri o rascunho de Complete a busca. O sapo, o cogumelo e a regra de contar estavam lá. Voltei a encontrar os três bichos. Não fiz uma segunda entrega.

Criei A estrela que cantava no Pensa com a personagem estrelinha e o cenário ceu-com-sol do Pinta. Escolhi andar, crescer e fazer um som. No Estúdio, toquei nos três comandos e o painel marcou Tudo feito. A estrela saiu da coluna 1 para a 2, o tamanho passou de 1 para 1,25 e um analisador de áudio detectou sinal na palma. Depois de recarregar, o programa e os três passos feitos voltaram. Essa medição verifica a geração do áudio no navegador. Não mede os alto-falantes do aparelho.

Em staging, Me ajuda saía do desenho. As primeiras ferramentas do tutorial geral do Pinta incluíam conta-gotas e camadas. A nova ajuda dos editores livres da Faísca usa os controles disponíveis em cada um. Com a mudança em navegador local, fechei a ajuda e a montanha continuou selecionada no Pinta. No Molda, fechei a ajuda, subi, virei e girei o mesmo cone. A central geral ficou disponível em outra aba para o adulto. A dica de Abrir o Estúdio na galeria do Molda indica o + de Personagens da Cena Viva 3D.

Na seleção local do Pinta, os 322 testes de seleção de formas e editores por faixa passaram com isolamento por arquivo. A primeira execução agrupada teve uma falha no atalho de teclado do Explorador que não se repetiu no arquivo sozinho nem com isolamento. As verificações da interface simulam o uso por uma criança. Ainda é necessário observar crianças com suas formas habituais de apoio.

### Conferência de c7344c37 no Kids de staging

- Na primeira abertura durante a troca de versão, o Kids mostrou que não conseguiu verificar a liberação. Tentar de novo recuperou as criações. No Pinta, preenchi o triângulo, abri e fechei a ajuda, movi a montanha, copiei, levei a segunda para outro lugar e alterei tamanho, cor e ordem. As duas reapareceram sobre o céu azul ao recarregar. Com a galeria aquecida no Chromium com toque, medi 1.127 ms para a galeria e mais 147 ms do toque até o Balde visível. Antes, em d330c334, uma abertura aquecida levou 1.037 ms e 146 ms. São amostras únicas, sem controle da rede.
- No Molda, a ajuda manteve o cone selecionado. Virei, girei, desfiz as duas mudanças e concluí. Reabri o projeto da vila na Cena Viva 3D e conferi a bola vermelha e a segunda pose.
- No jogo da estrela, medi os nós conectados à saída Web Audio com a mesma sequência de som e nota. Palma, sino, bicho e Dó tiveram sinal. A narração das dicas é separada. A rota de voz respondeu sem arquivos e o registro do provedor mostrou VOICE_PROVIDER_401. O Chromium de teste não tinha vozes locais.
- Ao reabrir A estrela que cantava, vi o fundo do Pensa no palco, mas ele faltava na fileira de cenários. Pelo + trouxe diretamente do Pinta o fundo atualizado com duas montanhas. O jogo rodou com os três comandos. A correção posterior marca Onde? como fundo na criação e reconhece o identificador reservado pela ponte anterior. Um personagem importado só com o mesmo nome continua sendo personagem. O painel curto aproveita o espaço disponível para os dois fundos e o +.

### Ao tocar e Sumir nos dois palcos

Em `382b3abe`, confirmei a recuperação do fundo anterior do Pensa na fileira de cenários. Pude escolhê-lo, tirá-lo e desfazer. O fundo mais recente do Pinta e o programa de três passos permaneceram salvos ao recarregar.

Nessa mesma versão, dupliquei uma criação do Molda, trouxe a cópia como novo personagem da mesa 3D e montei Ao tocar e Sumir. Com a bandeira verde, toquei na segunda vila. O motor registrou que a peça estava invisível, mas ela continuou na tela. A expressão de visibilidade recebia um valor nulo quando não havia arrasto. O Three.js exclui o grupo do desenho apenas com o booleano falso. O teste da árvore visível reproduziu a falha e passou com a correção. Com o jogo parado, um toque sem arrastar também levantava a peça. A correção espera um movimento de seis pixels para começar o arrasto, preserva a posição ao cancelar e chama a atenção para a bandeira quando o jogo está parado e a criança toca na peça.

No palco 2D, montei Ao tocar e Sumir. O Zappy sumiu, o toque no espaço vazio não o trouxe de volta e a bandeira o restaurou na mesma casa. O teste de navegador verifica a pintura de um desenho no canvas antes, durante e depois de Sumir, Esperar e Aparecer. A estrela só é contada uma vez mesmo tocando de novo no lugar vazio.

## Pinta → + de Personagens → Trocar pose

- Em staging, desenhei uma pequena fruta vermelha à direita, perto do canto inferior do papel, com três toques de lápis grosso. Salvei pelo Pronto e trouxe o personagem pela galeria do Pinta no + do palco 2D. Em Jeito, toquei em Trocar pose e abri o seletor no bloco ligado a Começar. A primeira opção tinha 41 pixels vermelhos e a segunda zero. Ao girar a miniatura, a figura ficava inteiramente atrás do número 2. Esta é uma reprodução possível da opção sem desenho.
- Com a correção local, as mesmas marcas ficaram visíveis nas duas opções e no bloco reaberto. No Chromium, as opções passaram a ter 732 e 716 pixels vermelhos. A moldura fica atrás do desenho. O Pensa e a Cena Viva compartilham o cálculo para centralizar a tinta. O palco mantém o tamanho e a posição definidos no Pinta. A conferência de regressão no navegador mede a tinta de uma figura perto da borda, mesmo antes da ampliação.
- O Pronto do Pinta deixava Meus desenhos abaixo da tela em 1280 × 800. Com o limite de altura da prévia, Continuar e Meus desenhos ficaram visíveis em 1280 × 800, 1280 × 720, 1024 × 768, 960 × 600 e 768 × 1024.
- Na primeira rodada, o Fantasminha tinha duas imagens, mas a criança só conseguia editar a primeira. No Explorador a galeria já exportava quatro quadros e a Cena Viva só oferecia dois. A segunda rodada abaixo cobre esses casos.

### Reabertura de Sumir

Na conta de staging com a versão 003b74c41, abri o jogo 3D com duas construções. O toque em vila-colorida-2 ocultou apenas essa peça. O toque no lugar vazio manteve a peça oculta e a bandeira a trouxe de volta à mesma casa. Com o jogo parado, um toque simples deixou a peça no chão. Repeti o teste com o Zappy no palco 2D.

Ao reabrir os dois projetos, o olho riscado e a ação estavam corretos, mas a palavra ainda era Aparecer. O Blockly restaurava o valor salvo sem notificar a edição do campo. Depois do ajuste local, o jogo reaberto mostrou Sumir junto ao olho riscado. A regressão salva e restaura também Diminuir e Apagar.

## Poses, altura e placar na bancada local

- Na Faísca, desenhei dois olhos vermelhos, fiz outra pose e acrescentei um detalhe colorido. A pose 1 ficou intacta. Abri o Fantasminha, pintei a primeira pose de rosa e a segunda de amarelo. As duas ficaram disponíveis após sair e voltar. O editor usa a cópia de quadro que já existia no Explorador. Não há controle de velocidade ou papel de seda na Faísca.
- Testei os dois editores no Chromium com uma ponte local de teste. No + de Personagens, importei um desenho com uma pose. Em Trocar pose, Criar no Pinta abriu o desenho. Toquei em Fazer outra pose, alterei a cópia e usei Pronto e Voltar à Cena Viva. A aba do desenho fechou após a gravação. Na aba original, o mesmo personagem ganhou a segunda imagem no menu. Reabri o jogo e conferi a posição, o bloco de início e a pose 2 em execução.
- No Explorador, importei Olho pisca, encaixei Trocar pose em Começar e selecionei a quarta miniatura. Após recarregar, o jogo usou o quadro 4. No Pensa, o quadro da história continua guardando uma imagem estática. A edição vinculada exige o desenho original trazido do Pinta.
- Na mesa 3D, a seta que antes dizia cima vai para trás, e baixo vai para a frente. As setas acompanham o chão. Subir e Descer mudam a altura entre zero e cinco. Com Subir 4, o Zappy ficou na coluna 1, linha 2 e altura 4. Ao reabrir, o primeiro teste deu coluna 5 e altura 0. Depois de carregar o palco antes dos blocos, a mesma verificação preservou a casa e a altura. Voltar ao começo também pousa o personagem.
- O placar da Faísca mostra de zero a três estrelas. Testei nos dois palcos que a condição de duas estrelas dispara a ação e que o placar permanece visível sem os avisos Começou com e Último teste. Os testes da bancada incluíram 265 casos da Cena Viva, 65 do Pinta e 28 verificações de navegador em Chromium e Firefox.

## Atividades no perfil de estudo da equipe

No PostgreSQL local com o serviço de identidade simulado, testei a ficha de atividade publicada, a criação da tentativa individual, pausa, leitura do progresso, retomada e revogação do acesso. Repeti com e sem vínculo familiar. Outro perfil não pôde reutilizar a autorização nem abrir a tentativa. Um cabeçalho de equipe sozinho não liberou a atividade. A origem de estudo da equipe é atribuída pelo servidor, sem compra ou inscrição comercial. O teste de integração não substitui o login real de equipe em staging.

## Do plano à cena e ao uso na aula

- Em staging com a conta de cinco anos, usei o Pinta para escolher uma nuvem e um céu no Pensa. Planejei Sumir, Pular e Pular. Antes, um bloco Pular já completava dois passos. Em `7b32d5a89`, reabri o mesmo projeto, vi um passo e encaixei o segundo pulo. O contador passou a dois. Em seguida, Ir até levou a nuvem à estrela e Mudar cena mostrou a praia.
- Nesse jogo, um Sumir ligado depois de Mudar cena não era executado. No teste local, sem roteiros “Quando cena”, o fundo agora muda e as ações continuam. Com esses roteiros, a transição segue encerrando a parte anterior. O contador do plano indica blocos encaixados. A criança ainda precisa testar a ordem e o resultado.
- No Chromium e no Firefox, os 15 casos de `e2e/cena-viva-faisca.spec.ts` passaram em cada navegador com um servidor recém-iniciado. As verificações incluem o toque nas duas opções da gaveta, desfazer e refazer, as poses, os sons, o placar e a bandeja em altura reduzida.
- Em aulas locais com retorno de teste, criei a história do foguete, um desenho em pixel e uma nave. Em 820 × 650, girei, levantei e pintei uma peça. Conferi se o painel de conclusão mostrava a criação inteira. Os três retornos estruturados foram capturados localmente, sem nova entrega à equipe.
- Em A Ilha do Farol, no Kids de staging, ampliei o jogo e movi o personagem pelos controles de toque. No material de apoio, mudei do livro para a leitura por páginas e ampliei a página 2. Na experiência da câmera, escolhi o lugar da chave, recebi a dica para rever a frente e depois escolhi o lugar da câmera. A aula registrou as duas descobertas.

## Reabertura com o perfil de cinco anos em staging

- Em A Ilha do Farol, assisti à demonstração, encaixei o movimento no início de A cada quadro, troquei a velocidade para 4 e usei as quatro setas de toque. O verificador marcou os cinco objetivos. Reabri a aula e vi os cinco preservados. O curso continuou aguardando a entrega. Esta rodada não enviou outro projeto. A atividade usa o editor completo, com texto, encaixe preciso e digitação do número. Uma criança em alfabetização pode precisar de ajuda nesse trecho.
- Na versão `580773a80`, a flor criada no Pinta e escolhida no Pensa conservou a segunda pose ao recarregar a Cena Viva. Encaixei Mudar cena, Sumir e Aparecer. Conferi a sequência visível, oculta, visível, inclusive após reabrir. A faixa conta ocorrências dos blocos do personagem. Não valida a ordem da história.
- Pelo + desenhei um rosto perto do canto do papel e trouxe o personagem. Em Ao tocar, usei Trocar pose e Criar no Pinta. Fiz outra pose, acrescentei as bochechas e voltei à Cena Viva. O toque mostrou a segunda pose sem perder o roteiro da flor. A lista de personagens e o bloco Ao tocar ainda deixavam o rosto minúsculo. O ajuste reutiliza o enquadramento das poses nas miniaturas, sem alterar o desenho salvo ou a escala do jogo.
- Em um novo jogo na mesa 3D, trouxe a casa amarela de telhado vermelho do Molda. Ao tocar e Sumir ocultaram a casa sem levantar a peça e sem remover o Zappy. A bandeira a restaurou. A janela de escolha do palco estava fora da área que definia a cor dos cartões. O teste de navegador agora verifica as cores do texto e do fundo das duas opções do Kids.
