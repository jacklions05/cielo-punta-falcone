"""Aggiunge ad astro-dati.js l'angolo di posizione dell'asse maggiore (campo `pa`, gradi da nord verso est).

Serve al disegno dell'inquadratura della pagina Astro, che mostra i campi di TDIG e GSO con il nord in alto:
senza l'angolo l'ellisse dell'oggetto sarebbe disegnata sempre orizzontale.
Fonte: PosAng di OpenNGC (dati/NGC.csv, addendum.csv). Oggetti senza PosAng o tondi: nessun campo.
Si lancia dopo astro_catalogo.py e astro_colori.py (o da solo, sul file già fatto).
Uso: python astro_pa.py  (riscrive ../astro-dati.js)
"""
import csv, json, os, re

QUI = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(QUI, '..', 'astro-dati.js')
NGC, MESS = {}, {}
for f in ('NGC.csv', 'addendum.csv'):
    for r in csv.DictReader(open(os.path.join(QUI, 'dati', f), encoding='utf-8'), delimiter=';'):
        NGC[r['Name']] = r
        if r.get('M'): MESS.setdefault(int(r['M']), r)

def riga(nomi):
    for nome in nomi:
        r = None
        m = re.fullmatch(r'M\s*(\d+)', nome.strip())
        if m: r = MESS.get(int(m.group(1)))
        m = re.fullmatch(r'(NGC|IC)\s*(\d+)\s*([A-Z]?)', nome.strip(), re.I)
        if m: r = NGC.get(f"{m.group(1).upper()}{int(m.group(2)):04d}{m.group(3).upper()}")
        if r and r['Type'] == 'Dup' and r.get('NGC'): r = NGC.get('NGC' + r['NGC'].split(',')[0].zfill(4), r)
        if r: return r
    return None

testo = open(FILE, encoding='utf-8').read()
i0 = testo.index('const AST_CAT=') + len('const AST_CAT=')
cat, fine = json.JSONDecoder().raw_decode(testo, i0)
n = 0
for o in cat:
    o.pop('pa', None)
    if not o.get('A') or (o.get('B') or o['A']) >= o['A'] * .95: continue
    r = riga([o['n']] + re.split(r'\s*[,;/]\s*', o.get('al') or ''))
    try: pa = float(r['PosAng']) if r else None
    except ValueError: pa = None
    if pa is None: continue
    o['pa'] = round(pa % 180); n += 1
open(FILE, 'w', encoding='utf-8').write(testo[:i0] + json.dumps(cat, ensure_ascii=False, separators=(',', ':')) + testo[fine:])
print(f'{n} oggetti con angolo di posizione')
