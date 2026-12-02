"""Images de partage (1200 x 630) : une par spot et par bouée, avec la mesure ou la prévision du moment.

Elles s'affichent quand on colle un lien dans WhatsApp, Instagram, Facebook, Messenger…
Identité Atlantic Signature : bleu nuit, règle de sonde, Archivo étendue pour le titre, Manrope pour le reste
(licence OFL, rangées dans pipeline/fonts pour un rendu identique partout). La prévision est en bleu, la mesure cerclée d'or.
Si Pillow manque ou si une image échoue, la page garde l'image générale web/og.png (rien ne casse)."""
import math
from pathlib import Path

W, H, S = 1200, 630, 2
HERE = Path(__file__).resolve().parent
FONTS = HERE / "fonts"
BRAND_DIR = HERE.parent / "web" / "brand"
SAND, MUTED, INK = (231, 182, 82), (143, 163, 173), (10, 34, 51)   # or des mesures, gris marin, bleu nuit
FOAM, SONDE, GOLD = (234, 241, 243), (127, 182, 208), (231, 182, 82)

_cache = {}


def _font(name, size, weight):
    from PIL import ImageFont
    key = (name, size, weight)
    if key not in _cache:
        f = ImageFont.truetype(str(FONTS / name), int(size * S))
        try:
            f.set_variation_by_axes([weight, 112] if name == "Archivo.ttf" else [weight])   # Archivo : graisse, puis largeur 112 %
        except Exception:
            pass
        _cache[key] = f
    return _cache[key]


def _lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def _background():
    """Fond bleu nuit, quadrillage discret et règle de sonde en haut. Calculé une seule fois, copié ensuite."""
    if "bg" in _cache:
        return _cache["bg"].copy()
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (W * S, H * S), INK)
    d = ImageDraw.Draw(img)
    grid = _lerp(INK, FOAM, .045)
    for x in range(0, W, 60):
        d.line([(x * S, 0), (x * S, H * S)], fill=grid, width=S)
    for y in range(0, H, 60):
        d.line([(0, y * S), (W * S, y * S)], fill=grid, width=S)
    for i, (y0, amp) in enumerate(((505, 18), (535, 16))):   # côte doublée, comme sur la carte de nuit
        pts = [(x, (y0 + math.sin(x / (S * 210) + i * .9) * amp + math.sin(x / (S * 77)) * 4) * S) for x in range(0, W * S + 8, 8)]
        d.line(pts, fill=_lerp(INK, SONDE, .22 - i * .08), width=2 * S)
    tick = _lerp(INK, FOAM, .35)
    for k, x in enumerate(range(0, W + 1, 12)):   # règle de sonde : un trait long tous les cinq
        d.line([(x * S, 0), (x * S, (14 if k % 5 == 0 else 7) * S)], fill=tick, width=S)
    _cache["bg"] = img
    return img.copy()


def _fit(draw, text, name, size, weight, maxw):
    while size > 40:
        f = _font(name, size, weight)
        if draw.textlength(text, font=f) <= maxw * S:
            return f
        size -= 4
    return _font(name, 40, weight)


def _pill(img, x, y, label, value, unit, big, measured=False):
    """Pastille principale : bleu « prévu au large » pour un spot, écume cerclée d'or « mesuré » pour une bouée ;
    contour discret pour le reste. Retourne la largeur occupée."""
    from PIL import Image, ImageDraw
    d = ImageDraw.Draw(img)
    fl = _font("Manrope.ttf", 16, 800)
    fv = _font("Manrope.ttf", 70 if big else 56, 800)
    fu = _font("Manrope.ttf", 32 if big else 26, 700)
    wv, wu = d.textlength(value, font=fv), d.textlength(unit, font=fu)
    pw = max(wv + wu + (6 * S if unit else 0), d.textlength(label.upper(), font=fl) + 8 * S) + 60 * S
    ph = 124 * S
    mask = Image.new("L", (int(pw), ph), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, int(pw) - 1, ph - 1], radius=26 * S, fill=255)
    if big:
        img.paste(Image.new("RGB", mask.size, (251, 251, 248) if measured else (216, 233, 242)), (int(x * S), int(y * S)), mask)
        if measured:
            ImageDraw.Draw(img).rounded_rectangle([int(x * S), int(y * S), int(x * S + pw) - 1, int(y * S) + ph - 1], radius=26 * S, outline=(176, 122, 12), width=4 * S)
            ink, lab, uni = (131, 90, 4), (131, 90, 4), (131, 90, 4)
        else:
            ink, lab, uni = (10, 34, 51), (51, 80, 95), (51, 80, 95)
    else:
        veil = Image.new("RGB", mask.size, (255, 255, 255))
        img.paste(veil, (int(x * S), int(y * S)), mask.point(lambda v: int(v * .09)))
        ImageDraw.Draw(img).rounded_rectangle([int(x * S), int(y * S), int(x * S + pw) - 1, int(y * S) + ph - 1], radius=26 * S, outline=(51, 80, 95), width=S)
        ink, lab, uni = FOAM, MUTED, MUTED
    d = ImageDraw.Draw(img)
    px, py = x * S + 30 * S, y * S
    d.text((px, py + 16 * S), label.upper(), font=fl, fill=lab)
    base = py + ph - 24 * S
    d.text((px, base), value, font=fv, fill=ink, anchor="ls")
    if unit:
        d.text((px + wv + 8 * S, base), unit, font=fu, fill=uni, anchor="ls")
    return pw / S


def render(out, tag, live, title, sub, pills, measured=False):
    """pills : liste de (libellé, valeur, unité) ; la première est mise en avant."""
    from PIL import Image, ImageDraw
    img = _background()
    d = ImageDraw.Draw(img)
    lock = Image.open(BRAND_DIR / "lockup.png").convert("RGBA")
    lock.putalpha(lock.getchannel("A").point(lambda v: 0 if v < 12 else v))   # le fichier garde un voile presque transparent, visible sur le bleu nuit uni
    lw = 150 * S
    lock = lock.resize((lw, int(lw * lock.height / lock.width)), Image.LANCZOS)
    img.paste(lock, (70 * S, 46 * S), lock)
    d = ImageDraw.Draw(img)
    ft = _font("Manrope.ttf", 22, 800)
    d.text((W * S - 70 * S - d.textlength(tag.upper(), font=ft), 62 * S), tag.upper(), font=ft, fill=MUTED)
    fl = _font("Manrope.ttf", 22, 800)
    d.ellipse([70 * S, 222 * S, 82 * S, 234 * S], fill=(31, 157, 85))
    d.text((96 * S, 215 * S), live.upper(), font=fl, fill=SAND)
    f = _fit(d, title, "Archivo.ttf", 76, 800, 1060)
    d.text((70 * S, 248 * S), title, font=f, fill=FOAM)
    d.text((70 * S, 360 * S), sub, font=_font("Manrope.ttf", 28, 500), fill=MUTED)
    x = 70
    for i, (lab, val, unit) in enumerate(pills):
        x += _pill(img, x, 430, lab, val, unit, i == 0, measured) + 18
    fu = _font("Manrope.ttf", 26, 800)
    d.text((W * S - 70 * S - d.textlength("houlalah.fr", font=fu), 556 * S), "houlalah.fr", font=fu, fill=SAND)
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    img.resize((W, H), Image.LANCZOS).save(out, optimize=True)
    return out


def _fr(x, nd=1):
    return f"{x:.{nd}f}".replace(".", ",")


def _sector(deg):
    sec = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"]
    return "" if deg is None else sec[int((deg % 360) / 22.5 + .5) % 16]


def spot_image(root, sp, t, now):
    """root/og/spots/<slug>.png ; retourne l'adresse relative (og/spots/<slug>.png) ou None si impossible."""
    try:
        if not t or t.get("hs") is None:
            return None
        pills = [("Houle", _fr(t["hs"]), "m")]
        if t.get("tp") is not None:
            pills.append(("Période", _fr(t["tp"], 0), "s"))
        if t.get("wind") is not None:
            pills.append(("Vent", _fr(t["wind"], 0), "km/h " + _sector(t.get("wdir"))))
        rel = f"og/spots/{sp['slug']}.png"
        render(Path(root) / rel, "Prévisions surf", f"Aujourd'hui · mis à jour à {now:%H} h {now:%M}", sp["name"],
               f"{sp['commune'] if sp['commune'] != sp['name'] else sp['region']}{' · ' + sp['type'] if sp.get('type') else ''}", pills)
        return rel
    except Exception:
        return None


def buoy_image(root, b, now):
    try:
        L = b["L"]
        pills = [("Houle", _fr(L["hs"]), "m")]
        if L.get("tp") is not None:
            pills.append(("Période", _fr(L["tp"], 0), "s"))
        if L.get("dir") is not None:
            pills.append(("Direction", _sector(L["dir"]), ""))
        if L.get("sst") is not None:
            pills.append(("Eau", _fr(L["sst"]), "°C"))
        rel = f"og/bouees/{b['slug']}.png"
        hh = L["time"][11:13].lstrip("0") or "0"
        render(Path(root) / rel, "Bouée en direct", f"Mesure réelle · relevé de {hh} h {L['time'][14:16]}", f"Bouée {b['name']}",
               b["sub"][:1].upper() + b["sub"][1:], pills, measured=True)
        return rel
    except Exception:
        return None
