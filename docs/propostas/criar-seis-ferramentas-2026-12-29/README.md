# Criar com seis ferramentas: Sonora e Meu Computador, proposta (29/12/2026)

Aprovada em 29/12/2026 e implementada no Kids e na Família em cinco entregas: a conta conhece as músicas, a página Criar, o Sonora
por dentro, o alto do Meu Computador e a Família. O funcionamento de cada parte está nos `CLAUDE.md` do member-shell ("O Sonora" e "O
alto do Meu Computador"), do community-kids ("Criar e Minhas criações") e do familia ("O Sonora e o Meu Computador em Criar").

O que ficou diferente do desenho, e por quê:

- **Família, tirar uma música:** pergunta antes e apaga de vez, como no Pinta e no Molda do adulto. Não há "Tirei daqui" (o canvas
  já foi corrigido).
- **Família, conta sem o Estúdio:** as músicas ficam só no aparelho. O cartão e o Sonora dizem isso.
- **Meu Computador no celular:** o Ouvir continua ao lado do nome.
- **Sonora dentro da aula, no celular:** a casa tem 40 px de largura e 44 de altura, para caberem as oito.

O que ela pediu: a página Criar de cada faixa e da Família com as entradas do Sonora e do Meu Computador, mudando o mínimo
possível do desenho já aprovado; e as duas ferramentas por dentro, com o que estiver fora do design system ajustado.

**Canvas:** https://claude.ai/artifact/Bsks2o4QY7zXFyV7HRSLh2 (149 pranchas em 9 páginas; as artes enviadas estão em `gen/blobs.json`).

## Como está organizado

- Página 0: o mapa para a equipe. Páginas 1 a 7: uma por faixa. Página 8: a Família.
- A prancha mostra só a tela, com o texto que a pessoa lê. A explicação para a equipe fica no post-it embaixo dela.

## O que vale na implementação

- **Criar:** os dados são os de `faixas-no-padrao-2026-12-24/gen/t8-criar.mjs` com duas ferramentas a mais. Nenhum cartão foi
  redesenhado. Na Faísca, a primeira vez passa a 3×2. Do Arquiteto em diante, a fileira de quatro vira duas de três.
- **Cores:** Sonora é rosa e Meu Computador é verde, no menu, no Criar, na galeria e na Família. O amarelo é só o de seguir.
- **Meu Computador não entra em "Minhas criações" nem no filtro:** os arquivos dele ficam só no aparelho.
- **As duas abrem para qualquer perfil com faixa**, como hoje: não existe a versão com cadeado.
- **Galeria do Sonora:** as partes das outras galerias. Novo no Sonora: ouvir sem abrir, começar de uma música pronta (Faísca e
  Explorador), Nome, Cópia, Tirar e "Tirei daqui" (a conta já guarda as músicas por 30 dias). A capa nasce das notas da música.
- **Editor do Sonora:** sai a faixa com o nome "Sonora", fica só a barra da música (`t9-kit.mjs`, `barra`). O volume vai para o pé,
  ao lado do Tocar. Casas de 44 px ou mais. Cabe inteiro em 1366×650. No celular, oito passos por vez, como hoje.
- **Família:** a tela real de `familia-mesa-2026-12-15`, com três cartões por fileira, o seletor com as seis e o botão principal azul.

## Como montar

`node gen/monta.mjs [--f faisca,familia] [--abas 1] [Tela ...]` monta, mede e fotografa em `out/` e `shots/` (fora do repositório).
`python gen/mini.py` faz as miniaturas do mapa, `node gen/palavras.mjs` procura palavra partida e `node gen/canvas.mjs` junta tudo.
