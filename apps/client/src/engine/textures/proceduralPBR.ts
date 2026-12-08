import * as THREE from 'three';
import { loadEvidenceImage } from '../../utils/evidenceAssets';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
  crispText = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  if (crispText) {
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
  }
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Aged Indian Teak Wood PBR pair (Diffuse + Bump) with fine plank seams, grain & patina.
 */
export function createTeakWoodTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [cCol, ctx] = makeCanvas(1024, 1024);
  const [cBump, bCtx] = makeCanvas(1024, 1024);

  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, '#3a2214');
  grad.addColorStop(0.5, '#2d190e');
  grad.addColorStop(1, '#23130a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 650; i++) {
    const y = Math.random() * 1024;
    const h = 1 + Math.random() * 4.5;
    const dark = Math.random() > 0.45;
    ctx.fillStyle = dark
      ? `rgba(18, 9, 4, ${0.12 + Math.random() * 0.25})`
      : `rgba(98, 56, 28, ${0.08 + Math.random() * 0.16})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.008 + i) * 6);
    }
    ctx.lineTo(1024, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();

    bCtx.fillStyle = dark ? 'rgba(60,60,60,0.22)' : 'rgba(180,180,180,0.16)';
    bCtx.fillRect(0, y, 1024, h * 0.8);
  }

  for (let p = 1; p < 4; p++) {
    const py = p * 256;
    ctx.fillStyle = 'rgba(10, 5, 2, 0.55)';
    ctx.fillRect(0, py - 1, 1024, 2.5);
    bCtx.fillStyle = '#202020';
    bCtx.fillRect(0, py - 1, 1024, 3);
  }

  ctx.strokeStyle = 'rgba(20, 10, 5, 0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(760, 690, 42, 0, Math.PI * 2);
  ctx.stroke();

  return {
    map: finalizeTexture(cCol, 2, 2, true),
    bumpMap: finalizeTexture(cBump, 2, 2, false),
  };
}

/**
 * Dark Forest-Green Leather Desk Blotter with Gold-Tooled Trim.
 */
export function createLeatherBlotterTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [cCol, ctx] = makeCanvas(1024, 640);
  const [cBump, bCtx] = makeCanvas(1024, 640);

  const grad = ctx.createRadialGradient(512, 320, 60, 512, 320, 560);
  grad.addColorStop(0, '#1c3329');
  grad.addColorStop(0.7, '#13241d');
  grad.addColorStop(1, '#0c1713');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 640);

  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 640;
    const a = Math.random() * 0.08;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,245,220,${a * 0.5})` : `rgba(0,0,0,${a * 1.4})`;
    ctx.fillRect(x, y, 2, 2);

    bCtx.fillStyle = Math.random() > 0.5 ? 'rgba(165,165,165,0.28)' : 'rgba(90,90,90,0.28)';
    bCtx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(196, 152, 72, 0.58)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 976, 592);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(34, 34, 956, 572);

  const corners = [
    [34, 34],
    [990, 34],
    [34, 606],
    [990, 606],
  ];
  ctx.fillStyle = 'rgba(196, 152, 72, 0.65)';
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(cCol, 1, 1, true),
    bumpMap: finalizeTexture(cBump, 1, 1, false),
  };
}

/**
 * Monsoon-Damp Bureau Concrete Plaster Wall Texture.
 */
export function createPlasterWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);

  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#1c1d1c');
  grad.addColorStop(0.45, '#292926');
  grad.addColorStop(1, '#181816');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const r = 30 + Math.random() * 110;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tint = Math.random() > 0.5 ? 'rgba(12, 14, 12, 0.14)' : 'rgba(65, 62, 54, 0.08)';
    g.addColorStop(0, tint);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  for (let i = 0; i < 14000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,240,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
  }

  return finalizeTexture(canvas, 2, 1, true);
}

/**
 * ULTRA-HD (1536x2048) Authentic FIR Form IIF-I (CCTNS — BNSS § 173 / BNS 2023).
 * High-contrast dark charcoal ink & bold legal layout — effortlessly readable even without zooming!
 */
export function createFIRDocumentTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1536, 2048);

  // Clean aged warm parchment bond paper (neutral-warm so dark ink has razor contrast)
  const grad = ctx.createLinearGradient(0, 0, 1536, 2048);
  grad.addColorStop(0, '#dfd6c2');
  grad.addColorStop(0.55, '#d6cab0');
  grad.addColorStop(1, '#c8b999');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1536, 2048);

  // Fine organic paper grain & subtle fold crease
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(95,75,50,0.04)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 1536, Math.random() * 2048, 3, 3);
  }
  ctx.strokeStyle = 'rgba(80, 62, 40, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 1018);
  ctx.lineTo(1536, 1034);
  ctx.stroke();

  // Official double legal border
  ctx.strokeStyle = '#181410';
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 56, 1424, 1936);
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, 1392, 1904);

  // Header block
  ctx.fillStyle = '#120f0c';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('MAHARASHTRA STATE POLICE · SPECIAL CRIME BRANCH (CID)', 768, 148);
  ctx.font = 'bold 48px Georgia, serif';
  ctx.fillText('FIRST INFORMATION REPORT — FORM IIF-I', 768, 212);
  ctx.font = 'bold 26px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#2d241c';
  ctx.fillText('(Under Section 173, Bharatiya Nagarik Suraksha Sanhita, 2023)', 768, 260);

  ctx.strokeStyle = '#181410';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(104, 290);
  ctx.lineTo(1432, 290);
  ctx.stroke();

  // High-contrast bold structured FIR fields
  ctx.textAlign = 'left';
  const rows: [string, string][] = [
    ['1. DISTRICT / UNIT :', 'RAIGAD GRP  ->  TRANSFERRED TO CID PUNE'],
    ['2. POLICE STATION  :', 'KARJAT RAILWAY P.S. (CENTRAL RAILWAY)'],
    ['3. FIR NO. / YEAR  :', '0418 / 2026        DATE: 15-JUL-2026'],
    ['4. ACTS & SECTIONS :', 'BNS 2023  §§ 103(1), 238, 61(2)'],
    ['5. OCCURRENCE TIME :', '14-JUL-2026   20:54 HRS — 22:26 HRS'],
    ['6. PLACE OF CRIME  :', 'TRAIN 11301-S MONSOON EXP · COACH H1'],
    ['   COMPARTMENT     :', 'CARRIAGE NO. 4, COUPE F (BERTHS 19–20)'],
    ['7. DECEASED        :', 'DR. VIKRAMADITYA DESHMUKH (MALE / 54)'],
    ['   DESIGNATION     :', 'CHIEF COMPLIANCE OFFICER, VAYUGEN PHARMA'],
    ['8. GD ENTRY REF.   :', 'GD-094 / 22:41 HRS (LONAVALA GRP)'],
  ];

  let y = 362;
  for (const [label, val] of rows) {
    ctx.font = 'bold 28px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#362c22';
    ctx.fillText(label, 110, y);
    ctx.font = 'bold 30px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#0c0a08';
    ctx.fillText(val, 495, y);
    y += 66;
  }

  ctx.strokeStyle = '#181410';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(104, y + 6);
  ctx.lineTo(1432, y + 6);
  ctx.stroke();

  // Brief Facts (large, bold, zero-squint print typography)
  y += 68;
  ctx.font = 'bold 32px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#120f0c';
  ctx.fillText('10. BRIEF FACTS OF THE INCIDENT (PRELIMINARY):', 110, y);
  y += 58;

  ctx.font = '600 29px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#100d0a';
  const lines = [
    'During red-alert monsoon halt near Monkey Hill (MHLC),',
    'Train 11301-S halted 28 mins (21:34–22:02) for boulder',
    'clearance. Upon reaching Lonavala (22:26), Coach H1',
    'Attendant Suresh Pawar reported Coupe F bolted from',
    'INSIDE. Door opened via TTE emergency T-key. Deceased',
    'found slumped by window. Wristwatch shattered at 22:11.',
    'Leather briefcase swapped with blank A4 paper reams.',
    'Sealed dossier & seized handset escalated to CID Desk.',
  ];
  for (const line of lines) {
    ctx.fillText(line, 114, y);
    y += 50;
  }

  // Bold Red Ink Rubber Stamp ("CONFIDENTIAL / CID")
  ctx.save();
  ctx.translate(1095, 1615);
  ctx.rotate(-0.2);
  ctx.strokeStyle = 'rgba(168, 22, 22, 0.88)';
  ctx.lineWidth = 9;
  ctx.strokeRect(-245, -76, 490, 152);
  ctx.lineWidth = 3;
  ctx.strokeRect(-230, -62, 460, 124);
  ctx.fillStyle = 'rgba(168, 22, 22, 0.90)';
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "IBM Plex Mono", monospace';
  ctx.fillText('CONFIDENTIAL', 0, -4);
  ctx.font = 'bold 24px "IBM Plex Mono", monospace';
  ctx.fillText('CID SPECIAL CRIME BRANCH', 0, 38);
  ctx.restore();

  // Subtle veteran chai/coffee ring stain on bottom-left corner
  ctx.strokeStyle = 'rgba(92, 54, 24, 0.25)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(285, 1730, 102, 0, Math.PI * 2);
  ctx.stroke();

  // Signature footer
  ctx.fillStyle = '#181410';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "IBM Plex Mono", monospace';
  ctx.fillText('ROAC — Read Over & Acknowledged', 114, 1848);
  ctx.fillText('DISPATCHED TO: HON. JMFC PUNE (SEALED)', 114, 1900);

  return finalizeTexture(canvas, 1, 1, true, true);
}

/**
 * High-res Manila Folder Cover Texture (`CASE 0418/2026 — CARRIAGE NO. 4`).
 */
export function createManilaFolderTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1280);
  ctx.fillStyle = '#b9935b';
  ctx.fillRect(0, 0, 1024, 1280);

  for (let i = 0; i < 8000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(80,55,25,0.06)' : 'rgba(255,235,195,0.06)';
    ctx.fillRect(Math.random() * 1024, Math.random() * 1280, 3, 3);
  }

  ctx.strokeStyle = '#24180c';
  ctx.lineWidth = 6;
  ctx.strokeRect(72, 110, 880, 340);

  ctx.fillStyle = '#1c1208';
  ctx.font = 'bold 38px "IBM Plex Mono", monospace';
  ctx.fillText('MAHARASHTRA CID — BUREAU FILE', 110, 196);
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText('CARRIAGE NO. 4', 110, 292);
  ctx.font = 'bold 36px "IBM Plex Mono", monospace';
  ctx.fillText('THE MONSOON EXPRESS', 110, 356);
  ctx.font = 'bold 28px "IBM Plex Mono", monospace';
  ctx.fillText('REF: CID-MH-2026-0418  [INSPECTOR]', 110, 414);

  ctx.save();
  ctx.translate(620, 820);
  ctx.rotate(-0.18);
  ctx.strokeStyle = 'rgba(158, 22, 20, 0.8)';
  ctx.lineWidth = 10;
  ctx.strokeRect(-250, -68, 500, 136);
  ctx.fillStyle = 'rgba(158, 22, 20, 0.85)';
  ctx.textAlign = 'center';
  ctx.font = 'bold 48px "IBM Plex Mono", monospace';
  ctx.fillText('ACTIVE HOMICIDE', 0, 16);
  ctx.restore();

  return finalizeTexture(canvas, 1, 1, true, true);
}

/**
 * ULTRA-HD (2048x1280) Interactive Corkboard Texture — Bold Documentary Polaroids,
 * High-Contrast Bhor Ghat Route Map, Bold Sticky Notes & Crimson String Connections!
 */
export function createCorkboardTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const [canvas, ctx] = makeCanvas(2048, 1280);
  const [cBump, bCtx] = makeCanvas(1024, 640);

  ctx.fillStyle = '#6b4728';
  ctx.fillRect(0, 0, 2048, 1280);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 1024, 640);

  // Rich organic cork texture
  for (let i = 0; i < 36000; i++) {
    const x = Math.random() * 2048;
    const y = Math.random() * 1280;
    const w = 3 + Math.random() * 7;
    const h = 3 + Math.random() * 6;
    const shade = Math.random();
    if (shade < 0.33) ctx.fillStyle = 'rgba(38, 20, 10, 0.36)';
    else if (shade < 0.66) ctx.fillStyle = 'rgba(142, 98, 55, 0.32)';
    else ctx.fillStyle = 'rgba(188, 136, 82, 0.24)';
    ctx.fillRect(x, y, w, h);

    if (i < 16000) {
      bCtx.fillStyle = shade < 0.5 ? 'rgba(45,45,45,0.35)' : 'rgba(205,205,205,0.35)';
      bCtx.fillRect(x * 0.5, y * 0.5, w * 0.5, h * 0.5);
    }
  }

  const vig = ctx.createRadialGradient(1024, 640, 380, 1024, 640, 1180);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(12,6,3,0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 2048, 1280);

  // =========================================================================
  // CENTERPIECE: LARGE HIGH-CONTRAST BHOR GHAT RAILWAY & EXPRESSWAY MAP
  // =========================================================================
  ctx.save();
  ctx.translate(1024, 636);
  ctx.rotate(-0.015);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(-355, -245, 725, 505);
  ctx.fillStyle = '#e4d9be';
  ctx.fillRect(-365, -255, 730, 510);
  ctx.strokeStyle = '#2d2318';
  ctx.lineWidth = 4;
  ctx.strokeRect(-344, -234, 688, 468);

  // Subtle topo contour lines
  ctx.strokeStyle = 'rgba(130, 108, 76, 0.26)';
  ctx.lineWidth = 2;
  for (let r = 90; r <= 320; r += 65) {
    ctx.beginPath();
    ctx.ellipse(-20, 10, r * 1.4, r * 0.62, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Bold Map Title Header
  ctx.fillStyle = '#14100c';
  ctx.font = 'bold 26px "IBM Plex Mono", monospace';
  ctx.fillText('CENTRAL RAILWAY · BHOR GHAT SECTION', -316, -188);
  ctx.font = 'bold 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#5e221b';
  ctx.fillText('TRAIN 11301-S MONSOON EXP  vs.  MUMBAI-PUNE EXPWY', -316, -156);

  // Railway Line (Bold Crimson)
  ctx.strokeStyle = '#a8201a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-290, 130);
  ctx.bezierCurveTo(-130, 96, -20, -70, 92, -55);
  ctx.bezierCurveTo(190, -40, 230, -108, 295, -125);
  ctx.stroke();

  // Parallel Mumbai-Pune Expressway (Bold Navy Dashed)
  ctx.strokeStyle = '#1c4d7a';
  ctx.setLineDash([14, 10]);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-285, 175);
  ctx.bezierCurveTo(-80, 160, 75, 45, 290, -68);
  ctx.stroke();
  ctx.setLineDash([]);

  // Clear Bold Station Markers with White Backing Pills for Instant Readability
  const stops: [number, number, string, string][] = [
    [-280, 128, 'KARJAT (20:54)', '#a8201a'],
    [-35, 6, 'TUNNEL #9 (21:19)', '#a8201a'],
    [88, -56, 'MONKEY HILL (21:34)', '#c41e18'],
    [265, -120, 'LONAVALA (22:26)', '#a8201a'],
    [95, 76, 'KHALAPUR TOLL (22:19)', '#1c4d7a'],
  ];

  ctx.font = 'bold 20px "IBM Plex Mono", monospace';
  for (const [sx, sy, label, col] of stops) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5eedc';
    ctx.lineWidth = 3;
    ctx.stroke();

    const tw = ctx.measureText(label).width;
    const lx = sx - tw * 0.5;
    const ly = sy + 20;
    ctx.fillStyle = 'rgba(240, 232, 210, 0.92)';
    ctx.fillRect(lx - 6, ly - 16, tw + 12, 26);
    ctx.fillStyle = '#120e0a';
    ctx.fillText(label, lx, ly + 4);
  }
  ctx.restore();

  const mapTex = finalizeTexture(canvas, 1, 1, true, true);
  const bumpTex = finalizeTexture(cBump, 1, 1, false);

  const loaded: Record<string, HTMLImageElement> = {};
  const polaroidSpecs: {
    x: number;
    y: number;
    rot: number;
    title: string;
    sub: string;
    scene: 'victim' | 'karjat' | 'coach' | 'fire' | 'culvert';
  }[] = [
    { x: 325, y: 315, rot: -0.055, title: 'VICTIM: V. DESHMUKH', sub: 'COUPE F · WATCH @ 22:11?', scene: 'victim' },
    { x: 335, y: 925, rot: 0.045, title: 'KARJAT PF-2 CANDID', sub: 'GLASS REFLECTION @ 20:57', scene: 'karjat' },
    { x: 1715, y: 310, rot: 0.05, title: 'COACH H1 SCHEMATIC', sub: '15 OCCUPANTS · T-KEY CAM', scene: 'coach' },
    { x: 1705, y: 915, rot: -0.045, title: '2004 BHIWANDI FIRE', sub: 'DECCAN MIRROR · 19 NOV', scene: 'fire' },
    { x: 1024, y: 1058, rot: 0.025, title: 'MONKEY HILL CULVERT', sub: '21:58 DROP · MH-12-TR-4489', scene: 'culvert' },
  ];

  const drawBoardCardsAndStrings = () => {
    for (const c of polaroidSpecs) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.fillRect(-182, -206, 378, 424);
      ctx.fillStyle = '#e7dec9';
      ctx.fillRect(-190, -214, 380, 428);

      ctx.save();
      ctx.beginPath();
      ctx.rect(-166, -190, 332, 286);
      ctx.clip();

      if (c.scene === 'coach') {
        ctx.fillStyle = '#0d1b2a';
        ctx.fillRect(-166, -190, 332, 286);
        ctx.strokeStyle = 'rgba(148, 197, 248, 0.14)';
        ctx.lineWidth = 1;
        for (let gx = -166; gx < 166; gx += 24) {
          ctx.beginPath();
          ctx.moveTo(gx, -190);
          ctx.lineTo(gx, 96);
          ctx.stroke();
        }
        for (let gy = -190; gy < 96; gy += 24) {
          ctx.beginPath();
          ctx.moveTo(-166, gy);
          ctx.lineTo(166, gy);
          ctx.stroke();
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 20px "IBM Plex Mono", monospace';
        ctx.fillText('DRG NO. CR-LHB-LWGFAC-H1', -146, -148);

        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 3;
        ctx.strokeRect(-148, -88, 296, 114);
        ctx.beginPath();
        ctx.moveTo(-148, -6);
        ctx.lineTo(148, -6);
        ctx.stroke();

        const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        for (let k = 0; k < 8; k++) {
          const bx = -148 + k * 37;
          if (k > 0) {
            ctx.beginPath();
            ctx.moveTo(bx, -88);
            ctx.lineTo(bx, -6);
            ctx.stroke();
          }
          if (labels[k] === 'F') {
            ctx.fillStyle = 'rgba(220, 38, 38, 0.56)';
            ctx.fillRect(bx + 2, -86, 33, 78);
          } else if (labels[k] === 'E') {
            ctx.fillStyle = 'rgba(217, 119, 6, 0.30)';
            ctx.fillRect(bx + 2, -86, 33, 78);
          }
          ctx.fillStyle = labels[k] === 'F' ? '#ffffff' : '#bae3ff';
          ctx.font = 'bold 22px "IBM Plex Mono", monospace';
          ctx.fillText(labels[k], bx + 11, -40);
        }
        ctx.fillStyle = '#fca5a5';
        ctx.font = 'bold 19px "IBM Plex Mono", monospace';
        ctx.fillText('COUPÉ F (19-20) · T-KEY CAM', -146, 62);
      } else {
        const key =
          c.scene === 'fire'
            ? '/evidence/thumb/polaroid_2004_fire.webp'
            : c.scene === 'culvert'
            ? '/evidence/thumb/e13_monkey_hill_night.webp'
            : '/evidence/thumb/e07_karjat_polaroid.webp';
        const img = loaded[key];
        if (img && img.complete && img.naturalWidth > 0) {
          if (c.scene === 'victim') {
            // Tight photographic close-up crop onto Coupé F window & wristwatch
            ctx.filter = 'contrast(118%) saturate(60%) brightness(90%)';
            ctx.drawImage(
              img,
              img.naturalWidth * 0.52,
              img.naturalHeight * 0.2,
              img.naturalWidth * 0.34,
              img.naturalHeight * 0.56,
              -166,
              -190,
              332,
              286
            );
            ctx.filter = 'none';
          } else {
            ctx.drawImage(img, -166, -190, 332, 286);
          }
        } else {
          ctx.fillStyle = '#12151b';
          ctx.fillRect(-166, -190, 332, 286);
        }

        // Subtle photographic vignette
        const pv = ctx.createRadialGradient(0, -47, 70, 0, -47, 220);
        pv.addColorStop(0, 'rgba(0,0,0,0)');
        pv.addColorStop(1, 'rgba(0,0,0,0.42)');
        ctx.fillStyle = pv;
        ctx.fillRect(-166, -190, 332, 286);
      }
      ctx.restore();

      ctx.fillStyle = '#14100c';
      ctx.font = 'bold 23px "IBM Plex Mono", monospace';
      ctx.fillText(c.title, -166, 140);
      ctx.font = 'bold 18px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#4f3e2e';
      ctx.fillText(c.sub, -166, 178);
      ctx.restore();
    }

    // Yellow Sticky Notes
    const stickies = [
      { x: 678, y: 245, rot: 0.045, text1: 'WHY BOLTED', text2: 'FROM INSIDE?!' },
      { x: 1385, y: 985, rot: -0.06, text1: 'ZERO TOXIN', text2: 'IN MASALA CHAI' },
    ];
    for (const s of stickies) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(-102, -94, 214, 198);
      ctx.fillStyle = '#ebd062';
      ctx.fillRect(-108, -100, 216, 200);
      ctx.fillStyle = '#1a130b';
      ctx.font = 'bold 24px "IBM Plex Mono", monospace';
      ctx.fillText(s.text1, -88, -12);
      ctx.fillText(s.text2, -88, 28);
      ctx.restore();
    }

    // Crimson Investigation Yarn Strings
    const strings: [number, number, number, number][] = [
      [325, 128, 1024, 420],
      [335, 742, 1024, 636],
      [1715, 128, 1024, 420],
      [1705, 735, 1024, 636],
      [1024, 872, 1024, 636],
      [678, 168, 1024, 420],
    ];
    ctx.strokeStyle = 'rgba(186, 26, 22, 0.90)';
    ctx.lineWidth = 5;
    for (const [x1, y1, x2, y2] of strings) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5 + 32;
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();
    }

    // Glossy Crimson Pushpins
    const pins = [
      [325, 128],
      [335, 742],
      [1715, 128],
      [1705, 735],
      [1024, 872],
      [1024, 420],
      [678, 168],
      [1385, 908],
    ];
    for (const [px, py] of pins) {
      ctx.fillStyle = '#c4221d';
      ctx.beginPath();
      ctx.arc(px, py, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8b9ae';
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawBoardCardsAndStrings();

  if (typeof Image !== 'undefined') {
    const assetUrls = [
      '/evidence/thumb/e07_karjat_polaroid.webp',
      '/evidence/thumb/polaroid_2004_fire.webp',
      '/evidence/thumb/e13_monkey_hill_night.webp',
    ];
    for (const url of assetUrls) {
      void loadEvidenceImage(url).then((img) => {
        loaded[url] = img;
        drawBoardCardsAndStrings();
        mapTex.needsUpdate = true;
      }).catch(() => undefined);
    }
  }

  return {
    map: mapTex,
    bumpMap: bumpTex,
  };
}

/**
 * ULTRA-HD (1536x1152) Maharashtra State CID CCTNS Intranet Terminal Screen.
 */
export function createTerminalScreenTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1536, 1152);

  ctx.fillStyle = '#0e1218';
  ctx.fillRect(0, 0, 1536, 1152);

  const g = ctx.createRadialGradient(768, 576, 80, 768, 576, 840);
  g.addColorStop(0, 'rgba(30, 41, 59, 0.35)');
  g.addColorStop(1, 'rgba(5, 7, 11, 0.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1536, 1152);

  // Official Slate & Gold Maharashtra Police Header Bar
  ctx.fillStyle = '#161c26';
  ctx.fillRect(48, 48, 1440, 108);
  ctx.strokeStyle = 'rgba(217, 158, 56, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 1440, 108);

  // CID Gold Emblem Pill
  ctx.fillStyle = 'rgba(217, 119, 6, 0.22)';
  ctx.fillRect(78, 72, 92, 60);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
  ctx.strokeRect(78, 72, 92, 60);
  ctx.fillStyle = '#fcd34d';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('CID', 95, 113);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 32px "IBM Plex Mono", monospace';
  ctx.fillText('MAHARASHTRA STATE CID · CCTNS INTRANET v4.2', 194, 98);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 21px "IBM Plex Mono", monospace';
  ctx.fillText('PUNE SPECIAL CRIME BRANCH · DOCKET FIR 0418/2026', 194, 134);

  ctx.font = 'bold 29px "IBM Plex Mono", monospace';
  const rows = [
    'ACTIVE CASE    : CARRIAGE NO. 4 — 11301-S MONSOON EXPRESS',
    'SECTIONS       : BNS §§ 103(1), 238, 61(2) · BNSS § 173',
    'CLEARANCE      : SPECIAL CRIME OFFICER TIER-II',
    '--------------------------------------------------------',
    'AUTHORIZED DATABASES & RECORDS:',
    '  [01] BOMBAY & DECCAN PRESS MICROFILM ARCHIVE (1995-2026)',
    '  [02] PARIVAHAN VAHAN 4.0 RC & NHAI FASTAG GATEWAY',
    '  [03] MCA CORPORATE REGISTRY & BHULEKH 7/12 EXTRACTS',
    '  [04] CENTRAL RAILWAY SECURITY DVR & BLOCK LOGS',
    '  [05] CACHED SOCIAL MIRROR & THERMAL SEAL PRINTER',
    '  [06] JUDICIAL WARRANT & SASSOON FSL RUSH DESK',
    '--------------------------------------------------------',
    'QUOTA  : 3 MAGISTRATE SUBPOENAS · 2 FSL RUSH · 2 INFORMANTS',
    'ALERT  : BHOR GHAT MONSOON RED ALERT · ARJUN THREAD LIVE',
    '> CLICK WORKSTATION TO ACCESS CASE RECORDS _',
  ];

  let y = 228;
  for (const r of rows) {
    if (r.startsWith('ALERT')) ctx.fillStyle = '#fbbf24';
    else if (r.startsWith('>')) ctx.fillStyle = '#7dd3fc';
    else if (r.startsWith('AUTHORIZED') || r.startsWith('QUOTA')) ctx.fillStyle = '#fde68a';
    else ctx.fillStyle = '#cbd5e1';
    ctx.fillText(r, 76, y);
    y += 56;
  }

  return finalizeTexture(canvas, 1, 1, true, true);
}

/**
 * ULTRA-HD (1024x2048) Modern Seized Smartphone Lockscreen (Dr. V. Deshmukh).
 */
export function createSmartphoneScreenTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 2048);

  const grad = ctx.createLinearGradient(0, 0, 1024, 2048);
  grad.addColorStop(0, '#091220');
  grad.addColorStop(0.5, '#11243a');
  grad.addColorStop(1, '#070b14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 2048);

  // Top status bar
  ctx.fillStyle = '#d6e3f0';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('NO SERVICE', 68, 92);
  ctx.textAlign = 'right';
  ctx.fillText('18%  BAT', 956, 92);

  // Lock Header & Time
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a4c2e0';
  ctx.font = 'bold 42px "IBM Plex Mono", monospace';
  ctx.fillText('LOCKED · EVIDENCE #E-14', 512, 248);

  ctx.fillStyle = '#f2f7fc';
  ctx.font = '700 228px sans-serif';
  ctx.fillText('22:26', 512, 500);
  ctx.font = '600 50px sans-serif';
  ctx.fillStyle = '#b4cbe3';
  ctx.fillText('Tuesday, 14 July 2026', 512, 594);

  // High-Contrast Notification Cards
  const notifs = [
    { app: 'MISSED CALLS (3)', msg: 'Justice R. K. Patwardhan · 22:08', accent: '#ff6b6b' },
    { app: 'MEDICATION ALARM', msg: 'Daily Cardiac Beta-Blocker · 21:15', accent: '#ffc048' },
    { app: 'ENCRYPTED SIGNAL', msg: '1 New Message — Hidden Content', accent: '#48dbfb' },
  ];
  let ny = 735;
  for (const n of notifs) {
    ctx.fillStyle = 'rgba(18, 30, 48, 0.92)';
    ctx.beginPath();
    ctx.roundRect(62, ny, 900, 236, 40);
    ctx.fill();
    ctx.strokeStyle = 'rgba(158, 192, 228, 0.32)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = n.accent;
    ctx.textAlign = 'left';
    ctx.font = 'bold 36px "IBM Plex Mono", monospace';
    ctx.fillText(n.app, 112, ny + 82);

    ctx.fillStyle = '#f0f6fc';
    ctx.font = '600 42px sans-serif';
    ctx.fillText(n.msg, 112, ny + 164);
    ny += 274;
  }

  // PIN prompt
  ctx.textAlign = 'center';
  ctx.fillStyle = '#b4cbe3';
  ctx.font = 'bold 40px "IBM Plex Mono", monospace';
  ctx.fillText('ENTER 6-DIGIT PASSCODE', 512, 1715);
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = '#e2edf7';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(272 + i * 96, 1824, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1, true, true);
}

/**
 * Vintage Analog Bureau Wall Clock Dial.
 */
export function createWallClockTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#dfd3b6';
  ctx.fillRect(0, 0, 512, 512);

  const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  g.addColorStop(0, '#eee4cc');
  g.addColorStop(0.82, '#d5c59f');
  g.addColorStop(1, '#9b8760');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(256, 256, 252, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#241e18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 232, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 196 : 212;
    const r2 = 226;
    ctx.strokeStyle = '#1d1814';
    ctx.lineWidth = isHour ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2);
    ctx.stroke();
  }

  ctx.fillStyle = '#1a1510';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(h), 256 + Math.cos(a) * 162, 256 + Math.sin(a) * 162);
  }

  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#4a3d2f';
  ctx.fillText('CID BUREAU · IST', 256, 178);
  ctx.font = '12px monospace';
  ctx.fillText('BOMBAY / PUNE', 256, 344);

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * Vintage Bureau Corner TV Breaking News Screen.
 */
export function createBureauTVTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#0c1522';
  ctx.fillRect(0, 0, 512, 384);

  const g = ctx.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, '#122236');
  g.addColorStop(1, '#08101a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 300);

  ctx.fillStyle = '#1a2c42';
  ctx.fillRect(40, 140, 430, 82);
  ctx.fillStyle = '#f0a642';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(68 + i * 64, 162, 40, 24);
  }

  ctx.fillStyle = '#c62828';
  ctx.fillRect(24, 24, 92, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('● LIVE', 36, 44);

  ctx.fillStyle = 'rgba(10,16,24,0.8)';
  ctx.fillRect(128, 24, 240, 30);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '14px monospace';
  ctx.fillText('DECCAN 24x7 · BHOR GHAT', 140, 44);

  ctx.fillStyle = '#a81c1c';
  ctx.fillRect(0, 294, 512, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('BREAKING: VAYUGEN EXECUTIVE DEAD ON MONSOON EXP', 16, 317);

  ctx.fillStyle = '#111824';
  ctx.fillRect(0, 328, 512, 56);
  ctx.fillStyle = '#f5d07a';
  ctx.font = '15px monospace';
  ctx.fillText('MONKEY HILL HALT UNDER SCRUTINY · CID TAKES OVER', 16, 360);

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 0; y < 384; y += 4) {
    ctx.fillRect(0, y, 512, 1.5);
  }

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * Framed Newspaper Front Page on the Office Wall.
 */
export function createFramedNewspaperTexture(headline: string, subhead: string, date: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);
  ctx.fillStyle = '#d9cfb8';
  ctx.fillRect(0, 0, 512, 640);

  ctx.fillStyle = '#1a1714';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('THE DECCAN MIRROR', 256, 62);
  ctx.fillRect(36, 78, 440, 3);
  ctx.font = '13px monospace';
  ctx.fillText(date, 256, 100);
  ctx.fillRect(36, 112, 440, 1.5);

  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText(headline, 256, 162);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#3d332a';
  ctx.fillText(subhead, 256, 198);

  ctx.fillStyle = '#2d2925';
  ctx.fillRect(46, 224, 420, 180);
  ctx.fillStyle = '#52493f';
  ctx.fillRect(62, 240, 388, 148);

  ctx.fillStyle = '#4a433b';
  for (let col = 0; col < 3; col++) {
    const cx = 46 + col * 146;
    for (let row = 0; row < 12; row++) {
      ctx.fillRect(cx, 428 + row * 14, 128 - (row % 3) * 14, 5);
    }
  }

  return finalizeTexture(canvas, 1, 1, true);
}
