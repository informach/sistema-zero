# Transformando o vilão em aliado: atividades e tecnologia, proposta (30/12/2026)

Aguarda aprovação. Nada desta pasta está no aplicativo ainda.

O que ela pediu: refazer o curso para valer o preço pago, com aulas melhores, atividades em que a pessoa faz alguma coisa e a nossa
tecnologia ajudando em casa. Também pediu o guia de onde, quando e como usar cada ferramenta.

**Canvas:** https://claude.ai/artifact/W3R2zqkmFd3pb4evUkTRHg (53 pranchas em 8 páginas; as artes enviadas estão em `gen/blobs.json`).

**Guia das ferramentas:** [`FERRAMENTAS.md`](../../aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/FERRAMENTAS.md), na pasta do curso.

## O que a proposta tem

- **Dez atividades, uma por aula.** Todas seguem o mesmo caminho: Experimente, O que entrou em ação e Com o seu filho. São as
  atividades que o curso já tem, refeitas.
- **No vídeo:** 18 perguntas que param o vídeo, o botão Só ouvir e a frase que a pessoa guarda no plano.
- **Para usar em casa:** seis ferramentas que abrem pela situação (Ideia pra agora, Raio-X, Criar um jogo, Me ajuda com um momento,
  Contar como foi, Aconteceu algo estranho).
- **Depois do curso:** o lembrete do plano, o link para quem divide o cuidado e a página O que mudou por aqui.

São 13 atividades e recursos que já existem e melhoram, e 9 que o sistema ainda não tem.

## O que vale na implementação

- **Quem comprou só o curso usa tudo.** Nada depende da assinatura.
- **O Sistema Zero Kids aparece uma vez**, na aula 9, como exemplo. O curso vale com qualquer jogo ou vídeo que a criança já usa.
- **A tecnologia precisa justificar a presença.** Cada atividade diz o que só a tela faz. Se der para fazer igual no papel, não entra.
- **A criança é um símbolo**, escolhido pela pessoa. Não há nome, foto nem nota.
- **Voz, lembrete, link e Zappy ficam fora do bloco da aula**, porque o bloco roda sem internet e sem microfone.
- **Texto novo guardado** (Contar como foi e a frase do plano): precisa de campo próprio, de botão para apagar e de entrar na exclusão
  da conta.
- **Os roteiros já funcionam sem as ferramentas novas.** Dá para gravar antes de programar.

## Como montar

- `node gen/monta.mjs [Tela ...]` monta, mede e fotografa em `out/` e `shots/` (fora do repositório).
- `node gen/canvas.mjs` arruma as páginas e os post-its em `out/canvas/project`.
- `node gen/vista.mjs <página> <saida.jpg> [escala]` mostra uma página do canvas arrumada.
- `node gen/documento.mjs` escreve o `FERRAMENTAS.md`. O texto das ferramentas mora só em `gen/ferramentas.mjs`.
