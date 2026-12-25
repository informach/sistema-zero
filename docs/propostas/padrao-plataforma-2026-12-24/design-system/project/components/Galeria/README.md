# Galeria de criações

É a tela "Meus jogos", "Meus desenhos", "Meus modelos" e "Minhas ideias", uma só para as quatro ferramentas.

## Quando usar

- **Usar:** Ao entrar no Estúdio, no Pinta, no Molda e no Pensa.
- **Não usar:** Em Minhas criações, que junta as quatro, nem no Mural.

## Como é

- **Partes:** O alto com Voltar, a placa e o Ouvir; continuar e começar, ou a abertura; procurar e filtrar; as criações; o que foi tirado, com volta por 30 dias. As janelas dela vêm juntas: uma pergunta por vez para começar, dar o nome, não deu para criar, espaço cheio e o pacote do "Baixar tudo", no pé da tela.
- **Texto:** A ferramenta muda só a palavra, a cor e o desenho. "Tirar daqui" e "Trazer de volta" são iguais nas quatro.
- **Para todos usarem:** Cada foto diz "Abrir" e o nome. O que acabou de acontecer é anunciado no pé da tela.

## O que muda por faixa

| Faixa | O que muda |
| --- | --- |
| Faísca | Continuar, dois começos e fotos grandes. Tirar tem Desfazer, sem a caixa. |
| Explorador | Entram a data, a ordem e a caixa "Tirei daqui". |
| Construtor | Entram a abertura na cor da ferramenta, os filtros e a tabela. |
| Inventor | Entram os arquivos. |
| Arquiteto | Cartões no lugar da tabela, e o botão de criar no alto. |
| Visionário | Três cartões por linha, com o número de versões. |
| Realizador | Começa por um cartão tracejado, como na ferramenta original. |

## No código

- **Peça:** `Galeria`, em `packages/ui/src/kids/galeria`. O que aparece em cada faixa está em `regrasDaGaleria`, e as palavras de cada ferramenta em `ASSUNTO`. As janelas são `JanelaDePasso`, `JanelaDoNome`, `JanelaNaoCriou` e `JanelaCheia`; o pacote, `PacoteSendoFeito`
- **Substitui:** As doze galerias de antes: a da Faísca, a do Explorador e a original, em cada ferramenta
