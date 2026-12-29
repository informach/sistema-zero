"""Registro da revisão de 22/12/2026: o "Outro cenário" do avançado de finanças do Visionário (quizVA).

As questões com conta repetiam os números dos laboratórios do Arquiteto (R$ 1.020 e R$ 510, R$ 133,10...).
Os laboratórios do Visionário passaram a ter o dinheiro na escala dele (visionario-laboratorios.ts) e este
"Outro cenário" ganhou números próprios, que também não repetem os do laboratório do próprio Visionário.
Mesma pergunta, mesma alternativa certa na mesma posição e a mesma lâmpada; as contas foram refeitas (o
comentário de cada uma traz a conta). As questões só de conceito (sem número) e as do FGC, dos percentuais
e das coleções ficam. As fontes (fontesVA) não têm número e ficam.
Grava packages/member-shell/.../construtor-financeira/visionario-avancado-pratica.json (só o Visionário lê).
Idempotente. Uso, na raiz:
    python docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/jogos_pratica_va_20261222.py [--check]
"""
import json
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[5]
ARQ = RAIZ / 'packages/member-shell/src/components/activity-library/games/construtor-financeira/visionario-avancado-pratica.json'

# jogo: (primeira frase de antes, questão nova)
NOVAS = {
    # 1.800 − 950 = 850; 870 − 850 = 20.
    4: ('A personagem tem R$ 1.020 e já comprometeu R$ 510.',
        ['Você tem R$ 1.800 e já comprometeu R$ 950 com o aluguel da república. Uma nova compra custa R$ 870. Sem nova entrada, qual conclusão vale?',
         'Faltam R$ 20 para essa nova compra.', 'O dinheiro comprometido pode ser usado de novo.',
         'A compra cabe porque o valor inicial era maior.',
         'Depois do compromisso restam R$ 850; a nova compra supera esse valor em R$ 20.']),
    5: ('O pacote de 2 itens custa 69 reais',
        ['O pacote com 2 camisetas custa R$ 119; uma unidade custa R$ 65. Você precisa de uma só e não dará uso à outra. Qual justificativa considera o objetivo?',
         'Comprar uma unidade gasta R$ 65; o menor preço por item do pacote não reduz esse desembolso.',
         'O pacote é obrigatório porque tem menor preço por unidade.', 'O item extra não consome dinheiro do orçamento.',
         'O pacote custa R$ 119, que é maior que R$ 65. A necessidade é de apenas uma unidade.']),
    6: ('O plano atingia uma meta de 100',
        ['O plano atingia uma meta de R$ 900 com R$ 300 iniciais e depósitos de R$ 150. O preço subiu R$ 150, e os depósitos ficaram iguais. O que o plano exige?',
         'Recalcular o prazo ou alterar os aportes; o plano anterior pode não bastar.',
         'Manter a conclusão anterior porque a vontade não mudou.', 'Tratar o aumento de preço como juro recebido.',
         'A meta mudou; a soma dos recursos precisa ser comparada ao novo valor.']),
    # 500 × 1,20 = 600; 600 × 0,80 = 480.
    8: ('Um item de R$ 100,00 aumenta 20%',
        ['Um fone de R$ 500,00 aumenta 20% e depois recebe 20% de desconto sobre o novo preço. Quanto custa ao final?',
         480, None, None, 'Multiplique por 1,20 e depois por 0,80. O desconto é de R$ 120 sobre R$ 600.']),
    # 1.200 × 1,30 = 1.560.
    9: ('Um capital chegou a R$ 130,00',
        ['Um capital chegou a R$ 1.560,00 após 3 períodos de 10%, em regime simples. Sem outros movimentos, qual era o capital inicial?',
         1200, None, None, 'Faça o caminho inverso: divida o montante pelo fator total correspondente ao regime e ao prazo.']),
    # 500 × 1,331 = 665,50.
    10: ('Um capital chegou a R$ 133,10',
         ['Um capital chegou a R$ 665,50 após 3 períodos de 10%, em regime composto. Sem outros movimentos, qual era o capital inicial?',
          500, None, None, 'Faça o caminho inverso: divida o montante pelo fator total correspondente ao regime e ao prazo.']),
    23: ('Uma participação pagou 6 de distribuição.',
         ['Uma participação pagou R$ 30 de distribuição. O preço de venda e o valor pago não foram informados. O que podemos concluir?',
          'A distribuição sozinha não demonstra o retorno total.', 'A distribuição prova lucro total de R$ 30.',
          'A distribuição impede perda na venda.',
          'O retorno total depende também da variação de preço e dos custos aplicáveis.']),
    # 2.240 − 80 = 2.160; 2.160 ÷ 2.120 ≈ 1,0189.
    25: ('Você aplicou R$ 100 e o saldo bruto chegou a R$ 112.',
         ['Você aplicou R$ 2.000 e o saldo bruto chegou a R$ 2.240. Há uma tarifa de R$ 80. No mesmo período, a cesta de R$ 2.000 passou a custar R$ 2.120. Qual foi o ganho real líquido, em porcentagem, com duas casas decimais?',
          1.89, None, None, 'O saldo líquido de R$ 2.160 compra 2.160 ÷ 2.120 cestas. O ganho real é de cerca de 1,89%.']),
    # 3.000 − 500 = 2.500; 2.500 ÷ 12 ≈ 208,33 → R$ 209.
    43: ('Uma meta de R$ 1.800 tem R$ 200 guardados.',
         ['Uma meta de R$ 3.000 tem R$ 500 guardados. Se o prazo for de 12 meses, qual é o menor aporte mensal em reais inteiros, sem juros?',
          'R$ 209', 'R$ 208', 'R$ 250', 'Faltam R$ 2.500. Doze vezes R$ 208 dão R$ 2.496. Arredonde o aporte para cima.']),
    # 5.000 × 1,01⁶ ≈ 5.307,60; simples 5.300.
    44: ('R$ 1.000 rendem 1% ao mês durante seis meses',
         ['R$ 5.000 rendem 1% ao mês durante seis meses, sem aportes. Quanto os juros compostos superam os simples?',
          'R$ 7,60', 'R$ 307,60', 'R$ 300', 'O montante composto é R$ 5.307,60 e o simples é R$ 5.300. Compare a diferença.']),
    46: ('O projeto precisa de R$ 950 no mês 4.',
         ['A matrícula precisa de R$ 1.900 no mês 4. O resgate de R$ 2.100 só é permitido no mês 6. O que falta?',
          'Acesso ao valor no prazo.', 'Apenas R$ 200.', 'Nada. O valor supera a meta.',
          'O valor seria suficiente, mas o recurso chega dois meses tarde.']),
    # A: 3 × 36 + 12 = 120; B: 2 × 45 + 24 = 114.
    47: ('Para obter 1.600 g úteis, A entrega 675 g por R$ 12',
         ['Para obter 1.600 g úteis, A entrega 675 g por R$ 36 e B entrega 800 g por R$ 45. O frete por pedido é R$ 12 em A e R$ 24 em B. Qual custa menos?',
          'B, por R$ 6.', 'A, por R$ 9.', 'Mesmo custo.', 'A exige três pacotes e custa R$ 120. B exige dois e custa R$ 114.']),
    # 4.000 × 1,10 = 4.400; 4.400 × 0,95 = 4.180.
    48: ('Uma participação de R$ 1.000 sobe 10%',
         ['Uma participação de R$ 4.000 sobe 10% e depois cai 5%. Qual é o retorno total, sem outros movimentos?',
          '4,5%', '5%', '15%', 'A queda retira R$ 220 dos R$ 4.400. Sobram R$ 4.180. O ganho é de R$ 180 sobre R$ 4.000.']),
}

atual = json.loads(ARQ.read_text(encoding='utf-8'))
assert len(atual['quizVA']) == 48
novo = json.loads(json.dumps(atual))
for jogo, (antes, questao) in NOVAS.items():
    agora = atual['quizVA'][jogo - 1]
    if agora != questao and not str(agora[0]).startswith(antes):
        raise SystemExit(f'quizVA {jogo}: esperava "{antes}…", achei "{agora[0]}"')
    novo['quizVA'][jogo - 1] = questao
if '--check' in sys.argv:
    if novo != atual:
        print('visionario-avancado-pratica.json fora do registro.')
        raise SystemExit(1)
    print('Outro cenário do avançado do Visionário em dia.')
    raise SystemExit(0)
if novo != atual:
    ARQ.write_text(json.dumps(novo, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    biome = RAIZ / 'node_modules/.bin' / ('biome.exe' if sys.platform == 'win32' else 'biome')
    if not biome.exists():
        biome = RAIZ / 'node_modules/.bin/biome'
    if biome.exists():
        subprocess.run([str(biome), 'format', '--write', ARQ.relative_to(RAIZ).as_posix()], cwd=RAIZ, check=True,
                       capture_output=True, shell=sys.platform == 'win32')
    print(f'{len(NOVAS)} questões gravadas.')
else:
    print('Já aplicado.')
