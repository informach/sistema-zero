"""Gera os roteiros com a demonstração do computador do Realizador."""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "aulas-interativas-tecnico/computador"))
from roteiro_integrado import compor

# O fecho deve retomar o problema, mesmo se a prática ficar para outro dia.
OFICINA = (
    "Na recepção da oficina, o aviso precisa abrir mesmo quando o sinal falha.",
    "Na oficina, a regra de reserva precisa dar uma resposta a cada pedido.",
    "Para aplicar a regra aos dois turnos, pense no que muda de um turno para o outro.",
    "Quando for contar as reservas, lembre que uma mesma inscrição pode aparecer mais de uma vez.",
    "A rotina que economiza tempo em uma inscrição pode dar trabalho quando chegam centenas.",
    "Na oficina, acompanhe a consulta desde o pedido até a resposta.",
    "Na ficha da oficina, cada campo precisa ter uma razão para existir.",
    "Para dimensionar a sala, preste atenção ao momento de maior movimento.",
    "Antes de divulgar uma promessa, a oficina precisa saber de onde veio a informação.",
    "Ao gerar as senhas da oficina, confira a primeira e a última da lista.",
    "No trajeto até a bancada, um teste pode revelar um obstáculo antes de o carrinho sair.",
    "Na oficina, há dez pedidos para registrar. Que rotina cabe no tempo disponível?",
    "Na reunião da oficina, pense em como intervir sem expor quem precisa de apoio.",
    "Para o aviso da oficina, a origem da imagem importa tanto quanto a mensagem.",
    "Na agenda da oficina, o desafio é distribuir as vagas mesmo quando a procura muda.",
)


def contextualizar(curso, parte):
    voz = parte["voz"]
    cena = parte["cena"]
    if curso == "computacao":
        # Premissas e limites do exemplo, também nas marcações que dependem da fala.
        ajustes = {
            3: [("a planilha nunca recusou ninguém.", "a planilha aceitou todos os pedidos daquele grupo.")],
            5: [("comparar cada nome com todos os outros.", "comparar cada nome com a lista inteira. Até a própria posição é visitada, mas ela não conta como repetição."),
                ("vinte nomes, vinte olhadas.", "são vinte nomes lidos e dezenove pares de vizinhos.")],
            8: [("Ao meio-dia, entram 18 e saem 6.", "Ao meio-dia, a sala está vazia. Entram 18 pessoas e saem 6."),
                ("20 em cada meia hora, ninguém espera.", "20 em cada meia hora, a fila zera ao fim de cada intervalo.")],
            10: [("Quem toca, depois, é o relógio do celular,", "Neste exemplo, cada alarme vira um comando com dia e hora. Quem toca, depois, é o relógio do celular,"),
                 ("os sistemas usam um limite de tempo:", "alguns sistemas usam um limite de tempo:")],
            14: [("Toda obra tem autor, e quem decide como ela pode ser usada é o autor, pela licença. Algumas licenças, como as Creative Commons, já dão permissão de uso, desde que você cite a obra, o autor e a licença. Outras não dão permissão nenhuma. E uma foto feita por alguém do bazar é de quem fez.", "Confira a licença e as condições para esse uso. Por exemplo, uma licença Creative Commons de atribuição permite usar a foto com o devido crédito. Guarde o nome de quem fez a foto, a fonte e o link da licença. Se alterar a foto, indique a mudança.")],
        }
        for antes, depois in ajustes.get(cena["aula"], []):
            if antes not in voz:
                continue
            voz = voz.replace(antes, depois)
            for evento in cena["planos"] + cena["eventos"]:
                evento["ancora"] = evento["ancora"].replace(antes, depois)
                if cena["aula"] == 14:
                    evento["ancora"] = evento["ancora"].replace("Toda obra tem autor,", "Confira a licença").replace("desde que você cite a obra, o autor e a licença.", "Guarde o nome de quem fez a foto,")
    if curso == "computacao" and cena["clipe"].endswith("-p01"):
        fecho = OFICINA[cena["aula"] - 1]
        voz = re.sub(r"Guarde essa ideia, porque daqui a pouco [^.]+\.$", fecho, voz)
        for e in cena["planos"] + cena["eventos"]:
            if e["ancora"] == "Guarde essa ideia,":
                e["ancora"] = fecho
    if curso == "educacao-financeira":
        if cena["aula"] == 10:
            voz = voz.replace("no mesmo dia do mês em que o dinheiro foi depositado.", "em geral no dia correspondente ao depósito. Nos depósitos dos dias vinte e nove, trinta e trinta e um, o prazo começa no primeiro dia do mês seguinte.").replace("é setenta por cento da Selic. Num exemplo com TR zero e meio por cento ao mês,", "corresponde a setenta por cento da meta anual da Selic, convertidos para o período mensal. Neste exemplo, a TR vale zero. A parcela de rendimento é de meio por cento ao mês. Assim,")
            voz = voz.replace("com TR zero e meio por cento ao mês, sem retiradas.", "sem retiradas. Considere a TR igual a zero e uma parcela de rendimento de meio por cento ao mês.")
        # Preserve a pergunta e sua âncora. A preparação da estimativa varia com o caso.
        convites = (
            ("Sem usar a reserva, pense nas alternativas", "Olhe primeiro para o dinheiro que já entrou"),
            ("Pense no número de viagens", "Acompanhe o caixa dia a dia"),
            ("Compare o custo da quantidade necessária", "Considere o que falta e o tempo disponível"),
            ("Tome o total arrecadado como referência", "Faça uma estimativa antes de recalcular"),
            ("Confira a unidade de tempo da taxa", "Acompanhe os dois saldos mês a mês"),
            ("Use o preço à vista como referência", "Considere o peso de cada despesa"),
            ("Compare a variação com o valor inicial", "Pense no que mudou além dos preços"),
            ("Considere também o que sai do rendimento", "Observe quando o dinheiro fica disponível"),
            ("Comece pelo cenário apresentado", "Compare o que sobra depois dos custos"),
            ("Confira a data de cada depósito", "Acompanhe os pagamentos até o fim"),
            ("Separe o emissor de quem vendeu o produto", "Confira quais valores entram no mesmo grupo"),
            ("Pense no conjunto das entradas e saídas", "Observe a participação de cada ativo"),
            ("Considere os custos e a mudança nos preços", "Coloque os pagamentos na mesma data"),
            ("Separe as ofertas confirmadas das hipóteses", "Faça uma estimativa antes de testar"),
        )
        indice = 0 if cena["clipe"].endswith("-p01") else 1
        convite = convites[cena["aula"] - 1][indice]
        if cena["aula"] == 11 and indice == 1:
            # Evite que “cento e sessenta e um RDB” soe como 161.
            voz = voz.replace(
                "em milhares de reais: no grupo A, um CDB de cento e sessenta e um RDB de cento e trinta; no grupo B, um CDB de cento e oitenta. Todos são elegíveis, o limite é de duzentos e cinquenta por grupo, e o teto total está livre.",
                "na tabela. Cada unidade representa mil reais. No grupo A, o CDB vale cento e sessenta mil reais. O RDB vale cento e trinta mil. No grupo B, o CDB vale cento e oitenta mil. Neste exercício, todos são elegíveis, o limite é de duzentos e cinquenta mil por grupo e o teto total está livre.",
            )
        voz = re.sub(r"Antes de [^.!?]+, um palpite:", convite + ":", voz)
    cena["duracaoEstimadaS"] += round((len(voz.split()) - len(parte["voz"].split())) / 2.4)
    parte["voz"] = voz


if __name__ == "__main__":
    compor(__file__, "Realizador", 68, contextualizar)
