"""Bloco opcional. O mesmo motor atende à sala e à versão local sem rede."""
from pathlib import Path
import json

RAIZ = Path(__file__).resolve().parent
CONVITES = [
    'Guarde o mapa com um símbolo e a faixa de idade do seu filho. Na aula 10, suas respostas vão orientar o plano da família.',
    'Pense no mesmo filho do mapa. Registre uma ou duas situações em que ele precisa de ajuda.',
    'Pense em como você pode participar hoje. Em outro momento, sua ajuda pode mudar.',
    'Qual tipo de vídeo prende a atenção do seu filho?',
    'Que jogo ele costuma escolher? Você também pode marcar que ele não joga.',
    'Lembre de uma conversa que aconteceu pela tela.',
    'Quando surge uma pergunta, por onde ele começa?',
    'Que tipo de criação combina com ele?',
    'Inventar um jogo faz sentido na sua casa? É só uma opção.',
    'Confira suas respostas, escolha um momento e experimente uma das ideias. Volte depois pra contar como foi.',
]


def montar(fonte, temas, artes, icone):
    def ler(arquivo):
        return (RAIZ / arquivo).read_text(encoding='utf8')

    def js(valor):
        return json.dumps(valor, ensure_ascii=False, separators=(',', ':')).replace('</script', '<\\/script')

    simbolos = 'estrela aviao bola barco farol robo arvore cavalo filme jogar desenho fala busca coracao fone musica livro mapa mochila vento volta blocos chave relogio gato tenis chamada folha quadrinhos casa tablet panela'
    banco = {**{k:icone(k) for k in simbolos.split()}, **artes}
    codigo = '\n'.join(ler(f'plano{s}.js') for s in ('-dados', '-motor', ''))
    html = (f'<style id="estiloPlano">{fonte}{ler("plano.css")}</style>'
            '<main data-plano-telas="1" data-etapa="10"></main><div id="papel"></div>'
            f'<script>(()=>{{"use strict";const temas={js(temas)},artes={js(banco)};\n{codigo}\n}})()</script>')
    assert len(html) < 500000 and '__PLANO__' not in html
    return html
