import re, json, html, time, datetime, urllib.request

URL = "https://www.onparticipe.fr/c/hTDDyFNY"

def montant(page):
    texte = html.unescape(re.sub(r"<[^>]+>", " ", page))
    m = re.search(r"(?<![\d.,])(\d+(?:[ .\u00a0\u202f]\d{3})*(?:[.,]\d{1,2})?)\s*€\s*r[ée]colt", texte)
    if not m:
        raise SystemExit("Montant introuvable : cagnotte.json inchangé")
    brut = re.sub(r"[ \u00a0\u202f]|\.(?=\d{3})", "", m.group(1))
    return float(brut.replace(",", "."))

def lire():
    # trois essais : une coupure passagère d'OnParticipe ne bloque pas la mise à jour
    for essai in range(3):
        try:
            req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (site Retrouvons Luka)"})
            return montant(urllib.request.urlopen(req, timeout=30).read().decode("utf-8", "replace"))
        except (OSError, SystemExit):
            if essai == 2:
                raise
            time.sleep(10)

if __name__ == "__main__":
    total = lire()
    try:
        ancien = json.load(open("cagnotte.json"))
    except Exception:
        ancien = {}
    maintenant = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    # on écrit si le montant change, et au moins toutes les heures : le site masque un montant vérifié il y a plus de 9 h
    try:
        age = datetime.datetime.strptime(maintenant, "%Y-%m-%dT%H:%M:%SZ") - datetime.datetime.strptime(ancien["maj"], "%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        age = datetime.timedelta(days=1)
    if total != ancien.get("montant") or age > datetime.timedelta(hours=1):
        json.dump({"montant": total, "maj": maintenant}, open("cagnotte.json", "w"))
    print(total)
