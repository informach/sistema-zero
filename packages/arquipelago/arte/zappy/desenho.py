"""Lê o SVG achatado do Zappy (`zappy-desenho.svg`) e devolve as formas em pontos (espaço de 500).

O desenho é o Zappy feliz do ediSVG (`art/edisvg/exports/happy.d095c3b2f601.edi-animation.json`,
instante 0), achatado: cada forma vira um caminho com a matriz do grupo e o recorte (clip-path).
Cada elemento sai como `{i, fill, grad, stroke, sw, cap, op, subs: [{pts, closed}], clip}`; o
`i` é a ordem de desenho, que o `zappy.py` usa para achar cada parte (cabeça 18, tórax 17...).

Conferir:  python3 arte/zappy/desenho.py arte/zappy/zappy-desenho.svg   (lista as formas)
"""
import math, re, sys
import xml.etree.ElementTree as ET

NS = '{http://www.w3.org/2000/svg}'

def mat(s):
    if not s: return (1,0,0,1,0,0)
    m = re.match(r'matrix\(([^)]*)\)', s.strip())
    v = [float(x) for x in re.split(r'[\s,]+', m.group(1).strip())]
    return tuple(v)

def mul(A, B):  # A*B
    a,b,c,d,e,f = A; a2,b2,c2,d2,e2,f2 = B
    return (a*a2+c*b2, b*a2+d*b2, a*c2+c*d2, b*c2+d*d2, a*e2+c*f2+e, b*e2+d*f2+f)

def ap(M, p):
    a,b,c,d,e,f = M; x,y = p
    return (a*x+c*y+e, b*x+d*y+f)

TOK = re.compile(r'[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?')

def arc_pts(x1,y1,rx,ry,phi,fa,fs,x2,y2,n=16):
    if rx==0 or ry==0: return [(x2,y2)]
    ph = math.radians(phi); cp, sp = math.cos(ph), math.sin(ph)
    dx, dy = (x1-x2)/2, (y1-y2)/2
    x1p = cp*dx+sp*dy; y1p = -sp*dx+cp*dy
    rx, ry = abs(rx), abs(ry)
    lam = x1p**2/rx**2 + y1p**2/ry**2
    if lam > 1: rx *= math.sqrt(lam); ry *= math.sqrt(lam)
    num = rx*rx*ry*ry - rx*rx*y1p*y1p - ry*ry*x1p*x1p
    den = rx*rx*y1p*y1p + ry*ry*x1p*x1p
    co = math.sqrt(max(0, num/den)) if den else 0
    if fa == fs: co = -co
    cxp = co*rx*y1p/ry; cyp = -co*ry*x1p/rx
    cx = cp*cxp - sp*cyp + (x1+x2)/2; cy = sp*cxp + cp*cyp + (y1+y2)/2
    def ang(ux,uy,vx,vy):
        a = math.atan2(ux*vy-uy*vx, ux*vx+uy*vy); return a
    t1 = ang(1,0,(x1p-cxp)/rx,(y1p-cyp)/ry)
    dt = ang((x1p-cxp)/rx,(y1p-cyp)/ry,(-x1p-cxp)/rx,(-y1p-cyp)/ry)
    if not fs and dt > 0: dt -= 2*math.pi
    if fs and dt < 0: dt += 2*math.pi
    out = []
    for i in range(1, n+1):
        t = t1 + dt*i/n
        out.append((cp*rx*math.cos(t) - sp*ry*math.sin(t) + cx, sp*rx*math.cos(t) + cp*ry*math.sin(t) + cy))
    return out

def path_pts(d, n=10):
    toks = TOK.findall(d); i = 0; cmd = None
    subs = []; cur = None; x = y = 0; sx = sy = 0
    def num():
        nonlocal i; v = float(toks[i]); i += 1; return v
    while i < len(toks):
        if re.match(r'[A-Za-z]', toks[i]): cmd = toks[i]; i += 1
        if cmd in 'Mm':
            nx, ny = num(), num()
            if cmd == 'm': nx += x; ny += y
            x, y = nx, ny; sx, sy = x, y
            cur = {'pts': [(x, y)], 'closed': False}; subs.append(cur)
            cmd = 'L' if cmd == 'M' else 'l'
        elif cmd in 'Ll':
            nx, ny = num(), num()
            if cmd == 'l': nx += x; ny += y
            x, y = nx, ny; cur['pts'].append((x, y))
        elif cmd in 'Cc':
            c = [num() for _ in range(6)]
            if cmd == 'c': c = [c[0]+x,c[1]+y,c[2]+x,c[3]+y,c[4]+x,c[5]+y]
            p0 = (x, y)
            for k in range(1, n+1):
                t = k/n; u = 1-t
                cur['pts'].append((u**3*p0[0]+3*u*u*t*c[0]+3*u*t*t*c[2]+t**3*c[4],
                                   u**3*p0[1]+3*u*u*t*c[1]+3*u*t*t*c[3]+t**3*c[5]))
            x, y = c[4], c[5]
        elif cmd in 'Aa':
            rx, ry, phi, fa, fs, nx, ny = [num() for _ in range(7)]
            if cmd == 'a': nx += x; ny += y
            cur['pts'].extend(arc_pts(x, y, rx, ry, phi, int(fa), int(fs), nx, ny))
            x, y = nx, ny
        elif cmd in 'Zz':
            cur['closed'] = True; x, y = sx, sy; cmd = None
        else:
            raise ValueError(cmd)
    # tira pontos repetidos
    for s in subs:
        out = []
        for p in s['pts']:
            if not out or math.dist(out[-1], p) > 1e-3: out.append(p)
        if s['closed'] and len(out) > 2 and math.dist(out[0], out[-1]) < 1e-3: out.pop()
        s['pts'] = out
    return subs

def ler(src):
    root = ET.parse(src).getroot()
    defs = {}
    grads = {}
    for el in root.iter():
        if el.tag == NS+'clipPath':
            p = el.find(NS+'path')
            defs[el.get('id')] = path_pts(p.get('d'))[0]['pts']
        if el.tag == NS+'radialGradient':
            grads[el.get('id')] = [s.get('stop-color') for s in el.findall(NS+'stop')]
    out = []
    def walk(el, M, clip, op):
        for ch in el:
            if ch.tag == NS+'defs': continue
            CM = mul(M, mat(ch.get('transform')))
            o = op * float(ch.get('opacity', 1)) * float(ch.get('fill-opacity', 1) if ch.tag != NS+'g' else 1)
            if ch.tag == NS+'g':
                c = clip
                cp = ch.get('clip-path')
                if cp:
                    cid = cp[5:-1]
                    c = [ap(CM, p) for p in defs[cid]]
                walk(ch, CM, c, op * float(ch.get('opacity', 1)))
            elif ch.tag == NS+'path':
                fill = ch.get('fill'); g = None
                if fill and fill.startswith('url('):
                    g = grads[fill[5:-1]]; fill = g[-1]
                subs = path_pts(ch.get('d'))
                for s in subs: s['pts'] = [ap(CM, p) for p in s['pts']]
                sc = math.sqrt(abs(CM[0]*CM[3]-CM[1]*CM[2]))
                out.append({'i': len(out), 'fill': None if fill in (None, 'none') else fill,
                            'grad': g, 'stroke': ch.get('stroke'),
                            'sw': float(ch.get('stroke-width', 0)) * sc,
                            'cap': ch.get('stroke-linecap'), 'op': o, 'subs': subs, 'clip': clip})
    walk(root, (1,0,0,1,0,0), None, 1.0)
    return out


if __name__ == '__main__':
    for e in ler(sys.argv[1]):
        xs = [p[0] for s in e['subs'] for p in s['pts']]; ys = [p[1] for s in e['subs'] for p in s['pts']]
        print(e['i'], e['fill'], e['stroke'], round(e['sw'],1), round(e['op'],2), 'clip' if e['clip'] else '',
              len(e['subs']), [s['closed'] for s in e['subs']],
              'x %.0f-%.0f y %.0f-%.0f' % (min(xs), max(xs), min(ys), max(ys)))
