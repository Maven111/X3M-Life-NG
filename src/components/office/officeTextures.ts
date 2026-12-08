import * as THREE from 'three';

/**
 * Procedural high-craft CanvasTextures for the X3M Ideas 3D Office.
 * Keeps geometry lightweight while giving wood, terrazzo, screens, signage,
 * and generic creative campaign posters crisp architectural character.
 */

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return [canvas, ctx];
}

export function createOakFloorTexture(): THREE.CanvasTexture | null {
  const pair = makeCanvas(512, 512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = '#C99B6B';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const shades = ['#C89866', '#CFA171', '#BF8E5E', '#D3A778', '#C49363'];

  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 160;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      ctx.fillStyle = shades[(row * 3 + col + 4) % shades.length];
      ctx.fillRect(x, y, 254, plankH - 2);

      // Subtle wood grain streaks
      ctx.fillStyle = 'rgba(110, 68, 32, 0.09)';
      for (let g = 0; g < 6; g++) {
        const gy = y + 6 + g * 9 + ((row + g) % 3);
        ctx.fillRect(x + 4, gy, 246, 1.5);
      }

      // Plank seam
      ctx.fillStyle = 'rgba(72, 46, 24, 0.25)';
      ctx.fillRect(x + 254, y, 2, plankH);
    }
    ctx.fillStyle = 'rgba(72, 46, 24, 0.22)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createTerrazzoTexture(): THREE.CanvasTexture | null {
  const pair = makeCanvas(512, 512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = '#EAE5DC';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile grid
  ctx.strokeStyle = 'rgba(160, 152, 140, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeRect(257, 1, 254, 254);
  ctx.strokeRect(1, 257, 254, 254);
  ctx.strokeRect(257, 257, 254, 254);

  // Warm architectural terrazzo flecks
  const fleckColors = ['#D2C8B8', '#B8AFA0', '#D97706', '#9F1239', '#374151', '#F5F2EC'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = fleckColors[i % fleckColors.length];
    ctx.globalAlpha = 0.28 + rand() * 0.25;
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 2 + rand() * 5.5;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.65, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createSignTexture(
  code: string,
  subtitle: string,
  accentHex: string,
  bgHex = '#171A21'
): THREE.CanvasTexture | null {
  const pair = makeCanvas(512, 160);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  // Left brand accent bar
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 160);

  // Subtle top highlight
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(18, 0, 494, 4);

  const hasSubtitle = Boolean(subtitle && subtitle.trim().length > 0);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = hasSubtitle
    ? '800 58px Montserrat, Arial, sans-serif'
    : '800 68px Montserrat, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 44, hasSubtitle ? 64 : 82);

  if (hasSubtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.fillText(subtitle.toUpperCase(), 44, 118);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createPosterTexture(
  headline: string,
  subline: string,
  bgHex: string,
  accentHex: string,
  shape: 'circles' | 'stripes' | 'burst' | 'blocks' | 'cannes'
): THREE.CanvasTexture | null {
  const pair = makeCanvas(384, 512);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 384, 512);

  // Bold generic creative-agency graphic composition
  ctx.save();
  if (shape === 'cannes') {
    // Styled golden Cannes Lions award medallion + laurel motif
    const cx = 192;
    const cy = 178;
    const goldGrad = ctx.createLinearGradient(cx - 90, cy - 90, cx + 90, cy + 90);
    goldGrad.addColorStop(0, '#FDE68A');
    goldGrad.addColorStop(0.5, '#F59E0B');
    goldGrad.addColorStop(1, '#B45309');

    // Outer sunburst halo
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    // Gold circular crest
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fill();

    // Inner dark contrast medallion
    ctx.fillStyle = '#14171F';
    ctx.beginPath();
    ctx.arc(cx, cy, 72, 0, Math.PI * 2);
    ctx.fill();

    // Stylized Cannes Lion trophy silhouette (pedestal + winged mane + crown)
    ctx.fillStyle = goldGrad;
    ctx.fillRect(cx - 38, cy + 34, 76, 12); // Base plinth
    ctx.fillRect(cx - 28, cy + 26, 56, 8);  // Upper tier

    // Lion mane & head emblem
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 24);
    ctx.lineTo(cx - 32, cy - 8);
    ctx.lineTo(cx - 18, cy - 28);
    ctx.lineTo(cx, cy - 38);
    ctx.lineTo(cx + 22, cy - 24);
    ctx.lineTo(cx + 30, cy - 4);
    ctx.lineTo(cx + 20, cy + 24);
    ctx.closePath();
    ctx.fill();

    // Stylized crown rays above lion
    for (let r = -2; r <= 2; r++) {
      ctx.beginPath();
      ctx.moveTo(cx + r * 11, cy - 42);
      ctx.lineTo(cx + r * 13 - 4, cy - 58 + Math.abs(r) * 3);
      ctx.lineTo(cx + r * 13 + 4, cy - 58 + Math.abs(r) * 3);
      ctx.closePath();
      ctx.fill();
    }

    // Gold palm-frond / laurel arcs flanking crest
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, Math.PI * 0.65, Math.PI * 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 98, -Math.PI * 0.25, Math.PI * 0.35);
    ctx.stroke();
  } else if (shape === 'circles') {
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(270, 175, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(140, 250, 78, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'stripes') {
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(36, 70 + i * 38, 312 - i * 28, 22);
    }
  } else if (shape === 'burst') {
    ctx.translate(192, 190);
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-14, -108, 28, 86);
    }
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = accentHex;
    ctx.fillRect(42, 62, 140, 140);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(198, 122, 144, 144);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(92, 190, 120, 90);
  }
  ctx.restore();

  // Editorial typography footer
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 36px Montserrat, Arial, sans-serif';
  const lines = headline.split('\n');
  lines.forEach((line, idx) => {
    ctx.fillText(line, 36, 365 + idx * 42);
  });

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 16px Inter, Arial, sans-serif';
  ctx.fillText(subline.toUpperCase(), 36, 466);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createScreenTexture(
  title: string,
  accentHex: string,
  variant: 'deck' | 'analytics' | 'moodboard'
): THREE.CanvasTexture | null {
  const pair = makeCanvas(512, 288);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 288);

  // Top chrome bar
  ctx.fillStyle = '#1F2937';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 32, 512, 3);

  ctx.fillStyle = '#F9FAFB';
  ctx.font = '700 15px Inter, Arial, sans-serif';
  ctx.fillText(title, 18, 22);

  if (variant === 'deck') {
    ctx.fillStyle = accentHex;
    ctx.fillRect(24, 58, 210, 195);
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(254, 58, 232, 90);
    ctx.fillRect(254, 164, 232, 89);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px Montserrat, Arial, sans-serif';
    ctx.fillText('BIG IDEA', 44, 148);
    ctx.fillText('CONCEPT', 44, 180);
  } else if (variant === 'analytics') {
    const bars = [72, 118, 94, 152, 134, 178, 160];
    bars.forEach((h, i) => {
      ctx.fillStyle = i === 5 ? accentHex : '#374151';
      ctx.fillRect(42 + i * 62, 248 - h, 38, h);
    });
  } else {
    const swatches = [accentHex, '#F59E0B', '#14B8A6', '#F43F5E', '#6366F1', '#E5E7EB'];
    swatches.forEach((c, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      ctx.fillStyle = c;
      ctx.fillRect(28 + col * 156, 56 + row * 108, 140, 92);
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createEthosWallTexture(): THREE.CanvasTexture | null {
  const pair = makeCanvas(768, 256);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = '#191D26';
  ctx.fillRect(0, 0, 768, 256);

  const grad = ctx.createLinearGradient(0, 0, 768, 0);
  grad.addColorStop(0, '#F59E0B');
  grad.addColorStop(1, '#E11D48');
  ctx.fillStyle = grad;
  ctx.fillRect(40, 44, 110, 8);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px Montserrat, Arial, sans-serif';
  ctx.fillText('WE SPEAK', 40, 126);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '800 54px Montserrat, Arial, sans-serif';
  ctx.fillText('AFRICA', 40, 194);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '700 18px Inter, Arial, sans-serif';
  ctx.fillText('X3M IDEAS HQ · LAGOS', 340, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

