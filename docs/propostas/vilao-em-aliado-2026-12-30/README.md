# Transformando o vilão em aliado: atividades e tecnologia, proposta (30/12/2026)

Aguarda aprovação. Nada desta pasta está no aplicativo ainda.

O que foi pedido: refazer o curso para valer o preço pago, com aulas melhores, atividades em que a pessoa faz alguma coisa e a nossa
tecnologia ajudando em casa. Depois da primeira versão, veio o pedido de rever a fundo cada atividade e cada ferramenta: medir o que o
curso promete, mostrar onde o filho é cadastrado, dar um propósito só a cada atividade, repensar as ferramentas e reaproveitar o que a
plataforma já tem, como o Jogo de Treino. Esta é a segunda versão.

**Canvas:** https://claude.ai/artifact/W3R2zqkmFd3pb4evUkTRHg (61 pranchas em 8 páginas; as artes enviadas estão em `gen/blobs.json`).

**Guia de onde, quando e como usar:** [`FERRAMENTAS.md`](../../aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/FERRAMENTAS.md), na pasta do curso.

## O que a proposta tem

- **A medida.** Quatro perguntas sobre o adulto, cada uma tirada de um pedaço da promessa do curso: o que pensa, o que responde, o que
  percebe e quantas vezes a tela virou conversa. São feitas antes do primeiro vídeo e depois do plano. A quarta volta sete dias depois.
- **O filho.** Idade e desenho, no primeiro passo do mapa (aula 1). Aparece em todas as telas como “Seu filho, 8 anos”, e é ali que a
  pessoa troca ou acrescenta outro. Quem já tem os filhos no Kids escolhe pelo nome.
- **Dez atividades, uma por aula.** Cada uma mostra o propósito no alto, usa um caso que não está no vídeo e termina com uma frase para
  casa.
- **Quatro ferramentas**, na página do curso: Ideia pra agora, Vale a pena?, Criar um jogo e Meu plano. Eram seis.
- **Criar um jogo** usa o motor do Jogo de Treino, com cartões no lugar dos blocos. O editor do Estúdio não entra neste curso.
- **O Jogo de Treino como curso à parte:** esboço de seis aulas, “Crie jogos pro seu filho”.

## O que o sistema ainda não tem

- Guardar as respostas do começo e do fim, com botão para apagar, e o resumo somado para a equipe.
- Mais de um filho no mapa, com desenho, e o mapa chegando em todas as atividades. Hoje só o plano e o banco de ideias recebem.
- “Criar um jogo” fora do Estúdio, com o avião que sobra quando a resposta passa de dez.
- A frase da semana, o “Como foi?” e o lembrete por e-mail.
- Para o curso à parte: o Estúdio aberto na conta do adulto que comprou e o bloco do Estúdio aceito em curso para adulto
  (`packages/core/src/course/learner.ts` recusa hoje).

## O que vale na implementação

- **Quem comprou só o curso usa tudo.** Nada depende da assinatura.
- **O Sistema Zero Kids aparece uma vez**, no fim da aula 9. O curso vale com qualquer jogo ou vídeo que a criança já usa.
- **O filho não recebe nota**, e a tela não promete resultado na escola.
- **Voz, lembrete e texto guardado ficam fora do bloco da aula**, porque o bloco roda sem internet e sem microfone. Por isso “Antes de
  começar”, “Antes de ir” e “Meu plano” são telas da plataforma.
- **As falas dos roteiros não mudam.** Só a linha que descreve a atividade muda, no dia em que a atividade nova entrar. Os textos estão
  no `FERRAMENTAS.md`.
- **Títulos antigos de aula** ainda aparecem em `packages/familia/src/lib/entrada-curso.ts` e `packages/core/src/skills/index.ts`.
  Atualizar junto.

## Como montar

- `node gen/monta.mjs [Tela ...]` monta, mede e fotografa em `out/` e `shots/` (fora do repositório).
- `node gen/canvas.mjs` arruma as páginas e os post-its em `out/canvas/project`.
- `node gen/vista.mjs <página> <saida.jpg> [escala]` mostra uma página do canvas arrumada.
- `node gen/documento.mjs` escreve o `FERRAMENTAS.md`. O texto das atividades e ferramentas mora só em `gen/ferramentas.mjs`.
