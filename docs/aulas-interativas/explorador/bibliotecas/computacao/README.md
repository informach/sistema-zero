# Computação · Explorador

## Básico

A **Vila dos Comandos** reúne seis missões para crianças de 7 e 8 anos. Cada missão tem três rodadas em sequência. A criança pode apontar, tocar ou usar o teclado, acompanhar a execução e refazer uma escolha. No fim de cada missão, o Zappy convida a criança a mostrar ou explicar o que descobriu.

| Missão | O que observar | BNCC |
| --- | --- | --- |
| O carteiro da praça | Programa movimentos em uma malha de três por três e identifica o destino pelo sino depois da pintura. | EF02CO01 e introdução a EF02CO02 |
| O mapa sem enfeites | Retira detalhes e compara dois mapas que preservam a pista da entrega. | EF02CO01 |
| Duas máquinas na oficina | Escolhe comandos da impressora e do carrinho, acompanha o resultado e corrige uma instrução. | EF02CO03 |
| O que dá para tocar? | Usa o teclado, cria uma imagem no programa e recupera a figura depois de trocar a tela. | EF02CO04 |
| A escola e a praça | Escolhe foto e gravação conforme a finalidade. A simulação usa imagens e sons locais, sem acessar sensores. | EF02CO05 |
| O número sem legenda | Interpreta o mesmo número como idade ou temperatura com a ajuda da fonte e da unidade. | EF03CO04 |

O básico trabalha cinco habilidades principais. A repetição contada de EF02CO02 continua no intermediário.

## Intermediário

Na **Estação dos Comandos**, a criança escolhe uma missão no mapa. Cada estrela corresponde a uma rodada confirmada pela API. A próxima rodada segue a sequência da missão. O cartão final propõe uma pergunta para explicar ou demonstrar a descoberta.

| Missão | O que observar | BNCC |
| --- | --- | --- |
| O trem dos carimbos | Monta um par, repete nos três vagões e altera a contagem para quatro sem reconstruir o par. | EF02CO02 |
| O passo da dança | Corrige uma inversão e cria uma dança de dois movimentos distintos com três voltas. | EF02CO02 |
| A caixa e a bola | Nega uma frase e compara os valores das duas frases antes e depois de guardar a bola. | EF03CO01 |
| A mesa dos sons | Conecta entrada e saída e encontra o ponto em que o sinal parou. | EF03CO06 |
| Um convite para todos | Escolhe a festa, combina imagem e texto, decora o cartão e compara dois recados por áudio ou leitura. | EF03CO08 |
| O tablet da turma | Diferencia fechar a janela de encerrar a sessão e pede ajuda para proteger os dados de outra pessoa. | EF02CO06 |

## Avançado

O **Parque das Descobertas** reúne sete missões para crianças de 7 e 8 anos. A criança pode escolher uma missão no mapa. As três rodadas avançam em sequência e cada estrela depende da confirmação da tentativa.

| Missão | O que observar | BNCC |
| --- | --- | --- |
| Pare no sino | Testa a regra com o sino perto, longe e na partida. Nesse último caso, o robô precisa tocar uma vez sem andar. | EF03CO02 e EF03CO03 |
| Caminho e som | Separa movimento e toque, testa a direção e programa o som na chegada. | EF03CO03 e EF03CO02 |
| A história do tucano | Guarda a cena escolhida em três formatos, edita o verbo e compara o resultado com o áudio original. | EF03CO05 |
| Busca no acervo | Pesquisa em dois navegadores simulados, um com busca por palavras e outro com guia por assunto, e compara as duas fontes na mesma tela para localizar o ninho. A prática em dois navegadores reais é uma extensão opcional acompanhada. | EF03CO07 |
| Antes de compartilhar | Respeita a recusa do colega, escolhe quem recebe a foto e prevê o que um repasse ainda revelaria. | EF03CO09 |
| O show das luzes | Combina direção e condição de parada para acender as luzes uma vez na estrela. | EF03CO02 e EF03CO03 |
| O ajudante sugeriu | Compara a figura do ajudante com o pedido, responde sim ou não sobre cada parte e diz se ela serve. As figuras já estão prontas no jogo, e a criança faz tudo sozinha. | EF03CO01 |

### Cobertura da faixa

Os três níveis trabalham as 15 habilidades principais da faixa, cinco em cada nível. A introdução a EF02CO02 na Vila é retomada na Estação com repetição contada. O Parque explora repetição com condição e retoma EF03CO01 em “O ajudante sugeriu”. A [conferência da BNCC](../../../../../packages/community-kids/public/computacao-explorador/bncc.html) em **Para o adulto** distingue os manifestos das propostas ainda em planejamento.

A busca do jogo usa um acervo local. Para observar a EF03CO07, abra **Para o adulto → Praticar em dois navegadores com a criança**. Acompanhe a busca da mesma informação em dois navegadores e duas ferramentas reais autorizadas. As quatro marcações da prática são temporárias. As estrelas da missão registram somente as ações no acervo do jogo.

## Cadastro e conferência em staging

### Parque das Descobertas

1. Importe [avancado.json](./avancado.json) pela chave `computacao-explorador-avancado`. Confira as sete atividades com a variante **Explorar o parque**. O [mapa](./mapa-avancado.json) documenta as rodadas e suas evidências.
2. Revise e publique as atividades e a biblioteca. Vincule a biblioteca completa ao nível avançado da trilha de Computação do Explorador. Publique a trilha e confira o acesso com o perfil da faixa.
3. No tucano, escolha uma fruta e guarde os três formatos. Retome em outra sessão e mude uma palavra. Confira o texto alterado, a imagem e o som original em **Para o adulto → A história do tucano**. Na tela, a frase original usa a narração do Zappy e a política de voz do Kids. Com a narração desativada, a frase aparece por escrito. Os três arquivos disponíveis para baixar são exemplos fixos e não capturam voz ou imagem da criança.
4. No show, retome após a primeira rodada e confira a cor escolhida. No desafio do sino, confirme que testar só o caminho não concede uma estrela. Confira a repetição de um envio interrompido, as 21 estrelas ao reabrir o mapa e o retorno à trilha.

### Estação dos Comandos

1. No Admin, importe [intermediario.json](./intermediario.json) com a chave `computacao-explorador-intermediario`. Confira seis atividades, cinco com a variante **Explorar a estação** e uma com **Passeio de trem** e **Dança do robô**. O arquivo [mapa-intermediario.json](./mapa-intermediario.json) descreve a sequência e as evidências para consulta.
2. Revise e publique as atividades e a biblioteca. Vincule a biblioteca inteira à trilha do Explorador e publique a trilha. Confira a abertura com um perfil autorizado. A seta do mapa deve retornar à trilha.
3. Experimente trocar a ordem dos carimbos, aumentar demais a contagem e corrigir o plano. Use **Rever** e confirme que o total não aumenta. Em **Para o adulto**, teste os passos mais lentos e, quando disponível, a narração automática.
4. Complete duas rodadas do convite e abra em outro navegador com o mesmo perfil. A festa e o enfeite voltam da tentativa. Verifique a opção de ler os recados sem voz. No tablet, nenhum endereço real é solicitado ou enviado.
5. Confira a retomada depois de guardar a bola e depois de pedir ajuda no tablet. Esses rascunhos e preferências ficam no navegador por aluno, biblioteca e revisões. Interrompa uma gravação e use **Tentar de novo**. Após as seis missões, confira as 18 estrelas ao reabrir.

### Vila dos Comandos

1. No Admin, importar [basico.json](./basico.json) como biblioteca com a chave `computacao-explorador-basico`. Conferir as seis atividades, as variantes **Explorar a vila** e os critérios. Revisar e publicar as atividades e a biblioteca. [mapa-basico.json](./mapa-basico.json) documenta a sequência e fica fora do importador.
2. Incluir a biblioteca inteira na trilha de Computação do Explorador, publicar a trilha e confirmar o acesso com um perfil da faixa. A seta do mapa retorna à trilha.
3. No carteiro, experimentar as três ordens de duas setas para a direita e uma para cima. Voltar após a segunda estrela e conferir se a rota reaparece com as cores novas. Na oficina, trocar a primeira ordem e desfazer a edição. No computador, carimbar uma figura e recuperar o mesmo desenho depois de trocar a tela.
4. Conferir **Ouvir**, **Parar**, **Dica** e o controle da narração automática em **Para o adulto**. Ao concluir, reabrir a biblioteca e conferir as 18 estrelas. Jogar novamente preserva o total.

O Kids confirma as estrelas pela API de tentativas. A rota e o carimbo da segunda rodada são recuperados pelo identificador da etapa. Os comandos ainda em edição, o histórico de desfazer e a preferência de narração ficam no navegador, separados por aluno, biblioteca e revisões. Se o envio falhar, a criança pode repetir a gravação.

## Manutenção

O [roteiro do Parque](../../../../../packages/community-kids/public/computacao-explorador/avancado/roteiro.json) alimenta o manifesto e o mapa avançados. Os arquivos PNG reproduzem as ilustrações da história e os MP3 para download pelo adulto usam a voz sintetizada pt_BR-faber-medium do Piper. O [roteiro da Estação](../../../../../packages/community-kids/public/computacao-explorador/intermediario/roteiro.json) alimenta o manifesto e o mapa intermediários. Ao mudar os objetivos ou as rodadas, atualize também as fichas do painel da BNCC. O [roteiro da Vila](../../../../../packages/community-kids/public/computacao-explorador/roteiro.json) reúne as falas, pistas e perguntas. O mapa usa [o componente de Computação](../../../../../packages/community-kids/src/components/kids/computacao/mapa.tsx) e a narração do Zappy. As fontes Baloo 2 e Nunito e os ícones Lucide seguem as [licenças usadas em Computação](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

Para gerar, validar e testar na raiz do repositório, execute

```sh
bun docs/aulas-interativas/explorador/bibliotecas/computacao/gerar.ts
bun docs/aulas-interativas/explorador/bibliotecas/computacao/intermediario.ts
bun docs/aulas-interativas/explorador/bibliotecas/computacao/avancado.ts
bunx biome format --write docs/aulas-interativas/explorador/bibliotecas/computacao/*.json
(cd packages/community-kids && bun test tests/computacao-parque.test.ts tests/computacao-estacao.test.ts tests/computacao-explorador.test.ts tests/computacao-faisca.test.ts)
```
