# Ferramentas de criação por faixa

Revisão de 20/12/2026. A matriz registra os caminhos exercitados no Chromium local. Os ambientes de teste das ferramentas escolhem a faixa e simulam a conta. Os projetos são descartáveis. A [rodada anterior do Faísca](faisca-ferramentas-criacao.md) registra separadamente a experiência com conta de staging.

## O que foi exercitado

Os critérios da segunda coluna vêm do Guia de Perfis Pedagógicos. São perguntas de usabilidade para a revisão técnica. Verificar como uma criança interpreta cada escolha requer observação com alunos.

| Faixa | Pergunta pedagógica | Pensa | Pinta | Molda | Estúdio |
| --- | --- | --- | --- | --- | --- |
| Faísca, 5–6 | Dá para representar uma ideia e ver o efeito de um toque sem digitar? | Quem, onde, ações, balão, desenho, apagar e desfazer | Personagem, traços e desfazer | Bloco, bola vermelha, subir, mover e desfazer | Palco, Mover, Pular, reabrir |
| Explorador, 7–8 | Dá para repetir uma sequência e variar um detalhe? | Ideia, desenho e ligação | Vetor, personagem com nome sugerido, desenhar e desfazer | Bola, cor, deslocamento lateral, desfazer e refazer | Escolher palco, abrir categoria e reabrir |
| Construtor, 9–10 | Dá para planejar posições e conferir o resultado? | Quadro livre com ideia e traço | Selecionar lápis, traçar e revisar | Bola na casa B2, desfazer e refazer | Abrir projeto e categoria, recarregar e voltar |
| Inventor, 11–12 | Dá para alterar uma propriedade e comparar? | Editar ideia e refazer | Lápis e revisão dos traços | Aumentar largura da bola e comparar desfazendo | Abrir projeto e categoria, recarregar e voltar |
| Arquiteto, 13–14 | É possível revisar decisões sem perder a composição? | Editar ideia e refazer | Lápis e revisão dos traços | Largura, desfazer, refazer e voltar à galeria | Abrir projeto e categoria, recarregar e voltar |
| Visionário, 15–17 | As ferramentas permitem retomar um trabalho em etapas? | Editar ideia e refazer | Lápis e revisão dos traços | Largura, desfazer, refazer e voltar à galeria | Abrir projeto e categoria, recarregar e voltar |
| Realizador, 18+ | O editor completo preserva a autonomia em telas diferentes? | Editar ideia e refazer | Personagem vetorial e histórico | Oficina completa, bola, desfazer e refazer | Abrir projeto e categoria, recarregar e voltar |

No Pensa, o exercício de quadro livre usa “Minha floresta”. No Pinta, o desenho simples usa três traços, dois para as orelhas e um para a boca. Nos editores que iniciam em Escolher, foi necessário ativar o lápis. No Molda, conferimos a presença do modelo na galeria depois de recarregar. No Estúdio, verificamos a faixa no retorno ao editor e à galeria. Essas verificações não atestam a persistência de cada propriedade individual na nuvem.

## Achados e decisões

- Pinta e Molda usavam regras diferentes para os botões de arquivo e as instruções da galeria. As instruções agora seguem a disponibilidade da ação. O Explorador recebe a orientação de usar o botão de personagens na mesa 3D.
- No Pinta do Explorador, o nome automático é editável. A mesma lógica de nome livre atende às missões de arte do Pensa. O teste cobre colisão com dois nomes já usados.
- No Pinta do Construtor ao Visionário, a barra horizontal herdava a largura da coluna de desktop. Agora ocupa a linha no modo estreito.
- No Molda do Faísca, a mesa ficava espremida entre painéis no celular. A distribuição em coluna é determinada pelo espaço disponível na oficina, inclusive quando incorporada a uma aula. Nas faixas com tarefas e vistas, os controles ganharam espaço para evitar sobreposição.
- Ao entrar pela galeria do Estúdio, o roteiro “Minha ideia” dependia do link do Pensa. A galeria e a abertura usam agora o mesmo identificador do quadro. A busca continua exigindo acesso do perfil atual. Cópias, vínculos divergentes e projetos de tarefas não ganham o roteiro de outro quadro.
- No ambiente de desenvolvimento do Estúdio, o Explorador recebia uma abertura diferente da usada no Kids. A faixa e a escolha de repertório agora sobrevivem à recarga e ao retorno à galeria. Essa correção afeta a fidelidade dos testes.
- Na oficina completa do Realizador, o centro de uma alça podia ficar fora da tela e os comandos de câmera cobriam outras. A extensão dos eixos agora considera as dimensões do palco. A barra ocupa uma linha própria e o zoom fica no alto em palcos estreitos. O teste consulta o elemento que receberia o toque no centro de cada alça.

## Como repetir

1. No pacote da ferramenta, execute o playground com `bun run dev` e abra `/?faixa=faisca`. Troque a faixa por `explorador`, `construtor`, `inventor`, `arquiteto`, `visionario` e `realizador`. Inicie um contexto limpo por perfil.
2. Faça as ações da tabela, confira a área de desenho e os controles em 1280 × 800 e em tela estreita. No Molda completo, acrescente uma bola e um Torus ao modelo inicial e selecione Mover. Confira os eixos em 320 × 568, 390 × 844 e 820 × 650.
3. No Pensa, execute `e2e/board.spec.ts`. No Estúdio, repita os testes de manutenção da faixa em `e2e/cena-viva-faisca.spec.ts` e o de integração em `e2e/molda-library.spec.ts`. No Molda, use os casos de mesa e zoom de `e2e/scene-workshop.spec.ts` com toque habilitado.
4. Em `packages/member-shell`, rode `bun test ./tests/*{aulas,lesson,molda,pensa,pinta-studio,studio-gallery}*test.ts` em Bash. O conjunto cobre 550 casos em 94 arquivos, incluindo simulação de interações em DOM isolado. O caso `aulas-arquiteto-qr2` ultrapassou o tempo em uma rodada concorrente e passou isoladamente.

## Aulas e integrações

Nos componentes de aula do Pensa, do Pinta e do Molda, repetimos a captura local do documento antes e depois de uma edição em cada faixa. Nos 21 casos, a segunda captura mudou. O Pensa criou uma história ou recebeu a frase “Uma floresta com um rio”. O Pinta recebeu um traço no desenho em pixel. O Molda recebeu uma bola no modelo inicial da nave. A captura usou o mecanismo do editor com armazenamento local e não gerou entrega escolar.

Na bateria específica de faixas, passaram 166 casos das regras compartilhadas, 73 do Pensa, 376 do Pinta, 266 do Molda e 310 do Estúdio. O total do Molda considera os testes distintos. A execução conjunta parou de avançar na galeria e o arquivo inteiro foi repetido isoladamente. A bateria de aulas da seção anterior é separada.

O deploy manual de staging do Kids e do Família levou o código de aplicação até `e7dec2f09`. O teste de datas que falhou na primeira execução do CI já tinha sido corrigido no merge `aaa4aac0e`. Os 17 casos desse arquivo passaram localmente com a correção da equipe.

## Estúdio e verificação de tipos

A importação, edição na Ponte, gravação e recarga da Cena Viva usam duas escritas. A primeira atualiza o programa. A segunda registra os identificadores dos blocos e a versão do layout. O teste agora espera essa versão antes de comparar o conteúdo salvo com o reaberto.

No palco 3D, a renderização por software fez as interações do placar excederem o prazo de 60 segundos do bloco Repetir até. O teste de luz passou para o começo da partida. O prazo do jogo permanece igual. Ao repetir `e2e/cena-viva-expansion.spec.ts`, use o mesmo ambiente de módulos do pacote do Estúdio.

No Chromium local, passaram os dois percursos do arquivo de expansão da Cena Viva. Em cada palco, importamos o jogo, trocamos o sinal na Ponte, voltamos aos blocos, recarregamos, jogamos na prévia, baixamos o projeto, reimportamos e jogamos os arquivos exportados. Foram conferidos estrelas, sinais, luz, expressão, reinício e parada. Usamos uma cópia dos testes com caminhos locais, espera de 30 segundos nas asserções e teto total de 600 segundos por caso. Nenhum limite da aplicação foi alterado. Os tempos locais excederam os 120 segundos do teste padrão.

O TypeScript do projeto passou nos pacotes Pinta e Molda e na verificação dirigida dos arquivos alterados do Estúdio, do núcleo e da integração. A compilação completa do Estúdio com o compilador do repositório foi interrompida pelo reinício do ambiente. A verificação auxiliar pelo compilador nativo experimental passou no Pensa e indicou 42 erros TS2590 de tipos complexos em exemplos, testes e projetos de aula do Estúdio, fora dos arquivos alterados. A suíte completa do CI continua sendo a referência para o pacote.

## Limites da evidência

A matriz não comprova todos os caminhos de cada ferramenta. Permanecem a validação com uma conta de staging de cada faixa, a passagem completa por aulas e entregas em cada perfil, os dispositivos físicos, a avaliação de fala e áudio e a observação com alunos. A prova de integração de três formatos do Molda com o Estúdio usa o acervo de teste do playground. O teste da ponte do Pensa verifica a resolução do quadro e a leitura com respostas simuladas. Nenhuma entrega nova foi enviada à equipe nesta rodada.
