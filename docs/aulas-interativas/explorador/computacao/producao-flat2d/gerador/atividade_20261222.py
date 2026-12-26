"""Registro da revisão do Faça você da Computação do Explorador pela régua da Faísca (22/12/2026).

Uso único e idempotente, na raiz do repositório:

    python docs/aulas-interativas/explorador/computacao/producao-flat2d/gerador/atividade_20261222.py

Grava nos manifestos o texto revisado de cada momento: o pedido (`prompt`), as pistas (`hints`), a
segunda instrução (`config.depois`) e os retornos (`solution.ajuste`, `tente`, `explanation`). As
soluções, as cenas e as opções não mudam. Rodar de novo não muda nada. Depois dele, rode o gerar.py
com --escrever (os roteiros e o arquivo do Zappy leem o pedido e as pistas dos manifestos). O porquê
está no REVIEW.md, seção "Revisão do Faça você pela régua da Faísca".

A régua (docs/aulas-interativas/REVISAO-DAS-EXPERIENCIAS.md): o pedido diz uma ação por vez, sem o
dado que entrega a resposta; a primeira pista aponta onde olhar e a segunda aproxima, sem dizer a
escolha; os retornos dizem o que observar.
"""

import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
CURSO = Path(__file__).resolve().parents[2]

# (aula, momento): campos novos. prompt e hints são da interação; depois, do config; ajuste, tente e
# explanation, da solução.
ATIVIDADE = {
    (1, 0): dict(
        prompt='Monte o bilhete até a barraca. Guarde só duas pistas.',
        hints=['Olhe a praça: o que fica entre o começo e a barraca?',
               'Uma das três pistas só enfeita a praça.'],
        ajuste='A flor enfeita, mas não ajuda a chegar à barraca. Troque essa pista.',
    ),
    (1, 1): dict(
        prompt='Agora o destino é a flor. Monte o bilhete de novo.',
        hints=['Compare com o bilhete de antes: o destino mudou.',
               'Uma pista continua servindo. Qual só servia para a barraca?'],
    ),
    (2, 0): dict(
        hints=['Ponha o dedo no robô e conte as casas até a bandeira.',
               'Quantas casas o robô precisa subir? E quantas precisa andar para a direita?'],
    ),
    (2, 1): dict(
        hints=['Teste e veja em qual seta o robô para.',
               'Olhe as casas em volta da pedra: por qual fileira o robô passa livre?'],
        ajuste='A pedra está logo depois da saída. Troque a seta marcada.',
        tente='Siga o robô casa por casa até a bandeira.',
    ),
    (3, 0): dict(
        prompt='Copie a faixa do pedido. Escolha o carimbo e as batidas.',
        hints=['Olhe o primeiro desenho do pedido.',
               'Conte os grupos de duas figuras.'],
        tente='Sua tira tem outro número de pares. Conte os pares do pedido.',
    ),
    (3, 1): dict(
        prompt='Agora o pedido é outro. Copie a tira nova.',
        ajuste='Olhe o primeiro desenho do pedido e o do seu carimbo.',
    ),
    (4, 0): dict(
        prompt='Pare na bandeira. Escolha a regra e marque quantos passos o trem vai dar.',
        hints=['Imagine o trem andando com cada regra. Onde ele para?',
               'Comece na casa seguinte à do trem. Conte até a casa da bandeira.'],
        ajuste='Com três passos, o trem passou da bandeira. Qual regra para no lugar certo?',
    ),
    (4, 1): dict(
        prompt='A bandeira mudou de lugar. Escolha a regra e marque quantos passos o trem vai dar.',
        hints=['Com cada regra, o trem sai do lugar?',
               'Se já chegou, precisa sair do lugar?'],
        ajuste='Com três passos, o trem sai da bandeira. Qual regra olha antes de andar?',
        tente='Quantos passos o trem dá se já começa na bandeira?',
    ),
    (5, 0): dict(
        prompt='Olhe o robô e a caixa. Confira uma frase de cada vez.',
        ajuste='Olhe onde o robô está e leia a frase de novo.',
        tente='O robô não saiu do lugar. O que a palavra NÃO faz com a frase?',
    ),
    (5, 1): dict(
        prompt='O robô mudou de lugar. Confira as duas frases de novo.',
        hints=['Procure o robô. Ele está dentro ou fora da caixa?',
               'Apareceu a palavra “não”? Agora a frase diz o contrário.'],
        explanation='O robô ficou fora da caixa. Por isso é verdade que ele não está dentro dela.',
        ajuste='Olhe a caixa: o robô está lá dentro?',
        tente='Leia a frase com NÃO e olhe a cena de novo.',
    ),
    (5, 2): dict(
        prompt='Compare as torres. Confira cada frase com atenção.',
        ajuste='Conte os blocos de cada cor. Qual torre vai mais alto?',
        tente='Esconda o começo “não é verdade que”. Confira o resto. Depois inverta a resposta.',
    ),
    (6, 0): dict(
        prompt='Monte a cena do barco. Onde ele pode navegar?',
        depois='Que movimento leva o barco até a estrela do outro lado?',
        hints=['Busque a água.',
               'Depois do lugar, pense: como um barco anda?'],
        tente='Um barco consegue subir pelo ar? Mude o movimento.',
    ),
    (6, 1): dict(
        prompt='Agora monte a cena do balão. Onde ele pode voar?',
        depois='Que movimento leva o balão até a estrela lá no alto?',
        hints=['Procure as nuvens.',
               'Compare a altura do balão com a da estrela.'],
    ),
    (7, 0): dict(
        prompt='Toque no aparelho para desenhar com o dedo.',
        depois='Toque no programa para pintar o cartaz.',
        hints=['Para desenhar com o dedo, o aparelho precisa de quê?',
               'Veja qual programa tem um pincel.'],
    ),
    (7, 1): dict(
        prompt='Para gravar um convite, toque na peça que recebe a voz.',
        tente='O pincel é para desenhos. Qual programa guarda sons?',
    ),
    (7, 2): dict(
        depois='No mercado, qual aparelho lê as listrinhas do pacote?',
        explanation='O tablet tem câmera e é fácil de levar. O leitor lê as listrinhas e o computador procura o preço.',
    ),
    (8, 0): dict(
        prompt='Toque na peça que envia a letra A.',
        depois='A letra entrou. Onde ela pode aparecer?',
        hints=['Por qual peça uma letra entra?',
               'Em que parte a letra pode aparecer?'],
        ajuste='A câmera manda imagens. Qual peça manda letras?',
    ),
    (8, 1): dict(
        prompt='Na campainha, qual peça recebe o toque?',
        explanation='O botão recebe o toque e a caixa de som responde. Para ouvir, toque em Tocar sino.',
        hints=['Qual peça recebe o seu dedo?',
               'Qual peça toca o sino?'],
        ajuste='A tela de saída só mostra. Por onde o toque entra?',
        tente='Som é para os ouvidos. Qual saída faz barulho?',
    ),
    (8, 2): dict(
        prompt='Para desenhar, qual peça acompanha a mão na mesa?',
    ),
    (9, 0): dict(
        prompt='Guarde quantas folhas o ramo tem.',
        hints=['Qual registro diz quantas folhas há?',
               'O que você contou no ramo?'],
        ajuste='O desenho mostra a planta, mas diz quantas folhas são?',
        tente='Dias medem tempo. O que você contou?',
        explanation='Três folhas! O número com a etiqueta conta a descoberta.',
    ),
    (9, 1): dict(
        prompt='Guarde o canto do pássaro para ouvir depois.',
        hints=['Uma fotografia mostra as cores.',
               'Quem fez o som que você gravou?'],
    ),
    (10, 1): dict(
        depois='Agora abra o desenho com a sua mudança.',
        hints=['Os dois desenhos aceitam a mudança.',
               'Qual cópia ganhou a estrela?'],
        tente='Essa é a versão antiga. Onde a estrela ficou?',
    ),
    (11, 0): dict(
        prompt='Pesquise o que o coelho come. Escolha as palavras da busca.',
        depois='Qual resultado responde à pergunta?',
        hints=['Sua busca diz de qual bicho você quer saber?',
               'Qual das duas fontes é sobre animais?'],
        ajuste='Só comida pode trazer qualquer comida. Falta dizer de quem.',
        tente='Uma receita de bolo responde o que o coelho come?',
    ),
    (11, 1): dict(
        prompt='O que cobre o corpo do coelho? Abra a parte certa do livro para conferir o palpite.',
        depois='Compare: qual resposta o livro confirma?',
        hints=['Veja o nome do animal no índice.',
               'Leia o que o livro diz sobre o corpo do coelho.'],
        ajuste='Esse capítulo é sobre aves. De qual bicho é a pergunta?',
        tente='O palpite diz uma coisa e o livro diz outra. Em qual você confia?',
    ),
    (12, 0): dict(
        hints=['Quem aparece na foto? Você já sabe se ela quer ir para o mural?',
               'Ela disse não. O que pode ir no lugar da foto?'],
        ajuste='Ainda não sabemos se ela quer aparecer. O que fazer antes?',
        tente='Ela disse que não. A foto pode ir?',
    ),
    (12, 1): dict(
        hints=['Senha é para mostrar ou para guardar?',
               'Quem cuida de você na internet?'],
        ajuste='Senha é segredo. Pare antes de responder.',
        tente='Um colega também pode não saber o que fazer. Quem pode ajudar?',
    ),
}

DA_INTERACAO = ('prompt', 'hints')
DO_CONFIG = ('depois',)

for n in range(1, 13):
    arq = CURSO / 'nativo' / f'aula-{n}.manifesto.json'
    m = json.loads(arq.read_text(encoding='utf-8'))
    momentos = m['blocks'][-1]['content']['activity']['momentos']
    mudou = False
    for j, mo in enumerate(momentos):
        novo = ATIVIDADE.get((n, j))
        if not novo:
            continue
        it = mo['interaction']
        for campo, valor in novo.items():
            alvo = it if campo in DA_INTERACAO else it['config'] if campo in DO_CONFIG else it['solution']
            assert campo in alvo, (n, j, campo)
            if alvo[campo] != valor:
                alvo[campo] = valor
                mudou = True
    if mudou:
        arq.write_text(json.dumps(m, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
        print('gravado', arq.name)
print('pronto')
