"""Rigenera video-dati.js, i dati della pagina video.html (un video per ogni anno di riprese).

Legge dalla mappa (index.html) tutti gli articoli con foto, la data di ripresa (dal titolo, dall'indirizzo o dal nome del
file dell'immagine; se manca, la data di pubblicazione, segnalata come tale), il tipo di oggetto e gli strumenti, e li
raggruppa per anno di ripresa. Toglie i doppioni (la stessa foto pubblicata su due siti) e le pagine che non sono foto
(video, spettri, curve di luce). Entrano tutte le foto di oggetti del cielo profondo, comete e stelle; per Luna, Sole,
pianeti, paesaggi ed eventi entrano solo quelle scelte in strumenti/dati/video_scelte.json (le altre restano nella
pagina come escluse, e si possono riaccendere dalla modalità «Scegli»).

Uso: python strumenti/video_dati.py   (serve playwright con Chromium; avvia da solo un server locale)
"""
import functools, http.server, json, os, re, socketserver, threading, datetime, urllib.parse, collections
from playwright.sync_api import sync_playwright

RADICE = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
PRINCIPALI = {'gal', 'neb', 'pn', 'snr', 'amm', 'cometa'}
NON_FOTO = re.compile(r'video|spettr|curva di luce|transito dell|kepler|racconto', re.I)

LEGGI = r"""() => {
  const nomeStr = Object.fromEntries(STRUMENTI.flatMap(g => g[1]));
  return tlVoci().map(v => {
    const rip = v.fonte === 'storico' && !v.url.includes('win.astropiombino') ? null : tlRipresa(v.titolo, v.slug, v.data);
    const r = IMGO[v.url + '#' + v.og[0].id] || IMG[v.url];
    return {pub: v.data, iso: v.fonte === 'storico' ? v.data : (rip && rip.iso) || null, rip: v.rip || null,
      titolo: v.titolo, url: v.url, fonte: v.fonte, tipi: v.tipi,
      img: r ? IMGB[r[0]] + r.slice(2) : (/\/public\//.test(v.url) ? v.url : null),
      og: v.og.map(o => o.nome), str: v.str.map(k => nomeStr[k] || k)};
  });
}"""


def valida(a, m, g, pub):
    try:
        a, m, g = int(a), int(m), int(g)
    except ValueError:
        return None
    if not (1990 <= a and 1 <= m <= 12 and 1 <= g <= 31):
        return None
    s = f'{a:04d}-{m:02d}-{g:02d}'
    return s if s <= pub and a >= int(pub[:4]) - 2 else None


def data_dal_file(url, pub):
    if not url:
        return None
    f = urllib.parse.unquote(url.rsplit('/', 1)[-1])
    for m in re.finditer(r'(?=(20\d\d)[-_]?(\d\d)[-_]?(\d\d))', f):
        s = valida(*m.groups(), pub)
        if s:
            return s
    for m in re.finditer(r'(?<!\d)(\d\d)[-_](\d\d)[-_](20\d\d)(?!\d)', f):
        s = valida(m.group(3), m.group(2), m.group(1), pub)
        if s:
            return s
    return None


def originale(u):
    """Le miniature di WordPress finiscono con -720x480: senza quel pezzo c'è il file a piena risoluzione."""
    return re.sub(r'-\d{3,4}x\d{3,4}(\.\w+)$', r'\1', u) if u else None


def data_ripresa(v):
    if v['iso']:
        return v['iso'], 'g'
    if v['rip']:
        m = re.search(r'(\w+) (\d{4})$', v['rip'])
        if m and m.group(1) in MESI:
            return f'{m.group(2)}-{MESI.index(m.group(1)) + 1:02d}', 'm'
    s = data_dal_file(v['img'], v['pub'])
    if s:
        return s, 'g'
    if v['fonte'] == 'win' and '/public/' in v['url']:
        return v['pub'], 'g'
    return v['pub'], 'p'   # data di pubblicazione: quella di ripresa non è scritta da nessuna parte


def categoria(v):
    t = set(v['tipi'])
    if NON_FOTO.search(v['titolo']):
        return None
    if t & PRINCIPALI or t == {'stella'}:
        return 'cielo'
    for c in ('luna', 'paesaggio', 'evento', 'sole', 'pianeta'):
        if c in t:
            return c
    return 'cielo'


def chiave_file(u):
    f = re.sub(r'\.(jpe?g|png|gif)$', '', u.rsplit('/', 1)[-1].lower())
    return re.sub(r'[-_ ](rsz\d?|crop|web|elab\d?|copia|1024px|1920px)', '', f)


def main():
    scelte = json.load(open(os.path.join(RADICE, 'strumenti', 'dati', 'video_scelte.json'), encoding='utf-8'))
    gestore = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RADICE)
    gestore.log_message = lambda *a: None
    with socketserver.TCPServer(('127.0.0.1', 0), gestore) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            try:
                b = p.chromium.launch()
            except Exception:   # Chromium di playwright non installato: usa Chrome
                b = p.chromium.launch(channel='chrome')
            pg = b.new_page()
            pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html#non-contarmi')
            pg.wait_for_function('typeof tlVoci==="function"&&typeof OGGETTI!=="undefined"', timeout=120000)
            voci = pg.evaluate(LEGGI)
            b.close()
        srv.shutdown()

    for v in voci:
        v['img'] = scelte['immagini'].get(v['url']) or originale(v['img'])
    # i doppioni: stessa foto su due siti; vince la pagina del sito attuale
    visti, doppi = {}, set()
    for v in sorted(voci, key=lambda v: (v['fonte'] != 'nuovo', v['pub'])):
        if not v['img']:
            continue
        k = chiave_file(v['img'])
        if k in visti:
            doppi.add(v['url'])
        else:
            visti[k] = v
    sec = scelte['secondarie']
    anni = collections.defaultdict(list)
    for v in voci:
        cat = categoria(v)
        if not v['img'] or v['url'] in doppi or cat is None or v['url'] in scelte['escludi'] and v['url'] not in scelte['aggiungi']:
            continue
        data, prec = data_ripresa(v)
        anno = data[:4]
        dentro = cat == 'cielo' or anno not in sec or v['url'] in sec[anno] or v['url'] in scelte['aggiungi']
        anni[anno].append({'u': v['img'], 'a': v['url'], 't': v['titolo'], 'o': v['og'], 'd': data, 'p': prec, 'c': cat,
                           's': v['str'], 'x': scelte['dettagli'].get(v['url']), 'in': bool(dentro)})
    for a in anni:
        anni[a].sort(key=lambda e: (e['d'], e['t']))
    dati = {'gen': datetime.date.today().isoformat(), 'anni': dict(sorted(anni.items()))}
    testo = ('/* Dati della pagina video.html, generati da strumenti/video_dati.py leggendo index.html e strumenti/dati/video_scelte.json.\n'
             '   u immagine, a articolo, t titolo, o oggetti, d data di ripresa (p: g giorno, m mese, p data di pubblicazione),\n'
             '   c categoria, s strumenti, x dettaglio [x,y,zoom], in = nel video */\n'
             'const VIDEO=' + json.dumps(dati, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(RADICE, 'video-dati.js'), 'w', encoding='utf-8').write(testo)
    # musica: un brano per anno; i dati delle note vengono da index.html (BRANI_DATI) o da strumenti/musica/brani_video.json
    idx = open(os.path.join(RADICE, 'index.html'), encoding='utf-8').read()
    note = json.loads(re.search(r'const BRANI_DATI=(\{.*?\});', idx).group(1))
    note.update(json.load(open(os.path.join(RADICE, 'strumenti', 'musica', 'brani_video.json'), encoding='utf-8')))
    mus = {a: {'k': k, 't': t, 'a': aut, 'n': note[k]} for a, (k, t, aut) in scelte['musica'].items()}
    mancano = [a for a in dati['anni'] if a not in mus]
    if mancano:
        print('ATTENZIONE: anni senza brano in video_scelte.json:', mancano)
    open(os.path.join(RADICE, 'video-musica.js'), 'w', encoding='utf-8').write(
        '/* Musica di video.html, generata da strumenti/video_dati.py: per ogni anno un brano di pubblico dominio (partiture del\n'
        '   Mutopia Project) con la sua esecuzione preparata da strumenti/musica/prepara.py. n = note in base64 (vedi decodBrano) */\n'
        'const VIDEO_MUSICA=' + json.dumps(mus, ensure_ascii=False, separators=(',', ':')) + ';\n')
    for a, L in dati['anni'].items():
        print(a, sum(e['in'] for e in L), 'nel video su', len(L))


if __name__ == '__main__':
    main()
