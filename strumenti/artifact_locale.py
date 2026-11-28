"""Prepara la copia per l'artifact di claude.ai: astro.html e index.html senza il token di GitHub.

Nell'artifact le serate non si scrivono nel repository delle sessioni: senza token la pagina Astro
passa da sola alla modalità locale («Salva sul dispositivo» scarica il file, «Apri un file» lo riapre).
Gli altri file dell'artifact (astro-dati.js, snr.html, immagini, piano/) restano identici a GitHub.
Uso: python artifact_locale.py CARTELLA   (scrive CARTELLA/astro.html e CARTELLA/index.html)
"""
import os, re, sys

QUI = os.path.dirname(os.path.abspath(__file__))
RADICE = os.path.join(QUI, '..')
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RADICE, 'artifact')
os.makedirs(out, exist_ok=True)
# l'array di pezzi del token, nelle due forme usate: const tk=()=>[...] (astro.html) e sesTk=()=>[...] (index.html)
PEZZI = re.compile(r"((?:const tk|sesTk)=\(\)=>)\[[^\]]*\]")
for nome in ('astro.html', 'index.html'):
    s = open(os.path.join(RADICE, nome), encoding='utf-8').read()
    nuovo, n = PEZZI.subn(r'\1[]', s)
    if n != 1: sys.exit(f'{nome}: trovati {n} token invece di 1, controlla prima di pubblicare')
    if 'github_pat' in nuovo or re.search(r"tap_buhtig", nuovo): sys.exit(f'{nome}: resta un pezzo di token')
    open(os.path.join(out, nome), 'w', encoding='utf-8').write(nuovo)
    print(f'{nome}: token tolto')
