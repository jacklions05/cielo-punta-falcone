"""Rigenera serate-dati.js, i dati della pagina serate.html (serate visuali), leggendoli dalla mappa.

La lista degli oggetti consigliati sta in serate.html (costante SERATE, campo o:'ID'). Questo script prende da index.html
stelle fino a mag 5, figure e nomi delle costellazioni, e per ogni oggetto della lista nome, coordinate, articoli e
miniatura; se l'oggetto non è tra quelli della mappa, le coordinate vengono dal catalogo della pagina Astro (AST_CAT).
Dopo aver aggiunto foto alla mappa si rilancia questo script, così la pagina mostra anche le nuove.

Uso: python strumenti/serate_dati.py   (serve playwright con Chromium; avvia da solo un server locale)
"""
import functools, http.server, json, os, re, socketserver, threading, datetime
from playwright.sync_api import sync_playwright

RADICE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

LEGGI = r"""(ids) => {
  const r5 = x => Math.round(x * 100) / 100;
  const stelle = SKY.stars.filter(s => s[2] <= 5.0).map(s => [r5(s[0]), r5(s[1]), Math.round(s[2] * 10) / 10, Math.round(s[3] * 100) / 100]);
  const ogg = {};
  for (const id of ids) {
    const o = OGGETTI.find(x => x.id === id && !x.dafare); if (!o) continue;
    const F = [...o.foto].sort((a, b) => b.data.localeCompare(a.data));
    const rap = o.foto.length ? glrRappr(o) : null;
    ogg[id] = {n: o.nome, al: o.alias || '', ra: o.ra, de: o.dec, nf: F.length,
      art: F.slice(0, 4).map(f => [f.data, f.titolo, f.url, f.fonte || 'nuovo']),
      img: rap && rap.img && rap.img.startsWith('data:') ? rap.img : ''};
  }
  return {stelle, linee: SKY.lines, cost: SKY.cons.map(c => [c[1].replace(/ /g, ' '), c[2], c[3], c[4]]), ogg};
}"""


def main():
    html = open(os.path.join(RADICE, 'serate.html'), encoding='utf-8').read()
    ids = sorted(set(re.findall(r"\bo:'([A-Za-z0-9]+)'", html)))
    conCoord = set(re.findall(r"\bo:'([A-Za-z0-9]+)',ra:", html))
    ast = open(os.path.join(RADICE, 'astro-dati.js'), encoding='utf-8').read()
    cat = json.loads(re.search(r'const AST_CAT=(\[.*?\]);', ast, re.S).group(1))
    cat = {c['id']: c for c in cat}
    gestore = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RADICE)
    gestore.log_message = lambda *a: None
    with socketserver.TCPServer(('127.0.0.1', 0), gestore) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html#non-contarmi')
            pg.wait_for_function('typeof OGGETTI!=="undefined"&&typeof glrRappr==="function"')
            dati = pg.evaluate(LEGGI, ids)
            b.close()
        srv.shutdown()
    mancano = []
    for i in ids:
        if i in dati['ogg']:
            continue
        if i in cat:
            c = cat[i]
            dati['ogg'][i] = {'n': c['n'], 'al': c.get('al', ''), 'ra': c['ra'], 'de': c['de'], 'nf': 0, 'art': [], 'img': ''}
        elif i not in conCoord:
            mancano.append(i)
    dati['gen'] = datetime.date.today().isoformat()
    testo = ('/* Dati della pagina serate.html, generati da strumenti/serate_dati.py leggendo index.html e astro-dati.js.\n'
             '   Non modificare a mano: rilancia lo script dopo aver aggiunto foto alla mappa o oggetti alla lista. */\n'
             'const SER=' + json.dumps(dati, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(RADICE, 'serate-dati.js'), 'w', encoding='utf-8').write(testo)
    conFoto = sum(1 for v in dati['ogg'].values() if v['nf'])
    print(f"serate-dati.js: {len(dati['stelle'])} stelle, {len(dati['ogg'])} oggetti ({conFoto} con foto), {len(testo) // 1024} KB")
    if mancano:
        print('Senza coordinate dalla mappa né dal catalogo (servono ra/de nella lista):', ' '.join(mancano))


if __name__ == '__main__':
    main()
