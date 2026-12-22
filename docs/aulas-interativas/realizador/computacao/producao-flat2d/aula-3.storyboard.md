# Aula 3 · O saldo de vagas

Objetivo observável: Reutilizar uma regra de saldo, investigar um erro de limite e verificar o efeito de uma desistência. · BNCC: EM13CO01 · EM13CO02 · EM13CO06 · Faça você: Escolher a conta do saldo e o turno que ainda recebe alguém, com a mesma regra para salas de tamanhos diferentes; depois, corrigir a condição e o momento de atualizar o saldo para que só o primeiro de dois pedidos entre.

Fala, Na tela, Faça você e pistas: [roteiro da aula](../roteiros/aula-3.md). Voz da professora: [aulas-realizador.elevenlabs.txt](../vozes/aulas-realizador.elevenlabs.txt). Alcance na BNCC: [ALINHAMENTO.md](ALINHAMENTO.md). Acervo e poses: [README](README.md).

## Clipe computacao-realizador-a03-p01 · Uma regra, dois tamanhos

Duração estimada: 69 s (pela fala) · Elenco: Helena · Cenário: `estacionamento-do-mercado`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “Na entrada do estacionamento do mercado,” | conjunto | Entrada de um estacionamento de mercado: uma cancela e um painel com duas linhas, térreo e subsolo, cada uma com o número de vagas livres ainda apagado. | Helena `apresentar` | cancela | situar |
| 2 | “vagas do andar menos carros que estão lá dentro.” | detalhe | Ao lado do painel, uma caixa de regra desenhada: um quadrado de vagas, um sinal de menos e um carrinho; um contorno passa pelas três partes. | Helena `apontar-d`, câmera parada na regra | painel | a regra |
| 3 | “Quando um carro entra, o número desce;” | detalhe | Um carro passa pela cancela, e o número do térreo desce um; outro sai, e o número sobe um. | Helena `apresentar` | regra | o estado que muda |
| 4 | “Quantas vagas livres o painel mostra?” | detalhe | O térreo com 30 vagas e 26 carrinhos desenhados, e o número do painel apagado; câmera parada. **Pausa de 4 s.** | Helena `escuta`, boca em repouso | tudo | aplicar a regra |
| 5 | “Quatro: 30 menos 26.” | detalhe | O número do térreo acende: 4. | Helena `contar-dedos` | carrinhos | confirmar o aquecimento |
| 6 | “O subsolo é menor, com 18 vagas,” | comparação | Os dois andares lado a lado, na mesma escala: o térreo maior e o subsolo menor, com a mesma caixa de regra encaixada nos dois. | Helena `apresentar` | painel | reaproveitar |
| 7 | “só mudaram os números de entrada.” | detalhe | A caixa de regra fica igual; só as duas entradas, vagas e carros, trocam de valor no subsolo, com o resultado do subsolo ainda escondido. | Helena `apontar-e` | regra | nomear a ideia |
| 8 | “O que precisa ser igual nos dois andares para a mesma regra servir,” | comparação | Os dois andares parados lado a lado, com a mesma regra; nenhuma parte é marcada. **Pausa de 7 s.** | Helena `escuta`, boca em repouso | tudo | justificar o reuso |
| 9 | “Guarde essa ideia,” | médio da professora | Corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, duas salas de tamanhos diferentes, manhã e tarde, com os números escondidos. | Helena `apresentar` | tela | passar a vez |

**Termina em:** as duas salas da oficina, de tamanhos diferentes, com os números escondidos; Helena olha para quem assiste.

**Acervo usado:** `helena`; cenário `estacionamento-do-mercado`; objetos `painel-de-vagas`, `regra-do-painel`, `dois-andares`, `turnos-da-oficina`.

## Clipe computacao-realizador-a03-p02 · O lugar que não existia

Duração estimada: 70 s (pela fala) · Elenco: Helena, Débora adulta · Cenário: `sede-da-associacao`

| # | Âncora (fala exata) | Plano | Imagem e movimento | Atuação | Fica parado | Função |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | “A associação de moradores fretou uma van de 16 lugares” | conjunto | Frente da sede da associação de moradores: uma van estacionada, com dezesseis bancos desenhados em fileiras pela janela, e a Débora com uma prancheta. | Helena `apresentar`; Débora `apresentar` | van | situar |
| 2 | “enquanto o número de inscritos for até 16.” | detalhe | Na planilha do notebook, uma caixa de regra com o rótulo até 16 e um contador de inscritos ao lado. | Helena `apontar-d`, câmera parada na regra | van | a regra |
| 3 | “a planilha nunca recusou ninguém.” | detalhe | O contador sobe de um em um, e a regra deixa passar cada inscrição com um selo redondo; a Débora acompanha, tranquila. | Débora `apresentar` | van | a confiança na planilha |
| 4 | “Com 16 inscritos, a regra até 16 deixa entrar mais um?” | detalhe | O contador em 16, ao lado da regra até 16; câmera parada. **Pausa de 4 s.** | Helena `escuta`; Débora `pensar`, boca em repouso | tudo | testar a fronteira |
| 5 | “Deixa, porque 16 ainda está dentro do até 16.” | detalhe | O contador passa para 17, e a regra deixa passar; um contorno marca o 16 como fronteira. | Helena `apresentar` e `joinha-cima` | van | confirmar o aquecimento |
| 6 | “no dia do passeio faltou um banco.” | detalhe | Dentro da van, dezesseis bancos ocupados e uma pessoa de pé no corredor, sem rosto detalhado. | Débora `surpresa` | planilha | a consequência |
| 7 | “O erro mora no limite,” | comparação | A cena vira esquema: uma régua de inscritos de 14 a 17, com o 16 marcado como fronteira; nenhum caso é testado ainda. | Helena `apresentar` | van | nomear a ideia |
| 8 | “Que inscrições você testaria antes de abrir a planilha para o bairro,” | detalhe | A régua de 14 a 17 com casas de teste vazias embaixo; as casas pulsam. **Pausa de 7 s.** | Helena `escuta`, boca em repouso | tudo | escolher casos de teste |
| 9 | “Agora é a sua vez:” | médio da professora | Corte para o balcão da Oficina: Helena volta ao primeiro plano; na tela grande, as duas salas e dois pedidos esperando diante de uma vaga. | Helena `apresentar` | tela | passar a vez |

**Termina em:** as duas salas e os dois pedidos diante de uma vaga na tela grande; Helena olha para quem assiste.

**Acervo usado:** `helena`, `debora`; cenário `sede-da-associacao`; objetos `van-da-excursao`, `regra-ate-16`, `casos-de-fronteira`, `turnos-da-oficina`.
