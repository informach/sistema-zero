# Transformando o vilão em aliado: atividades e tecnologia, proposta (30/12/2026)

A ferramenta **Criar um jogo** oferece 18 jogos e 85 assuntos. Ela fica desligada até a equipe escolher um curso no Admin, abrir **Ferramentas**, ligar e escolher **Libera ao concluir**. Faça a conferência em um curso de teste. A aula indicada para este curso é a 5. Essa configuração continua pendente no curso real.

## Plano Telas Aliadas na Família

A pessoa monta a semana com os interesses e as respostas da ficha de cada filho. No dia, abre **Hoje**, lê ou escuta a frase e conta como foi. A semana seguinte leva essas escolhas em conta. Em **Já fizeram**, dá pra rever ou apagar um relato e baixar os cinco usos em PDF. **A semana** tem o outro PDF e o lembrete opcional por e-mail.

Para conferir a liberação, use um curso de teste na staging. No Admin, abra **Ferramentas**, escolha **Plano Telas Aliadas** e marque a aula 10 em **Libera ao concluir**. O aviso sobre as duas respostas que faltam permite salvar. A pessoa pode informar as habilidades no plano e cada dia começa como corrido até ela escolher outro tipo. O curso real depende de configuração pela equipe.

O mapa da aula 1 serve para a primeira ficha. O histórico antigo das aulas continua nas aulas. A pergunta sobre os últimos sete dias e as atividades de entrada e de saída ficam para a próxima etapa.

Os textos das três idades saem dos arquivos do curso. Depois de editar uma fonte, rode `bun --no-env-file scripts/cursos/gerar-plano.ts` na raiz. Acrescente `--check` para conferir as 425 ideias. O GitHub verifica os arquivos e guarda as imagens em seis larguras nos dois navegadores.

Na Família, o cartão fechado indica a aula que libera o bônus. Na aula 10, a comemoração oferece **Abrir o meu plano**. Para o jogo, a conclusão mostra **Abrir agora** na comemoração. A liberação vale para a conta no curso, mesmo ao corrigir fichas ou trocar a aula no Admin. Escolha **Desde o começo do curso** para acesso imediato. Uma aula arquivada ou fora do ar também dá acesso imediato, com aviso à equipe.

O verificador distingue informações ausentes, opcionais e tardias. A participação conta nas atividades de coleta que forem marcadas como critério, inclusive se a pessoa responder “ainda não sei”. O mapa da aula 1 fornece os assuntos apenas para a primeira ficha. O convite da pergunta 2 só aparece se uma aula publicada recolher a habilidade. A aula atual ainda não a recolhe. Ideia pra agora e O que isso exercita? continuam na proposta.

Para revisar os desenhos e as histórias sem abrir o curso, rode na raiz `bun --no-env-file packages/familia/scripts/revisao-jogos.ts revisao.html` e abra o arquivo. O [pedido de implementação](PROMPT-CODEX-criar-um-jogo.md) inclui as quatro regras adicionais na seção 11. O [recado de liberação](RECADO-CODEX-liberar-ferramentas.md) prevalece sobre as orientações anteriores.

O que foi pedido: refazer o curso para valer o preço pago, com aulas melhores, atividades em que a pessoa faz alguma coisa e a nossa
tecnologia ajudando em casa. A segunda versão reviu cada atividade e cada ferramenta. Esta é a **terceira**, e ela corrige o foco.

**O foco do curso:** a pessoa passa a enxergar a tela como uma ferramenta poderosa e sabe usar essa ferramenta no desenvolvimento do
filho. Tempo de tela é só uma citação breve na aula 1. Nada mais pergunta, mede ou aconselha sobre horário, limite ou hora de parar.

**Canvas:** https://claude.ai/artifact/W3R2zqkmFd3pb4evUkTRHg (131 pranchas em 11 páginas; as artes enviadas estão em `gen/blobs.json`).

**Guia de onde, quando e como usar:** [`FERRAMENTAS.md`](../../aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/FERRAMENTAS.md), na pasta do curso.

**Quem programa:** o Codex, uma ferramenta por vez. O primeiro pedido é [`PROMPT-CODEX-criar-um-jogo.md`](PROMPT-CODEX-criar-um-jogo.md): o cadastro no admin,
o Jogo de Treino completo e a ferramenta “Criar um jogo”.

## O que a proposta tem

- **A régua.** Todo item responde a quatro perguntas: que uso da tela é este, o que a tela permite aqui, o que a criança exercita e onde
  isso ajuda, e o que a pessoa faz em casa. Toda atividade fecha com o quadro “A tela permitiu, ele exercitou, onde isso ajuda”.
  `gen/monta.mjs` reprova a tela que fechar sem ele ou falar de tempo de tela.
- **A medida.** Quatro perguntas sobre o adulto, na ordem da promessa: como enxerga as telas, como usaria o que o filho adora, se sabe
  dizer o que ele exercita e quantas vezes aproveitou um vídeo ou jogo para ajudar. São feitas antes do primeiro vídeo e depois do último.
  A quarta volta sete dias depois.
- **O filho.** Primeiro nome, menino ou menina e idade, no primeiro passo do mapa (aula 1). Os textos falam do Theo ou da Lara.
- **Atividade ou ferramenta, nunca as duas** (decisão de 31/12/2026). A atividade é pra aprender: fica dentro da aula e tem fim. A ferramenta é pra usar com o filho: fica na página do curso e
  continua depois dele. O Plano Telas Aliadas é só ferramenta.
- **Dez atividades, uma por aula**, revistas em 01/01/2027 depois que as falas das dez aulas fecharam. Cada uma treina o que o vídeo ensinou, num caso que não está nele. Da aula 3 à 8, a pessoa
  escolhe o que diria, e a criança reage. As das aulas 4, 5, 6, 8 e 9 foram refeitas. No fim, sai uma frase pra casa na idade do filho, e a atividade seguinte pergunta como foi (`gen/t1-comeco.mjs`,
  `gen/t2-aulas-4-7.mjs`, `gen/t3-aulas-8-9.mjs` e `gen/arte-atividades.mjs`). Nenhuma fala mudou. A da aula 10 é “Antes de ir”: as perguntas do começo do curso, com as duas respostas
  lado a lado.
- **Três ferramentas**, só na página do curso, acima das aulas: O que eu digo agora?, Criar um jogo e Plano Telas Aliadas. Nenhuma entra dentro de uma aula (decisão de
  31/12/2026). No plano, a semana já vem pronta (decisão de 01/01/2027): a pessoa marca os dias e diz como
  vai estar em cada um. O plano reveza os interesses e os cinco usos da tela, põe primeiro o que treina as habilidades marcadas e dá a frase de cada dia, no
  tamanho da idade (`interesses.txt`, `pistas.txt`, `idades.txt` e `plano-geral.txt`).
- **A ferramenta é bônus de quem faz o curso** (decisão de 31/12/2026). Cada uma abre quando a pessoa conclui uma aula, escolhida no admin em “Libera ao concluir”: O que eu digo agora? na 3,
  Criar um jogo na 5 e Plano Telas Aliadas na 10. Em 01/01/2027 a Helena tirou “O que isso exercita?” e trocou “Ideia pra agora” por “O que eu digo agora?”,
  com 26 situações (`situacoes.txt`, página de leitura em `gen/situacoes.mjs`). As frases foram aprovadas em 01/01/2027, e as telas estão em `gen/t12-dizer.mjs`, com os desenhos em `gen/arte-situacoes.mjs`. Antes disso, ela aparece com cadeado e o nome da aula que libera. Na hora em que abre, a comemoração de fim de
  aula mostra “Você liberou uma ferramenta”. Depois de aberta, não fecha mais. O mapa da aula 1 e a pergunta “onde ele mais precisa” da aula 2 contam para concluir a aula. O recado ao
  Codex é [`RECADO-CODEX-liberar-ferramentas.md`](RECADO-CODEX-liberar-ferramentas.md).
- **Criar um jogo**, refeito em 31/12/2026: a pessoa responde três perguntas (o assunto, o que vale a pena exercitar e como ele tá hoje) e o jogo sai pronto. Ele muda com
  as três respostas e com a idade do filho. São nove habilidades, dois jogos em cada uma: as oito da aula 2, com a que a pessoa marcou lá em primeiro, e “Lidar com o que sente”.
  O botão “Outro jogo” troca pelo segundo jogo da mesma habilidade. As telas dos 18 jogos estão na página 6 do canvas. O código fica em `gen/criar-jogo.mjs` (as três perguntas),
  `gen/jogos.mjs` (os jogos) e `gen/arte-jogos.mjs` (desenhos, cenários e o conjunto de cada assunto). O Estúdio aparece só no quarto vídeo da aula 5, na tela em que o Júlio monta o jogo.
- **O cadastro no admin**, desenhado em 31/12/2026 (página 9 do canvas, `gen/t7-admin.mjs`): as ferramentas são programadas na plataforma, servem para qualquer curso e são ligadas na aba nova
  “Ferramentas” do curso. **Cada ferramenta diz do que precisa saber** (nome, idade, assunto, o que exercitar), **cada atividade diz o que recolhe**, e o verificador cruza as duas coisas: mostra
  quem recolhe, o que falta e o que só chega depois de a ferramenta abrir. Ele avisa e não impede de publicar. Quando falta alguma coisa, a própria ferramenta pergunta à pessoa. As atividades
  continuam como “Exploração interativa”.
- **O visual dos jogos**, desenhado em 31/12/2026 e aprovado no mesmo dia (página 10 do canvas, `gen/t8-visual.mjs`, `gen/t9-tipos.mjs`, `gen/t10-assuntos.mjs`,
  `gen/arte-treino.mjs`, `gen/cenarios-treino.mjs`, `gen/lugares-treino.mjs`, `gen/gente-treino.mjs`, `gen/assuntos-treino.mjs` e
  `gen/desenhos-comuns.mjs`, com os 24 de fruta, bicho e comida). O pedido ao Codex é [`PROMPT-CODEX-visual-dos-jogos.md`](PROMPT-CODEX-visual-dos-jogos.md) e vem depois do “Criar um jogo”. Tem os dez tipos de jogo, os 30 cenários, as
  16 peças, os oito que contam os jogos em tamanho grande, com sete caras, e a tabela que dá um lugar para cada um dos 85 assuntos. As setas do robô ficam na tela quando ele bate, com a que bateu marcada. Os três jogos do vídeo 4 da aula 5, em três momentos: o
  começo, quando ele erra e quando ele acerta. São o exemplo de um capricho só, no motor do Jogo de Treino, para o Estúdio e para “Criar um jogo”: cenário na tela inteira, personagem grande que
  reage, peça desenhada pelo nome, movimento e festa, nos dez tipos de jogo. O quadro “Todo jogo sai com esse visual” diz de onde vem cada desenho. Depois de programado, as telas do vídeo 4
  (`telas/treino-*.webp`, na pasta do curso) são fotografadas de novo, e só então ele é gravado.
- **O Jogo de Treino como curso próprio:** esboço de seis aulas, “Crie jogos pro seu filho”. Vem depois deste curso.

## O que o sistema ainda não tem

- Guardar as respostas do começo e do fim, com botão para apagar, e o resumo somado para a equipe.
- “Criar um jogo” fora do Estúdio. Dos 18 jogos, seis já rodam no motor do Jogo de Treino, dois pedem um ajuste pequeno e dez pedem cinco peças novas (quadro
  “O que já roda e o que falta”). Cada um dos 85 assuntos precisa do seu conjunto: personagem, oito objetos, cenário, destino, obstáculo e três histórias. As artes nascem no Pinta.
- Usar o plano também em cursos de teste com as habilidades e os três tipos de dia recolhidos nas aulas. A primeira escolha na ferramenta preenche o que estiver em branco na ficha.
- O tipo “Atividade pronta da plataforma”, para as doze telas de atividade. O pedido está em `PROMPT-CODEX-dez-atividades.md` (01/01/2027).
- “O que eu digo agora?” e a tela “Aconteceu algo estranho”. O pedido está em `PROMPT-CODEX-o-que-eu-digo-agora.md` (01/01/2027), com 24 prints em Downloads.
- Para vender o curso próprio a quem não assina: o Estúdio aberto na conta do adulto que comprou e o bloco do Estúdio aceito em curso para adulto
  (`packages/core/src/course/learner.ts` recusa hoje).

## O que vale na implementação

- **Quem comprou só o curso usa tudo.** Nada depende da assinatura.
- **O Sistema Zero Kids aparece nas aulas 3 a 10 como exemplo**, só pela marca e pelas telas, sem dizer que é nosso. Da aula 5 em diante, só no vídeo 3. O curso vale com qualquer jogo ou vídeo que a criança já usa.
- **O filho não recebe nota**, e a tela não promete resultado na escola.
- **As atividades são telas da plataforma**, e não páginas em HTML dentro de um quadro: o quadro roda sem internet e sem microfone, e elas
  precisam do filho, das ideias na idade dele, da voz e do que a pessoa combinou de tentar.
- **Roteiros e apostila já estão no foco.** As aulas 3 e 4 foram refeitas em 30/12/2026 e as aulas 5 a 10, em 31/12/2026, com um jeito de ajudar por vídeo. A apostila acompanhou. A fala só
  chama a atividade pelo nome, sem explicar, então a atividade pode mudar sem nova gravação. Os textos estão no `FERRAMENTAS.md`.
- **As cenas que mostram as ferramentas** (quarto vídeo da aula 5 e terceiro da aula 10) só são gravadas depois que elas estiverem no aplicativo, com a tela real.
- **Títulos antigos de aula** ainda aparecem em `packages/familia/src/lib/entrada-curso.ts` e `packages/core/src/skills/index.ts`.
  Atualizar junto.

## Como montar

- `node gen/monta.mjs [Tela ...]` monta, mede e fotografa em `out/` e `shots/` (fora do repositório).
- `node gen/canvas.mjs` arruma as páginas e os post-its em `out/canvas/project`.
- `node gen/vista.mjs <página> <saida.jpg> [escala]` mostra uma página do canvas arrumada.
- `node gen/ideias.mjs` monta em `out/ideias` a página de conferência das 425 ideias, com o dia com tempo e o dia corrido: https://claude.ai/artifact/Bk1fDCxCyCVKhvib6C6YyW
- `node gen/documento.mjs` escreve o `FERRAMENTAS.md`. O texto das atividades e ferramentas mora só em `gen/ferramentas.mjs`.

## O que eu digo agora?

A ferramenta usa 26 situações, 156 frases e 52 ilustrações. Para revisar o material, rode `bun packages/familia/scripts/dizer.mjs --check`. A prova `dizer-browser.mjs` confere os desenhos sem internet nos dois navegadores. O Admin escolhe a aula por curso. Em “Transformando o vilão em aliado”, a escolha para staging é a aula 3. “Aconteceu algo estranho” acompanha o curso desde a habilitação. Nenhuma situação fica na ficha.

## Como conferir as doze atividades

Abra [as dez aulas de teste](aulas-teste/) para importar uma aula por vez em um curso de teste isolado. A primeira traz a reflexão opcional antes do mapa. A segunda traz as cenas e a escolha das dificuldades. As outras oito têm uma atividade cada. [Os doze blocos avulsos](atividades/) servem de exemplo. Importar dois arquivos avulsos na mesma aula pode substituir o primeiro.

No Admin, abra a exploração interativa e escolha **Atividade pronta da plataforma**. Confira a descrição e os dados que a atividade recolhe. Faça a prévia sem gravar. Para testar a sequência, use apenas o curso de teste com as ferramentas configuradas. Os arquivos não contêm os vídeos nem publicam o curso.

Na Família, confira o mapa com dois filhos, tente uma frase diferente em **Leve pra casa**, reabra a atividade e compare as respostas na última aula. Sete dias depois, abra **A semana** no plano. A resposta entra na comparação. As respostas escritas ficam privadas.

As provas do fluxo familia-larguras usam contas simuladas. Os testes de banco e de exclusão rodam no CI completo. O teste no domínio de staging, a medição em 4G e o envio controlado de e-mail dependem da aprovação visual e da configuração do ambiente.
