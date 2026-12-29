"""Ilustrações vetoriais originais e retratos do acervo EdiSVG, sem dependências de rede."""
import json
from base64 import b64encode
from html import escape
from pathlib import Path

ELENCO=Path(__file__).resolve().parents[4]/'art/aulas/flat-2d/edisvg'
INK='#142d53'
D={
'gato': '''<path fill="#b1a6f9" d="M10 51l10-27h68l10 27z"/><path fill="#ffae59" d="M18 42l3-27 13 9q13-5 24 0l14-9 3 27q0 20-28 20T18 42"/><path d="M28 38q5 6 10 0m16 0q5 6 10 0M44 45h4l-2 2ZM40 24v6m9-6v6"/><path fill="#d98544" d="M12 50h84l-4 27H16z"/><path fill="#ffdd8a" d="M12 50h84l7 11H5z"/><ellipse fill="white" cx="33" cy="52" rx="8" ry="5"/><ellipse fill="white" cx="60" cy="52" rx="8" ry="5"/>''',
'jogar': '''<path fill="#4677ee" d="M23 25Q31 16 43 22h22q17-6 23 6l11 32q2 14-13 11L68 56H40L23 71Q7 72 10 58Z"/><path d="M26 39h16m-8-8v16" stroke="white" stroke-width="6"/><circle cx="70" cy="43" r="5" fill="#ffdb60"/><circle cx="82" cy="34" r="5" fill="#ff6a66"/><path d="M50 15L45 7m15 8 7-8" stroke="#ed7a14"/>''',
'filme': '''<rect x="8" y="14" width="92" height="61" rx="11" fill="#315abe"/><rect x="15" y="21" width="78" height="47" rx="6" fill="#cdf1ff"/><path fill="#ff9f67" d="M44 29v30l24-15z"/><path d="M23 62h59" stroke="#3372c6"/><circle cx="37" cy="62" r="4" fill="#ffca50"/>''',
'cavalo': '''<path d="M26 72Q19 54 36 41L26 18l19 5Q58 13 68 22L82 11l-4 22 18 20Q88 74 63 57l-2 15" fill="#d98841"/><path d="M33 47Q10 44 15 56L5 64 26 67M36 37L21 26 17 38l8 7" fill="#743e39"/><path d="M73 47Q95 38 97 56T68 58Z" fill="#ffe4b3"/><circle cx="63" cy="35" r="3" fill="#192844"/><circle cx="88" cy="53" r="1.5" fill="#432838"/><path d="M57 59l-7 12M35 51l19 10" stroke="#624437"/>''',
'chave': '''<g transform="rotate(-26 54 45)"><path fill="#ffca48" fill-rule="evenodd" d="M52 35h47v13H86v11H75V48h-9v9H55v-9h-3a23 23 0 1 1 0-13Zm-14 6a8 8 0 1 0-16 0 8 8 0 0 0 16 0Z"/></g><path d="M56 10v12m-6-6h12m17 44v14m-7-7h14" stroke="#ed832d"/>''',
'volta': '''<path d="M6 65h21c30 0 8-42 41-42h34" stroke="#314873" stroke-width="31"/><path d="M6 65h21c30 0 8-42 41-42h34" stroke="#fff" stroke-width="2" stroke-dasharray="5 8"/><g transform="translate(50 44) rotate(-65)"><rect x="-11" y="-14" width="22" height="28" rx="3" fill="#23354a"/><rect x="-20" y="-10" width="40" height="20" rx="8" fill="#ffd454"/><path fill="#d7f2ff" d="M6-7Q12 0 6 7H-3V-7Z"/></g>''',
'fala': '''<path fill="#4279f5" d="M8 26Q8 12 23 12h34q13 0 13 13v13q0 14-13 14H33L18 64V52Q8 52 8 41Z"/><path stroke="white" d="M22 27h32M22 36h15"/><path fill="#ffd15d" d="M45 46q0-10 10-10h34q11 0 11 11v12q0 9-10 9v11L74 68H56q-11 0-11-11z"/><path d="M59 52h2m10 0h2m10 0h2" stroke-width="5"/>''',
'mapa': '''<path fill="#fff4cb" d="M8 23l30-10 30 10 31-10v53L68 76 38 66 8 76z"/><path d="M38 14v52m30-42v52" stroke="#c5a372"/><path d="M16 60Q33 31 55 48L81 31" stroke="#2564b7" stroke-width="5" stroke-dasharray="5 6"/><path d="M82 29l-13 1 13 15z" fill="#265fd0" stroke="#265fd0"/><circle cx="20" cy="55" r="6" fill="#ef654e"/>''',
'porta': '''<path fill="#ffe1ab" d="M12 72V15h84v57z"/><path d="M22 72V38h23v34m18 0V38h23v34" fill="#6587d6"/><path d="M63 72V38h23v34" fill="#6fd2ac"/><path d="M6 73h96"/><path d="M48 26h31m-9-8 9 8-9 7" stroke="#1757ae" stroke-width="5"/><circle cx="39" cy="56" r="1"/><circle cx="80" cy="56" r="1"/>''',
'robo': '''<path d="M54 14v13M14 39v15m80-15v15" stroke-width="6"/><circle cx="54" cy="12" r="6" fill="#ff7767"/><rect x="20" y="22" width="68" height="47" rx="14" fill="#154164"/><circle cx="40" cy="43" r="7" stroke="none" fill="#fff"/><circle cx="68" cy="43" r="7" stroke="none" fill="#fff"/><path d="M47 57h14" stroke="#ffc847" stroke-width="5"/>''',
'caixa': '''<rect x="22" y="13" width="64" height="62" rx="6" fill="#c86637"/><path d="M29 21l50 46m0-46L29 67" stroke="#ffd292" stroke-width="7"/>''',
'copo': '''<path fill="white" d="M27 12h54l-9 64H36z"/><path stroke="none" fill="#45b8ef" d="M34 35q8-5 19 0t21 0l-5 37H39z"/><path d="M43 27l3 24" stroke="white"/>''',
'loja': '''<rect x="16" y="30" width="76" height="45" rx="6" fill="#f7c174"/><path d="M10 32l10-19h68l10 19q-7 17-22 4-10 12-22 0-10 12-22 0-13 12-22-4z" fill="#ff786a"/><path d="M40 14l-6 16 10 7 9-6V14m15 0 6 16 10 7 8-6-8-16" fill="#fff8e9" stroke="none"/><rect x="26" y="48" width="28" height="18" rx="4" fill="#9fe4fe"/><path d="M64 75V48h17v27" fill="#496694"/>''',
'moedas': '''<g fill="#ffbc34"><rect x="13" y="49" width="42" height="18" rx="8"/><rect x="13" y="38" width="42" height="18" rx="8"/><rect x="13" y="27" width="42" height="18" rx="8"/><ellipse cx="34" cy="27" rx="21" ry="9" fill="#ffe67d"/><circle cx="69" cy="50" r="23"/></g><path fill="#fff4aa" d="M69 33l5 11 11 1-8 8 2 10-10-5-10 5 2-10-8-8 11-1z" stroke="#b7671d"/>''',
'barco': '''<path d="M11 51h86L78 72H30z" fill="#ff9252"/><path d="M46 9v42h38z" fill="#ffd467"/><path d="M46 20L19 51h27z" fill="#fff"/><path d="M8 75q11-7 22 0t22 0t22 0t24 0" stroke="#2f82c8" stroke-width="4"/>''',
'vento': '''<path d="M6 42h77q17 0 15-16T74 25M16 29h28q10 0 10-11T36 15M24 55h42q13 0 11 13T54 67" stroke="#2361ab" stroke-width="7"/>''',
'mar': '''<path d="M8 43q12-15 23 0t23 0t23 0t22 0M8 59q12-15 23 0t23 0t23 0t22 0" stroke="#438dca" stroke-width="5"/>''',
'farol': '''<path fill="#ffd550" stroke="none" d="M66 22L0 6v40z"/><path fill="#fff8ee" d="M52 72l9-40h19l10 40z"/><path d="M58 43h25l4 15H55z" stroke="none" fill="#fc5c54"/><path d="M52 33h37m-29-1V17h21v15z" fill="#ffd54d"/><path d="M54 17L70 5l17 12Z" fill="#ea524b"/><path d="M40 74h59" stroke-width="6"/>''',
'meias': '''<path fill="#5593eb" d="M49 11H25v27L11 49q-9 16 9 21 8 3 29-16z"/><path fill="#ffad66" d="M89 19H65v27L51 57q-9 16 9 21 8 3 29-16z"/><path d="M27 22h20m20 8h20M17 46l14 15m26-8 13 17" stroke="#fff7d1" stroke-width="6"/>''',
'chuva': '''<path fill="#b3ceff" d="M20 46q-20-17 3-27Q40-9 65 16q24-6 26 10 17 19-6 20z"/><path d="M30 57l-7 13m29-13-7 18m30-18-6 13" stroke="#3573c5" stroke-width="6"/>''',
'blocos': '''<path d="M19 71V45h68v26Z" fill="#fdbe52"/><rect x="57" y="15" width="30" height="30" fill="#44b9b1"/><path d="M17 45l17-28 16 28" fill="#ff7585"/><path d="M65 23h12m-12 7h6" stroke="white"/>''',
'livro': '''<path fill="#f9fbff" d="M8 14q22-6 46 6 22-12 46-6v55q-24-6-46 6-24-12-46-6z"/><path d="M54 21v53M20 31l21 3m-21 9 21 3m24-13 23-3m-23 15 18-3" stroke="#3661a6" stroke-width="4"/><path fill="#f86674" d="M70 16v20l6-5 7 5V13Z"/>''',
'relogio': '''<circle cx="54" cy="44" r="35" fill="#ffb559"/><circle cx="54" cy="44" r="27" fill="#fff9ee"/><path d="M54 25v19l14 9" stroke-width="6"/><path d="M54 44l-11 12" stroke="#ff7266" stroke-width="4"/>''',
'coracao': '''<path d="M54 75C36 62 4 45 15 23Q30 1 54 24 77 1 94 23 109 45 54 75Z" fill="#ff7a85"/><path d="M26 33q0-8 9-8" stroke="#fff" stroke-width="5"/>''',
'desenho': '''<rect x="19" y="9" width="57" height="70" rx="6" fill="#fff7d7"/><path d="M31 24h32M31 35h20M31 47h14"/><path fill="#ffc23f" d="M86 15l11 9-35 44-15 5 3-15Z"/><path d="M77 27l10 8M50 58l12 10"/>''',
'busca': '''<circle cx="42" cy="36" r="26" fill="#96e7f5"/><path d="M62 56l23 18" stroke-width="13"/><path d="M29 32q6-12 16-10" stroke="white" stroke-width="6"/>''',
'casa': '''<g transform="rotate(180 54 43)"><rect x="23" y="32" width="62" height="44" rx="4" fill="#ffd469"/><path fill="#ff685f" d="M11 39L54 9l43 30z"/><path fill="#5899de" d="M44 76V49h20v27"/></g>''',
'convite': '''<rect x="9" y="19" width="90" height="55" rx="10" fill="#8fc5ff"/><path fill="#c2dfff" d="M11 25l43 31 43-31M11 69l27-23m59 23L70 46"/><path fill="#ff7e82" d="M54 46Q23 25 39 18q7-3 15 6 10-10 17-5 10 9-17 27z"/>''',
}
def aviao(motores):
    return ('<path fill="#6aa5f5" d="M47 38L4 56V44L47 25L47 9Q54 -3 61 9V25L104 44V56L61 38V66L72 74V80L54 77L36 80V74L47 66Z"/>'
      +'<path d="M49 17Q54 13 59 17M52 58H56"/>'
      +''.join(f'<ellipse cx="{x}" cy="{round(44-abs(54-x)*-.25)}" rx="6" ry="8" fill="#ffce48"/>' for x in ([31,77] if motores==2 else [14,31,77,94])))
D.update({
'aviao':aviao(4),'aviao2':aviao(2),
'mochila':'<path d="M43 18Q42 2 55 3Q67 2 67 20"/><rect fill="#ffbd51" x="16" y="31" width="76" height="48" rx="9"/><rect fill="#5aa1fa" x="25" y="13" width="58" height="69" rx="15"/><rect fill="#d0efff" x="32" y="47" width="44" height="28" rx="8"/><path d="M33 57H75M64 57V63M41 29H67"/><path fill="#ec7058" d="M48 23H60V34H48Z"/>',
'fone':'<path d="M17 53V39A37 31 0 0 1 91 39V53" stroke-width="8"/><rect x="12" y="41" width="25" height="37" rx="9" fill="#ffb649"/><rect x="71" y="41" width="25" height="37" rx="9" fill="#ffb649"/><path d="M27 52V66M81 52V66"/>',
'dino':'<path fill="#fac053" d="M6 53Q7 14 38 24L35 69ZM43 42Q68 16 79 43L56 65Z"/><path fill="#5fc6a1" d="M18 51Q36 65 47 29Q53 7 72 8Q88 7 89 23Q104 24 100 36Q98 43 74 42L69 67V80H58V69L40 70V80H29L28 68Q16 64 9 43Z"/><circle fill="#193357" cx="76" cy="21" r="2"/><path d="M78 33H99M25 54L39 43L43 56Z" fill="#ffd052"/>',
'agua':'<path fill="#4ebdd5" d="M6 65Q18 58 30 65T54 65T78 65T102 65V78H6Z"/><path fill="#d6814d" d="M47 56H59V69H47Z"/><path fill="#7cd2a7" d="M27 56Q15 34 36 28Q38 -7 62 11Q75 16 73 29Q96 40 80 56Z"/>',
'escudo':'<path fill="#87dec4" d="M54 4Q71 18 91 18Q91 69 54 82Q17 69 17 18Q37 18 54 4Z"/><path d="M37 41L48 54L71 29" stroke-width="7"/>',
'modelo':'<path fill="#ffce5d" d="M54 6L92 25V63L54 82L16 63V25Z"/><path fill="#6cacf5" d="M54 44L92 25V63L54 82Z"/><path fill="#76dcc2" d="M16 25L54 44L92 25L54 6Z"/>',
'folha':'<path fill="#fff" d="M22 6H69L86 24V81H22Z"/><path d="M69 6V24H86M33 38H72M33 49H72M33 61H62"/>',
})
from abertura import ICONES
D.update(ICONES)

def icone(nome):
    return f'<svg aria-hidden="true" viewBox="0 0 108 88" class="vinheta"><g stroke="{INK}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round">{D[nome]}</g></svg>'

def retratos():
    nomes={'pai':'julio','irma':'debinha-crianca','filho':'dede-inventor','mae':'helena'}
    return {k:'data:image/svg+xml;base64,'+b64encode((ELENCO/(v+'-preview.svg')).read_bytes()).decode() for k,v in nomes.items()}

def tira(esq,meio,dir,descricao):
    return f'<div class="tira" role="img" aria-label="{escape(descricao)}">'+('<i>'+icone(esq)+'</i><span>→</span><i>'+icone(meio)+'</i><span>→</span><i>'+icone(dir)+'</i></div>')

TRILHAS=[
 ('panela','chama','coracao','O jantar, o fogo e o interesse da criança.'),
 ('mochila','meias','chuva','O que lembrar e quando mudar de plano.'),
 ('filme','jogar','desenho','Assistir, jogar e criar.'),
 ('aviao2','aviao','fala','Compare os motores e conte o que viu.'),
 ('escudo','jogar','coracao','Segurança e companhia na partida.'),
 ('desenho','modelo','gato','Desenhar, montar ou gravar.'),
 ('dino','agua','busca','As pistas e o esconderijo.'),
 ('relogio','convite','fala','Limite, convite e revisão.')]
def trilhas():
    return [tira(*v) for v in TRILHAS]

CSS="""
.tira{width:100%;box-sizing:border-box;display:flex;align-items:center;justify-content:space-evenly;background:linear-gradient(115deg,#e1efff,#ece9fe 52%,#fff2d3);border-radius:16px;padding:10px 0;margin:0 auto 14px;overflow:hidden}
.tira i{background:white;border-radius:22%;width:23%;max-width:112px;text-align:center;padding:1%;display:grid;place-items:center;box-shadow:0 3px 0 #16306016}
.tira i svg,.vinheta{width:100%;display:block;height:auto}
.tira span{font:800 clamp(17px,4vw,28px) Nunito,sans-serif;color:#265093}
"""
if __name__=='__main__':
    print(json.dumps({'icones':{k:icone(k) for k in D},'retratos':retratos(),'tiras':trilhas(),'estilo':CSS},ensure_ascii=True))
