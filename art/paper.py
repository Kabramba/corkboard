"""Draws the paper textures once: python3 art/paper.py  (needs numpy and Pillow). The app only ever loads the pictures."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

rng = np.random.default_rng(20)

def smooth(shape, cells):
    """Soft noise that joins up at its edges, from -1 to 1."""
    h, w = shape
    f = np.fft.fft2(rng.standard_normal(shape))
    fy, fx = np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None, :] * w
    n = np.real(np.fft.ifft2(f * np.exp(-(fx ** 2 + fy ** 2) / (2 * cells ** 2))))
    return n / np.abs(n).max()

def save(name, tone, alpha, q=82):
    out = np.dstack([tone, np.clip(alpha, 0, 255)[..., None]]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'src/paper/{name}.webp', quality=q, alpha_quality=70, method=6)

# Fibre: a tooth you only notice when it is gone. Dark specks and a few short hairs, tiled.
N = 420
hairs = Image.new('L', (N * 3, N * 3), 0); d = ImageDraw.Draw(hairs)
for _ in range(260):
    x, y = rng.uniform(N, 2 * N, 2); a = rng.uniform(0, np.pi); n = rng.uniform(5, 17); bend = rng.uniform(-.7, .7); pts = []
    for t in np.linspace(0, 1, 9): pts.append((x + np.cos(a + bend * t) * n * t, y + np.sin(a + bend * t) * n * t))
    v = int(rng.uniform(50, 150))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N): d.line([(px + ox, py + oy) for px, py in pts], fill=v, width=1)
hairs = np.asarray(hairs.crop((N, N, 2 * N, 2 * N)).filter(ImageFilter.GaussianBlur(.6)), float) / 255
tooth = smooth((N, N), 120) * .75 + smooth((N, N), 46) * .45
a = np.clip(tooth, 0, None) * 26 + hairs * 34
save('fibre', np.tile(np.array([92, 66, 38.]), (N, N, 1)), a)

# Flake: the dried-out edge of butter paper, as a frame (26 px wide on screen, drawn at double size). Small pale chips, close together at the
# very edge and gone before the middle, so the middle stays smooth.
N, EDGE = 640, 52
r = np.random.default_rng(4)
pts = r.uniform(0, N, (15000, 2))
y, x = np.mgrid[0:N, 0:N].astype(float)
d1, d2, who = np.full((N, N), 1e9), np.full((N, N), 1e9), np.zeros((N, N), int)
for n, (px, py) in enumerate(pts):
    if min(px, py, N - px, N - py) > EDGE + 8: continue                # only the frame is ever seen
    x0, x1, y0, y1 = int(max(0, px - 34)), int(min(N, px + 34)), int(max(0, py - 34)), int(min(N, py + 34))
    d = np.hypot(x[y0:y1, x0:x1] - px, (y[y0:y1, x0:x1] - py) * 1.25); a, b, w = d1[y0:y1, x0:x1], d2[y0:y1, x0:x1], who[y0:y1, x0:x1]
    near = d < a; b[:] = np.where(near, a, np.minimum(b, d)); w[near] = n; a[near] = d[near]
into = np.minimum.reduce([pts[:, 0], pts[:, 1], N - pts[:, 0], N - pts[:, 1]]).clip(0)     # how far in each chip lies
patchy = .55 + .45 * smooth((N, N), 7)[pts[:, 1].astype(int) % N, pts[:, 0].astype(int) % N]
there = r.uniform(0, 1, len(pts)) < np.exp(-(into / 8) ** 1.2) * patchy
body = np.where(there, r.uniform(.08, .3, len(pts)), 0)[who] * np.clip((d2 - d1) / 1.6, 0, 1)
rim = np.where(there, .07, 0)[who] * np.exp(-((d2 - d1) / 1.1) ** 2)
line = np.minimum.reduce([x, y, N - 1 - x, N - 1 - y]); dry = np.exp(-(line / 9) ** 1.4) * .17             # the very edge is dry all along
light = 1 - (1 - body) * (1 - dry); a = light + rim * (1 - light); mid = line > EDGE - 4
save('flake', np.where((rim > light)[..., None], np.array([150, 108, 48.]), np.array([255, 251, 236.])), np.where(mid, 0, a) * 255 * np.clip((EDGE - 4 - line) / 10, 0, 1), 88)
