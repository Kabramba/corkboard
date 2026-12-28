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

# 1. Fibre: a tooth you only notice when it is gone. Dark specks and a few short hairs, tiled.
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

# 2. Butter paper: thin, oiled, clinging, and smooth. No folds: only a wide, faint sheen, and a little more colour where it sticks to
#    what lies under it than where air has got in. Tiled, so it is the same paper on a small sheet and a big one.
W, H = 900, 675
A = W / H
y, x = np.mgrid[0:H, 0:W] / H
drift = smooth((H, W), 1.6)
sheen = (.5 + .5 * np.sin(2 * np.pi * (2 * x / A + y) + drift * 1.5)) ** 2.4 * (.7 + .3 * smooth((H, W), 2))
stick = 1 / (1 + np.exp(-(smooth((H, W), 3) + drift * .3) * 4))          # 1 where it clings
def over(*layers):
    """Stacks (colour, strength) pairs, bottom first, into one see-through picture."""
    c, a = np.zeros((H, W, 3)), np.zeros((H, W))
    for col, s in layers:
        s = np.clip(s, 0, 1); c = np.array(col, float) * s[..., None] + c * a[..., None] * (1 - s[..., None]); a = s + a * (1 - s); c = c / np.maximum(a, 1e-6)[..., None]
    return c, a
colour, alpha = over(((252, 238, 200), .07 * (1 - stick)), ((208, 152, 62), .07 * stick), ((255, 251, 232), .3 * sheen))
save('butter', colour, alpha * 255, 88)

# 3. Film: the cloudiness of the sheet itself, seen against the light. Tiled.
N = 300
cloud = smooth((N, N), 50) * .6 + smooth((N, N), 22) * .6 + smooth((N, N), 105) * .3; cloud /= np.abs(cloud).max()
save('film', np.where((cloud > 0)[..., None], np.array([255, 249, 226.]), np.array([150, 104, 36.])), np.abs(cloud) ** 1.2 * np.where(cloud > 0, 44, 30), 74)
