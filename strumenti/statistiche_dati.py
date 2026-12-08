"""Rigenera statistiche-dati.js, i dati della pagina statistiche.html, leggendoli dalla mappa.

La pagina delle statistiche non contiene dati suoi: articoli, oggetti e strumenti vengono da index.html
(PAGINE, OGGETTI, STRUM, STRUMENTI, GLR_CAT, DAFARE). Dopo aver aggiunto foto alla mappa si rilancia questo
script, così i numeri restano uguali a quelli della mappa.

Uso: python strumenti/statistiche_dati.py   (serve playwright con Chromium; avvia da solo un server locale)
"""
import functools, http.server, json, os, socketserver, threading, datetime
from playwright.sync_api import sync_playwright

RADICE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

LEGGI = r"""() => {
  const art = new Map();
  for (const o of OGGETTI) { if (o.dafare) continue;
    for (const f of o.foto) {
      let a = art.get(f.url);
      if (!a) { a = {d: f.data, t: f.titolo, u: f.url, s: f.fonte || 'nuovo', o: [], k: (f.str || []).slice()}; art.set(f.url, a); }
      if (!a.o.includes(o.id)) a.o.push(o.id);
      for (const k of f.str || []) if (!a.k.includes(k)) a.k.push(k);
    } }
  const ogg = {};
  for (const o of OGGETTI) { if (o.dafare || !o.foto.length) continue;
    ogg[o.id] = [o.nome, o.alias || '', o.tipo || '', glrCat(o), o.cost || '', o._sigle || sigleDi(o)]; }
  const messierMancanti = DAFARE.filter(d => d[7] === 'messier').map(d => [d[0], d[1] || '', d[2] || '']);
  return {art: [...art.values()].sort((a, b) => a.d.localeCompare(b.d)).map(a => [a.d, a.t, a.u, a.s, a.o, a.k]),
          ogg, siti: Object.entries(NOME_SITO), strumenti: STRUMENTI, cat: GLR_CAT.map(c => [c[0], c[1]]), messierMancanti};
}"""


def main():
    gestore = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RADICE)
    gestore.log_message = lambda *a: None
    with socketserver.TCPServer(('127.0.0.1', 0), gestore) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html#non-contarmi')
            pg.wait_for_function('typeof OGGETTI!=="undefined"&&typeof GLR_CAT!=="undefined"&&typeof DAFARE!=="undefined"')
            dati = pg.evaluate(LEGGI)
            b.close()
        srv.shutdown()
    dati['gen'] = datetime.date.today().isoformat()
    testo = ('/* Dati della pagina statistiche.html, generati da strumenti/statistiche_dati.py leggendo index.html.\n'
             '   Non modificare a mano: rilancia lo script dopo aver aggiunto foto alla mappa. */\n'
             'const STAT=' + json.dumps(dati, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(RADICE, 'statistiche-dati.js'), 'w', encoding='utf-8').write(testo)
    print(f"statistiche-dati.js: {len(dati['art'])} articoli, {len(dati['ogg'])} soggetti, {len(testo) // 1024} KB")


if __name__ == '__main__':
    main()
