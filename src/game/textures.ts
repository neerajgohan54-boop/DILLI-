import * as THREE from 'three';

export interface DelhiTextures {
  asphalt: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  redFortStone: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  cpFacade: THREE.CanvasTexture;
  truckBack: THREE.CanvasTexture;
  bazaarAwning: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  bankSign: THREE.CanvasTexture;
  gangSign: THREE.CanvasTexture;
  metroSign: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createDelhiTextures(renderer: THREE.WebGLRenderer): DelhiTextures {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // 1. Delhi Asphalt Road
  const [asphC, asph] = makeCanvas(256, 256);
  asph.fillStyle = '#313236';
  asph.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 38 + Math.floor(Math.random() * 28);
    asph.fillStyle = `rgb(${v},${v},${v + 2})`;
    asph.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Subtle tire wear bands
  asph.fillStyle = 'rgba(20,20,24,0.22)';
  asph.fillRect(36, 0, 44, 256);
  asph.fillRect(176, 0, 44, 256);
  const asphalt = finalizeTexture(asphC, maxAniso, 1, 1);

  // 2. India Gate / Qutub Warm Sandstone
  const [sandC, sand] = makeCanvas(256, 256);
  sand.fillStyle = '#c88d5d';
  sand.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      const shade = (Math.random() - 0.5) * 20;
      const r = Math.min(255, Math.max(0, 200 + shade));
      const g = Math.min(255, Math.max(0, 140 + shade * 0.8));
      const b = Math.min(255, Math.max(0, 92 + shade * 0.6));
      sand.fillStyle = `rgb(${r},${g},${b})`;
      sand.fillRect(x + 2, y + 2, 60, 28);
    }
    sand.fillStyle = 'rgba(92,58,34,0.45)';
    sand.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 1200; i++) {
    sand.fillStyle = Math.random() > 0.5 ? 'rgba(255,235,205,0.08)' : 'rgba(90,50,25,0.09)';
    sand.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const sandstone = finalizeTexture(sandC, maxAniso, 2, 2);

  // 3. Red Fort (Lal Qila) Deep Sandstone
  const [rfC, rf] = makeCanvas(256, 256);
  rf.fillStyle = '#9c3c2f';
  rf.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 10; row++) {
    const y = row * 26;
    const offset = row % 2 === 0 ? 0 : 28;
    for (let col = -1; col < 6; col++) {
      const x = col * 56 + offset;
      const shade = (Math.random() - 0.5) * 22;
      rf.fillStyle = `rgb(${156 + shade},${62 + shade * 0.5},${48 + shade * 0.4})`;
      rf.fillRect(x + 1, y + 1, 54, 24);
    }
  }
  const redFortStone = finalizeTexture(rfC, maxAniso, 3, 2);

  // 4. White Marble (Lotus Temple & Bank)
  const [marC, mar] = makeCanvas(256, 256);
  mar.fillStyle = '#f2f0eb';
  mar.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) {
    mar.strokeStyle = `rgba(180,175,165,${0.12 + Math.random() * 0.14})`;
    mar.lineWidth = 1 + Math.random() * 2;
    mar.beginPath();
    mar.moveTo(Math.random() * 256, 0);
    mar.bezierCurveTo(
      Math.random() * 256,
      85,
      Math.random() * 256,
      170,
      Math.random() * 256,
      256
    );
    mar.stroke();
  }
  mar.strokeStyle = 'rgba(160,155,148,0.28)';
  mar.lineWidth = 2;
  for (let p = 0; p < 256; p += 64) {
    mar.beginPath();
    mar.moveTo(p, 0);
    mar.lineTo(p, 256);
    mar.moveTo(0, p);
    mar.lineTo(256, p);
    mar.stroke();
  }
  const marble = finalizeTexture(marC, maxAniso, 2, 2);

  // 5. Lush Delhi Park Grass
  const [grC, gr] = makeCanvas(256, 256);
  gr.fillStyle = '#4e7f42';
  gr.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const shade = Math.random();
    gr.fillStyle =
      shade > 0.65 ? '#5f944f' : shade > 0.3 ? '#47763d' : '#6b944e';
    gr.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
  }
  const grass = finalizeTexture(grC, maxAniso, 16, 16);

  // 6. Connaught Place Colonial Facade
  const [cpC, cp] = makeCanvas(256, 128);
  cp.fillStyle = '#f3eee4';
  cp.fillRect(0, 0, 256, 128);
  cp.fillStyle = '#e0d6c5';
  cp.fillRect(0, 0, 256, 14);
  cp.fillRect(0, 62, 256, 8);
  // Arched colonial windows
  for (let i = 0; i < 4; i++) {
    const x = 18 + i * 62;
    cp.fillStyle = '#33414a';
    cp.beginPath();
    cp.roundRect(x, 22, 30, 32, [14, 14, 0, 0]);
    cp.fill();
    cp.fillStyle = '#6c7c85';
    cp.fillRect(x + 14, 24, 2, 30);
    // Ground colonnade shop arch
    cp.fillStyle = '#241d18';
    cp.beginPath();
    cp.roundRect(x - 4, 76, 38, 52, [18, 18, 0, 0]);
    cp.fill();
    // Shop signboard accent
    cp.fillStyle = i % 2 === 0 ? '#1d4ed8' : '#b45309';
    cp.fillRect(x - 6, 70, 42, 7);
  }
  const cpFacade = finalizeTexture(cpC, maxAniso, 4, 1);

  // 7. Indian Tata Truck Back Panel ("HORN OK PLEASE")
  const [trC, tr] = makeCanvas(256, 256);
  const grad = tr.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#f59e0b');
  grad.addColorStop(0.5, '#facc15');
  grad.addColorStop(1, '#dc2626');
  tr.fillStyle = grad;
  tr.fillRect(0, 0, 256, 256);
  // Border pattern
  tr.strokeStyle = '#1e3a8a';
  tr.lineWidth = 10;
  tr.strokeRect(8, 8, 240, 240);
  tr.strokeStyle = '#16a34a';
  tr.lineWidth = 4;
  tr.strokeRect(18, 18, 220, 220);
  // Floral motifs
  tr.fillStyle = '#dc2626';
  tr.beginPath();
  tr.arc(46, 56, 14, 0, Math.PI * 2);
  tr.arc(210, 56, 14, 0, Math.PI * 2);
  tr.fill();
  tr.fillStyle = '#1d4ed8';
  tr.beginPath();
  tr.arc(128, 128, 42, 0, Math.PI * 2);
  tr.fill();
  // Text
  tr.textAlign = 'center';
  tr.fillStyle = '#111827';
  tr.font = 'bold 34px sans-serif';
  tr.fillText('HORN', 128, 68);
  tr.fillStyle = '#fef08a';
  tr.font = 'bold 46px sans-serif';
  tr.fillText('OK', 128, 144);
  tr.fillStyle = '#ffffff';
  tr.font = 'bold 30px sans-serif';
  tr.fillText('PLEASE', 128, 206);
  const truckBack = finalizeTexture(trC, maxAniso, 1, 1);
  truckBack.wrapS = THREE.ClampToEdgeWrapping;
  truckBack.wrapT = THREE.ClampToEdgeWrapping;

  // 8. Bazaar Cloth Awning Stripes
  const [awC, aw] = makeCanvas(128, 128);
  const colors = ['#dc2626', '#facc15', '#ea580c', '#16a34a', '#2563eb'];
  for (let i = 0; i < 8; i++) {
    aw.fillStyle = colors[i % colors.length];
    aw.fillRect(i * 16, 0, 16, 128);
  }
  const bazaarAwning = finalizeTexture(awC, maxAniso, 2, 1);

  // 9. Concrete (Metro Viaduct)
  const [conC, con] = makeCanvas(256, 256);
  con.fillStyle = '#c4c2bc';
  con.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) {
    const v = 175 + Math.floor(Math.random() * 35);
    con.fillStyle = `rgb(${v},${v - 2},${v - 5})`;
    con.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const concrete = finalizeTexture(conC, maxAniso, 4, 1);

  // 10. Signage textures
  const makeSign = (bg: string, fg: string, border: string, title: string, sub: string) => {
    const [sc, s] = makeCanvas(512, 128);
    s.fillStyle = bg;
    s.fillRect(0, 0, 512, 128);
    s.strokeStyle = border;
    s.lineWidth = 8;
    s.strokeRect(6, 6, 500, 116);
    s.textAlign = 'center';
    s.fillStyle = fg;
    s.font = 'bold 46px sans-serif';
    s.fillText(title, 256, 62);
    s.font = 'bold 24px sans-serif';
    s.fillStyle = border;
    s.fillText(sub, 256, 100);
    const t = finalizeTexture(sc, maxAniso, 1, 1);
    t.wrapS = THREE.ClampToEdgeWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  };

  const bankSign = makeSign('#0f172a', '#fbbf24', '#f59e0b', 'STATE BANK OF DILLI', 'MAIN VAULT · LOOT [E]');
  const gangSign = makeSign('#240e0e', '#f8fafc', '#ef4444', 'OLD DILLI ARMS', 'GANG MARKET · SHOP [E]');
  const metroSign = makeSign('#1e3a8a', '#f8fafc', '#eab308', 'DELHI METRO', 'FAST TRAVEL · ENTER [E]');

  // 11. Soft radial contact shadow
  const [csC, cs] = makeCanvas(128, 128);
  const csGrad = cs.createRadialGradient(64, 64, 10, 64, 64, 60);
  csGrad.addColorStop(0, 'rgba(0,0,0,0.48)');
  csGrad.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  csGrad.addColorStop(1, 'rgba(0,0,0,0)');
  cs.fillStyle = csGrad;
  cs.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(csC, maxAniso, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    asphalt,
    sandstone,
    redFortStone,
    marble,
    grass,
    cpFacade,
    truckBack,
    bazaarAwning,
    concrete,
    bankSign,
    gangSign,
    metroSign,
    contactShadow,
  };
}
