/**
 * High-Detail Layered 4-Tone Pixel-Art Builder (32x32, 48x48, 72x60).
 * Draws integer-aligned pixel layers (outline -> base mass -> dither shade -> rim highlight)
 * into offscreen canvases for razor-sharp Game Boy rendering.
 * Dependencies: None.
 */

export class PixelCanvas {
  constructor(w, h, palette) {
    this.w = w;
    this.h = h;
    this.pal = palette;
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
  }

  px(x, y, tone) {
    this.ctx.fillStyle = this._col(tone);
    this.ctx.fillRect(x | 0, y | 0, 1, 1);
  }

  rect(x, y, w, h, tone) {
    this.ctx.fillStyle = this._col(tone);
    this.ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  ditherRect(x, y, w, h, toneA, toneB, step = 2) {
    this.rect(x, y, w, h, toneA);
    this.ctx.fillStyle = this._col(toneB);
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        if ((px + py) % step === 0) {
          this.ctx.fillRect((x + px) | 0, (y + py) | 0, 1, 1);
        }
      }
    }
  }

  ellipse(cx, cy, rx, ry, tone, outlineTone = null) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx + 0.01) + (dy * dy) / (ry * ry + 0.01);
        if (d <= 1.0) {
          const isEdge =
            outlineTone &&
            (((dx + 1) * (dx + 1)) / (rx * rx + 0.01) + (dy * dy) / (ry * ry + 0.01) > 1.0 ||
              ((dx - 1) * (dx - 1)) / (rx * rx + 0.01) + (dy * dy) / (ry * ry + 0.01) > 1.0 ||
              (dx * dx) / (rx * rx + 0.01) + ((dy + 1) * (dy + 1)) / (ry * ry + 0.01) > 1.0 ||
              (dx * dx) / (rx * rx + 0.01) + ((dy - 1) * (dy - 1)) / (ry * ry + 0.01) > 1.0);
          this.px(cx + dx, cy + dy, isEdge ? outlineTone : tone);
        }
      }
    }
  }

  outlineAuto() {
    const img = this.ctx.getImageData(0, 0, this.w, this.h);
    const data = img.data;
    const out = new Uint8ClampedArray(data);
    const c3 = hexToRgb(this.pal.c3);
    const idx = (x, y) => (y * this.w + x) * 4;

    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = idx(x, y);
        if (data[i + 3] > 0) continue;
        let touches = false;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h) {
            if (data[idx(nx, ny) + 3] > 0) {
              touches = true;
              break;
            }
          }
        }
        if (touches) {
          out[i] = c3[0];
          out[i + 1] = c3[1];
          out[i + 2] = c3[2];
          out[i + 3] = 255;
        }
      }
    }
    img.data.set(out);
    this.ctx.putImageData(img, 0, 0);
  }

  _col(tone) {
    if (tone === 0 || tone === '0') return this.pal.c0;
    if (tone === 1 || tone === '1') return this.pal.c1;
    if (tone === 2 || tone === '2') return this.pal.c2;
    if (tone === 3 || tone === '3') return this.pal.c3;
    if (tone === 'A') return this.pal.accent;
    return tone;
  }
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}
