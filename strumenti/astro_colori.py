"""Aggiunge ad astro-dati.js i dati per il calcolo per filtro e per profilo delle galassie.

Si lancia dopo astro_catalogo.py (o da solo, sul file già fatto): rilegge AST_CAT e, per ogni
galassia trovata in OpenNGC (dati/NGC.csv, addendum.csv), aggiunge
  hub  tipo di Hubble di OpenNGC (E, S0, Sa, SBb, ...), serve a scegliere il profilo della galassia
  bv   colore B−V medio per quel tipo (Roberts & Haynes 1994, ARA&A 32, 115, colori totali corretti)
e ricalcola μ (banda V) come SurfBr − B−V del tipo invece di SurfBr − 0,85.
Le magnitudini B e V di OpenNGC non si usano per il colore: vengono da fonti diverse e danno colori
sbagliati (M51 0,25, M82 0,64, M87 0,65 contro i veri ~0,6, ~0,9, ~0,96).
Uso: python astro_colori.py  (riscrive ../astro-dati.js)
"""
import csv, json, os, re

QUI = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(QUI, '..', 'astro-dati.js')
NGC, MESS = {}, {}
for f in ('NGC.csv', 'addendum.csv'):
    for r in csv.DictReader(open(os.path.join(QUI, 'dati', f), encoding='utf-8'), delimiter=';'):
        NGC[r['Name']] = r
        if r.get('M'): MESS.setdefault(int(r['M']), r)

def fnum(x):
    try: return float(x)
    except (TypeError, ValueError): return None

BV_TIPO = [('E', .92), ('S0', .88), ('Sa', .82), ('Sab', .78), ('Sb', .73), ('Sbc', .66), ('Sc', .60), ('Scd', .55), ('Sd', .52), ('Sm', .46), ('I', .42)]
def bv_tipo(h):
    h = re.sub(r'^(SAB|SB|SA)', 'S', h.strip())
    if h.startswith('E'): return .92
    if h.startswith('S0'): return .88
    if h.startswith('I'): return .42
    m = re.match(r'S(a|ab|b|bc|c|cd|d|m)', h)
    return dict(BV_TIPO).get('S' + m.group(1)) if m else .85   # tipo incerto (S?): il vecchio valore tipico

def riga(nome):
    m = re.fullmatch(r'M\s*(\d+)', nome.strip())
    r = None
    if m: r = MESS.get(int(m.group(1)))
    m = re.fullmatch(r'(NGC|IC)\s*(\d+)\s*([A-Z]?)', nome.strip(), re.I)
    if m: r = NGC.get(f"{m.group(1).upper()}{int(m.group(2)):04d}{m.group(3).upper()}")
    if r and r['Type'] == 'Dup' and r.get('NGC'): r = NGC.get('NGC' + r['NGC'].split(',')[0].zfill(4), r)
    return r

testo = open(FILE, encoding='utf-8').read()
i0 = testo.index('const AST_CAT=') + len('const AST_CAT=')
dec = json.JSONDecoder()
cat, fine = dec.raw_decode(testo, i0)
n = nb = 0
for o in cat:
    if o['t'] not in ('G', 'GGrp'): continue
    r = riga(o['n'])
    if not r: continue
    if r.get('Hubble'): o['hub'] = r['Hubble']
    bv, sb = bv_tipo(r.get('Hubble') or ''), fnum(r['SurfBr'])
    if bv is not None and o['t'] == 'G':
        o['bv'] = bv; nb += 1
        if sb:
            o['mu'] = round(sb - o['bv'], 2)
            o['met'] = (f"OpenNGC: luminosità superficiale media entro l'isofota 25 (B) {sb:.2f}, meno il colore B−V medio del tipo "
                        f"{o.get('hub', '')} ({o['bv']:.2f})").replace('.', ',')
    n += 1
nuovo = testo[:i0] + json.dumps(cat, ensure_ascii=False, separators=(',', ':')) + testo[fine:]
open(FILE, 'w', encoding='utf-8').write(nuovo)
print(f'{n} galassie trovate in OpenNGC, {nb} con colore B−V')
