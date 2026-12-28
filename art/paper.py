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

# 2. Butter: a thin sheet that never lies quite flat. Long soft waves, lit from the top left, with a waxy mottle.
W, H = 960, 680
y, x = np.mgrid[0:H, 0:W] / H
sway, sag, drift = smooth((H, W), 1.3), smooth((H, W), 1.1), smooth((H, W), 1.6)
u, v = x + y * .3 + sway * .2, y - x * .16 + sag * .16
ripple = lambda t: np.sin(t) + .34 * np.sin(2 * t + .5)             # a little steeper on one side, the way paper cockles
height = ripple(u * 11.5) * (.62 + .38 * drift) + ripple(v * 6.2 + 1) * .42 * (.6 - .4 * drift)
gy, gx = np.gradient(height, 1 / H)
light = -(gx * .8 + gy * .6); light /= np.percentile(np.abs(light), 99)
wax = smooth((H, W), 150) * .6 + smooth((H, W), 60) * .4              # the fine cloudiness of the sheet itself
lit = np.clip(light, 0, 1.2) ** 1.5 * 112 + np.clip(wax, 0, None) * 26
dim = np.clip(-light, 0, 1.2) ** 1.5 * 40 + np.clip(-wax, 0, None) * 18
tone = np.where((lit > dim)[..., None], np.array([255, 253, 244.]), np.array([124, 92, 46.]))
save('butter', tone, np.abs(lit - dim), 80)
