import math, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(os.path.join(HERE, "opening-card.gif"))
src.seek(0)
closed = src.convert("RGB").crop((10, 1189, 944, 1782))
src.seek(26)
card = src.convert("RGB").crop((10, 6, 944, 1228))

W, EH = closed.size
CH = card.height
H = CH
CX = W / 2
FLAP_APEX = 350
POCKET_SLOPE = 0.715
WHITE = (255, 0, 255)
BACK = (28, 38, 66)
FLAP_INSIDE = (36, 50, 84)

def mask_from(fn, size):
    m = Image.new("L", size, 0)
    mp = m.load()
    for y in range(size[1]):
        for x in range(size[0]):
            if fn(x, y):
                mp[x, y] = 255
    return m

flap_mask = mask_from(
    lambda x, y: y <= FLAP_APEX * (1 - abs(x - CX) / CX) or (x - CX) ** 2 + (y - 344) ** 2 <= 54 ** 2,
    (W, 400),
)
flap = closed.crop((0, 0, W, 400))
flap_inside_mask = mask_from(lambda x, y: y <= FLAP_APEX * (1 - abs(x - CX) / CX), (W, 400))
pocket_mask = mask_from(lambda x, y: y >= POCKET_SLOPE * min(x, W - x), (W, EH))
src.seek(16)
pocket = src.convert("RGB").crop((10, 1189, 944, 1782))
for box in [(240, 425, 700, 545), (800, 0, W, 160)]:
    piece = closed.crop(box)
    m = Image.new("L", piece.size, 0)
    mp, pc = m.load(), piece.load()
    for y in range(piece.height):
        for x in range(piece.width):
            r, g, b = pc[x, y]
            if r + g + b > 260:
                mp[x, y] = 255
    pocket.paste(piece, box[:2], m)

def flap_layer(theta):
    """theta 0 = closed (down), pi = fully open (up). Returns image, mask, y offset."""
    c = math.cos(theta)
    h = max(1, int(abs(c) * 400))
    if c >= 0:
        img = flap.resize((W, h))
        m = flap_mask.resize((W, h))
        return img, m, 0
    m = flap_inside_mask.resize((W, h)).transpose(Image.FLIP_TOP_BOTTOM)
    img = Image.new("RGB", (W, h), FLAP_INSIDE)
    return img, m, -h

def envelope(canvas, ey, theta, card_y=None, clip_card=True):
    back = Image.new("RGB", (W, EH), BACK)
    canvas.paste(back, (0, ey))
    if theta >= math.pi / 2:
        img, m, off = flap_layer(theta)
        canvas.paste(img, (0, ey + off), m)
    if card_y is not None:
        if clip_card:
            top = max(0, card_y)
            vis = card.crop((0, top - card_y, W, min(CH, ey + EH - card_y)))
            canvas.paste(vis, (0, top))
        else:
            canvas.paste(card, (0, card_y))
    canvas.paste(pocket, (0, ey), pocket_mask)
    if theta < math.pi / 2:
        img, m, off = flap_layer(theta)
        canvas.paste(img, (0, ey + off), m)

def ease(t):
    return t * t * (3 - 2 * t)

def frames_pull():
    out = []
    ey = H - EH
    card_rest = ey + 30
    f = Image.new("RGB", (W, H), WHITE); f.paste(closed, (0, ey)); out += [(f, 500)]
    for i in range(1, 7):
        th = math.pi * ease(i / 6)
        f = Image.new("RGB", (W, H), WHITE)
        envelope(f, ey, th, card_rest)
        out.append((f, 90))
    for i in range(1, 17):
        k = ease(i / 16)
        cy = int(card_rest + (0 - card_rest) * k)
        f = Image.new("RGB", (W, H), WHITE)
        envelope(f, ey, math.pi, cy)
        out.append((f, 90))
    for i in range(1, 11):
        k = ease(i / 10)
        y = int(ey + (H + 400 - ey) * k)
        f = Image.new("RGB", (W, H), WHITE)
        f.paste(card, (0, 0))
        envelope(f, y, math.pi, 0)
        out.append((f, 80))
    f = Image.new("RGB", (W, H), WHITE); f.paste(card, (0, 0)); pass
    return out

def frames_sleeve():
    out = []
    f = Image.new("RGB", (W, H), WHITE); f.paste(closed, (0, 0)); out += [(f, 500)]
    for i in range(1, 7):
        th = math.pi * ease(i / 6)
        f = Image.new("RGB", (W, H), WHITE)
        envelope(f, 0, th, 0)
        out.append((f, 90))
    for i in range(1, 21):
        k = ease(i / 20)
        ey = int((H + 400) * k)
        f = Image.new("RGB", (W, H), WHITE)
        envelope(f, ey, math.pi, 0)
        out.append((f, 90))
    f = Image.new("RGB", (W, H), WHITE); f.paste(card, (0, 0)); pass
    return out

if __name__ == "__main__":
    which = sys.argv[1]
    frames = frames_pull() if which == "pull" else frames_sleeve()
    d = os.path.join(HERE, ".frames", which)
    os.makedirs(d, exist_ok=True)
    for i, (f, ms) in enumerate(frames):
        f.save(f"{d}/f{i:03d}.png")
    with open(f"{d}/durations.txt", "w") as fh:
        fh.write(",".join(str(ms) for _, ms in frames))
    print(which, len(frames))
