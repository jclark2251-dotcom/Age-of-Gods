import type { CharacterSpriteId } from './types';

export interface DrawOptions {
  x: number;
  y: number;
  scale?: number;
  facing?: 1 | -1;
  time?: number;
  swing?: number; // 0..1 attack swing progress
  moving?: boolean;
  hitFlash?: number; // 0..1
  alpha?: number;
  stunned?: boolean;
}

const INK = '#12161f';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBolt(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, glow = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 14;
  }
  // Outer bright electric gold-white jagged spear-bolt
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(2, -30);
  ctx.lineTo(-9, -4);
  ctx.lineTo(0, -2);
  ctx.lineTo(-6, 28);
  ctx.lineTo(10, -6);
  ctx.lineTo(1, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // White-hot inner core
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(1, -22);
  ctx.lineTo(-4, -5);
  ctx.lineTo(1, -4);
  ctx.lineTo(-2, 16);
  ctx.lineTo(5, -7);
  ctx.lineTo(0, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

interface HumanoidSpec {
  skin: string;
  skinShade: string;
  hair: string;
  hairHighlight?: string;
  beard?: string;
  eyeColor?: string;
  eyeGlow?: boolean;
  tunic: string;
  armor?: string;
  armorTrim?: string;
  armorEmblem?: 'eagle' | 'owl' | 'ram' | 'lion' | 'scale' | 'skull';
  skirt?: string;
  sash?: string;
  cape?: string;
  capeTrim?: string;
  belt?: string;
  claspColor?: string;
  shoulderPelt?: 'lion' | 'fleece';
  quiver?: boolean;
  wings?: 'dark' | 'feathered';
  crown?:
    | 'gold'
    | 'diadem'
    | 'helm'
    | 'horned'
    | 'laurel'
    | 'laurel_gold'
    | 'winged'
    | 'corinthian_red'
    | 'corinthian_blue'
    | 'lion_hood'
    | 'hades_crown'
    | 'coral_crown'
    | 'peacock_polos'
    | 'cronus_crown';
  weapon?:
    | 'staff_lightning'
    | 'staff'
    | 'bolt'
    | 'trident'
    | 'bident'
    | 'sickle'
    | 'harpe'
    | 'club'
    | 'sword'
    | 'spear'
    | 'sceptre'
    | 'lotus_sceptre'
    | 'hammer'
    | 'flame'
    | 'boulder'
    | 'earth_orb'
    | 'none';
  shield?: 'mirror' | 'bronze' | 'golden_argo' | 'dark' | 'gorgon' | 'none';
  offhand?: 'ariadne_thread' | 'none';
  bracers?: string;
  pauldrons?: string;
  longHair?: boolean;
  bulky?: boolean;
  tall?: boolean;
  female?: boolean;
  starry?: boolean;
  serpentLower?: string;
  serpentHair?: boolean;
  crossStrap?: boolean;
}

// Color palettes & iconic silhouettes matched directly to Codex illustrated portraits & boss splashes.
const HUMANOIDS: Partial<Record<CharacterSpriteId, HumanoidSpec>> = {
  young_zeus: {
    skin: '#e5b892',
    skinShade: '#bf8f69',
    hair: '#3a2315',
    hairHighlight: '#5c3b25',
    eyeColor: '#fde047',
    eyeGlow: true,
    tunic: '#f2ead9',
    sash: '#1f5e39',
    belt: '#6b4222',
    claspColor: '#d4a34a',
    bracers: '#b38b46',
    weapon: 'staff_lightning',
  },
  storm_zeus: {
    skin: '#e0b08a',
    skinShade: '#b88660',
    hair: '#475569',
    hairHighlight: '#94a3b8',
    beard: '#334155',
    eyeColor: '#fef08a',
    eyeGlow: true,
    tunic: '#1e3a5f',
    armor: '#2c4a6e',
    armorTrim: '#e5b23c',
    armorEmblem: 'eagle',
    skirt: '#1e3a5f',
    cape: '#991b1b',
    capeTrim: '#e5b23c',
    belt: '#e5b23c',
    claspColor: '#e5b23c',
    pauldrons: '#d4a34a',
    bracers: '#7c5332',
    crown: 'laurel_gold',
    weapon: 'bolt',
    longHair: true,
    bulky: true,
  },
  king_zeus: {
    skin: '#e2b48e',
    skinShade: '#ba8962',
    hair: '#475569',
    hairHighlight: '#cbd5e1',
    beard: '#334155',
    eyeColor: '#fef9c3',
    eyeGlow: true,
    tunic: '#1e3a5f',
    armor: '#274469',
    armorTrim: '#facc15',
    armorEmblem: 'eagle',
    skirt: '#1e3a5f',
    cape: '#991b1b',
    capeTrim: '#facc15',
    belt: '#f59e0b',
    claspColor: '#facc15',
    pauldrons: '#eab308',
    bracers: '#784c28',
    crown: 'laurel_gold',
    weapon: 'bolt',
    longHair: true,
    bulky: true,
  },
  perseus: {
    skin: '#e3b896',
    skinShade: '#b88a68',
    hair: '#2d1c13',
    eyeColor: '#1e293b',
    tunic: '#1d4ed8',
    armor: '#c99846',
    armorTrim: '#fde68a',
    sash: '#1e40af',
    skirt: '#1e3a8a',
    cape: '#9f1239',
    capeTrim: '#7f1d1d',
    belt: '#b48332',
    claspColor: '#c99846',
    bracers: '#855834',
    crown: 'corinthian_red',
    weapon: 'harpe',
    shield: 'mirror',
  },
  hercules: {
    skin: '#d99e72',
    skinShade: '#b0764e',
    hair: '#452817',
    beard: '#3b2112',
    eyeColor: '#1e293b',
    tunic: '#d6c7b2',
    cape: '#b5843c',
    belt: '#7c3f1c',
    bracers: '#7c4a26',
    shoulderPelt: 'lion',
    crown: 'lion_hood',
    weapon: 'club',
    bulky: true,
    crossStrap: true,
  },
  theseus: {
    skin: '#e5b892',
    skinShade: '#bf8f6a',
    hair: '#322014',
    eyeColor: '#1e3a8a',
    tunic: '#1d4ed8',
    armor: '#1e40af',
    armorTrim: '#e5b23c',
    armorEmblem: 'owl',
    skirt: '#5c4028',
    cape: '#f8fafc',
    capeTrim: '#eab308',
    belt: '#d4a34a',
    claspColor: '#facc15',
    bracers: '#c99846',
    crown: 'corinthian_blue',
    weapon: 'sword',
    offhand: 'ariadne_thread',
  },
  odysseus: {
    skin: '#d8a67e',
    skinShade: '#ad7a53',
    hair: '#3f3f46',
    hairHighlight: '#9ca3af',
    beard: '#3f3f46',
    eyeColor: '#334155',
    tunic: '#2a6f7c',
    armor: '#4b5563',
    armorTrim: '#9ca3af',
    armorEmblem: 'lion',
    skirt: '#336570',
    cape: '#9a3412',
    capeTrim: '#d97706',
    belt: '#5c3a21',
    claspColor: '#facc15',
    bracers: '#5c3a21',
    quiver: true,
    weapon: 'spear',
  },
  jason: {
    skin: '#e5b894',
    skinShade: '#bf8f6a',
    hair: '#c99238',
    hairHighlight: '#fde68a',
    eyeColor: '#334155',
    tunic: '#7f1d1d',
    armor: '#ebe4d6',
    armorTrim: '#eab308',
    skirt: '#5c3a21',
    cape: '#b91c1c',
    capeTrim: '#facc15',
    belt: '#d4a34a',
    claspColor: '#fde047',
    shoulderPelt: 'fleece',
    bracers: '#d4a34a',
    crown: 'laurel_gold',
    weapon: 'spear',
    shield: 'golden_argo',
  },
  gaia: {
    skin: '#e4c2a4',
    skinShade: '#bf9b7b',
    hair: '#8a4424',
    hairHighlight: '#b86238',
    eyeColor: '#3f6212',
    tunic: '#758237',
    sash: '#15803d',
    cape: '#4d6b2b',
    capeTrim: '#eab308',
    belt: '#c99846',
    claspColor: '#10b981',
    crown: 'laurel',
    weapon: 'earth_orb',
    longHair: true,
    female: true,
  },
  uranus: {
    skin: '#2e3f6e',
    skinShade: '#1c294a',
    hair: '#cbd5e1',
    beard: '#cbd5e1',
    eyeColor: '#fef08a',
    eyeGlow: true,
    tunic: '#172554',
    cape: '#0f172a',
    capeTrim: '#93c5fd',
    crown: 'gold',
    longHair: true,
    starry: true,
    tall: true,
  },
  cronus: {
    skin: '#9ca3af',
    skinShade: '#6b7280',
    hair: '#cbd5e1',
    hairHighlight: '#f1f5f9',
    beard: '#cbd5e1',
    eyeColor: '#fbbf24',
    eyeGlow: true,
    tunic: '#3b2416',
    armor: '#7a5230',
    armorTrim: '#b07b48',
    skirt: '#4a311c',
    cape: '#451212',
    pauldrons: '#6e4726',
    crown: 'cronus_crown',
    bracers: '#6e4726',
    weapon: 'sickle',
    bulky: true,
    tall: true,
  },
  rhea: {
    skin: '#e8bc96',
    skinShade: '#c2936c',
    hair: '#4a3222',
    eyeColor: '#1e293b',
    tunic: '#9c7d54',
    sash: '#d4a359',
    cape: '#5c4033',
    capeTrim: '#eab308',
    crown: 'diadem',
    longHair: true,
    female: true,
  },
  atlas: {
    skin: '#b88664',
    skinShade: '#8c6042',
    hair: '#3b2618',
    beard: '#3b2618',
    eyeColor: '#f8fafc',
    tunic: '#475569',
    armor: '#64748b',
    armorTrim: '#94a3b8',
    skirt: '#334155',
    bracers: '#475569',
    weapon: 'boulder',
    bulky: true,
    tall: true,
  },
  poseidon: {
    skin: '#d9ae8a',
    skinShade: '#b0825d',
    hair: '#2a3942',
    hairHighlight: '#64748b',
    beard: '#2a3942',
    eyeColor: '#5eead4',
    eyeGlow: true,
    tunic: '#0f766e',
    armor: '#14847a',
    armorTrim: '#d4a34a',
    armorEmblem: 'scale',
    sash: '#5eead4',
    cape: '#115e59',
    capeTrim: '#5eead4',
    claspColor: '#99f6e4',
    pauldrons: '#0d9488',
    crown: 'coral_crown',
    bracers: '#d4a34a',
    weapon: 'trident',
    longHair: true,
    bulky: true,
  },
  hades: {
    skin: '#b8b2bd',
    skinShade: '#8a8291',
    hair: '#18181b',
    hairHighlight: '#52525b',
    beard: '#27272a',
    eyeColor: '#facc15',
    eyeGlow: true,
    tunic: '#1e1b24',
    armor: '#2e2938',
    armorTrim: '#d4a34a',
    armorEmblem: 'skull',
    sash: '#581c87',
    cape: '#181421',
    capeTrim: '#d4a34a',
    claspColor: '#cbd5e1',
    bracers: '#1f2937',
    crown: 'hades_crown',
    weapon: 'bident',
    longHair: true,
    tall: true,
  },
  hera: {
    skin: '#e7c5aa',
    skinShade: '#c09c80',
    hair: '#1e1b24',
    hairHighlight: '#4b5563',
    eyeColor: '#facc15',
    eyeGlow: true,
    tunic: '#f3ede0',
    sash: '#581c87',
    cape: '#4c1d95',
    capeTrim: '#e5b23c',
    belt: '#eab308',
    claspColor: '#06b6d4',
    crown: 'peacock_polos',
    weapon: 'lotus_sceptre',
    longHair: true,
    female: true,
  },
  hestia: {
    skin: '#eccab0',
    skinShade: '#c6a084',
    hair: '#5c3a21',
    eyeColor: '#b45309',
    tunic: '#f5efe6',
    cape: '#b91c1c',
    capeTrim: '#eab308',
    belt: '#d97706',
    weapon: 'flame',
    longHair: true,
    female: true,
  },
  demeter: {
    skin: '#ebd0b3',
    skinShade: '#c4a688',
    hair: '#eab308',
    eyeColor: '#4d7c0f',
    tunic: '#65a30d',
    sash: '#fde047',
    cape: '#3f6212',
    capeTrim: '#fde047',
    crown: 'laurel',
    weapon: 'sickle',
    longHair: true,
    female: true,
  },
  metis: {
    skin: '#e5be9b',
    skinShade: '#be9570',
    hair: '#1e3a5f',
    eyeColor: '#38bdf8',
    tunic: '#0284c7',
    sash: '#e0f2fe',
    cape: '#0369a1',
    capeTrim: '#e0f2fe',
    crown: 'diadem',
    longHair: true,
    female: true,
  },
  styx: {
    skin: '#c9d4e0',
    skinShade: '#94a3b8',
    hair: '#0f172a',
    eyeColor: '#38bdf8',
    eyeGlow: true,
    tunic: '#1e293b',
    cape: '#0f172a',
    capeTrim: '#38bdf8',
    sash: '#475569',
    crown: 'diadem',
    longHair: true,
    female: true,
  },
  prometheus: {
    skin: '#dfb08a',
    skinShade: '#b5845e',
    hair: '#452817',
    beard: '#452817',
    eyeColor: '#f59e0b',
    eyeGlow: true,
    tunic: '#92400e',
    cape: '#b45309',
    capeTrim: '#fbbf24',
    weapon: 'flame',
  },
  aegipan: {
    skin: '#d9a47a',
    skinShade: '#b07b51',
    hair: '#4a321f',
    beard: '#4a321f',
    eyeColor: '#facc15',
    tunic: '#3f6212',
    crown: 'horned',
    weapon: 'staff',
  },
  fate: {
    skin: '#e2d7cc',
    skinShade: '#b8aa9d',
    hair: '#cbd5e1',
    eyeColor: '#64748b',
    tunic: '#475569',
    cape: '#334155',
    capeTrim: '#94a3b8',
    female: true,
  },
  cyclops_smith: {
    skin: '#b88260',
    skinShade: '#8c5a3c',
    hair: '#292524',
    beard: '#292524',
    eyeColor: '#facc15',
    eyeGlow: true,
    tunic: '#57534e',
    armor: '#44403c',
    armorTrim: '#d97706',
    weapon: 'hammer',
    bulky: true,
    tall: true,
  },
  hundred_hander: {
    skin: '#9e826b',
    skinShade: '#735a47',
    hair: '#3f3f46',
    eyeColor: '#f8fafc',
    tunic: '#57534e',
    weapon: 'boulder',
    bulky: true,
    tall: true,
  },
  polyphemus: {
    skin: '#b58d72',
    skinShade: '#876249',
    hair: '#292524',
    beard: '#292524',
    eyeColor: '#ef4444',
    eyeGlow: true,
    tunic: '#78350f',
    weapon: 'club',
    bulky: true,
    tall: true,
  },
  curete: {
    skin: '#e4b78f',
    skinShade: '#ba8c65',
    hair: '#3b2618',
    tunic: '#92400e',
    armor: '#c99846',
    armorTrim: '#fde68a',
    skirt: '#7f1d1d',
    crown: 'corinthian_red',
    weapon: 'spear',
    shield: 'bronze',
  },
  titan_scout: {
    skin: '#b8947a',
    skinShade: '#8c6b53',
    hair: '#292524',
    eyeColor: '#f87171',
    eyeGlow: true,
    tunic: '#3f3f46',
    armor: '#52525b',
    armorTrim: '#a1a1aa',
    skirt: '#7f1d1d',
    crown: 'horned',
    weapon: 'spear',
    shield: 'dark',
    bulky: true,
  },
  guard: {
    skin: '#c49d80',
    skinShade: '#967156',
    hair: '#292524',
    eyeColor: '#f87171',
    tunic: '#44403c',
    armor: '#78716c',
    armorTrim: '#d4a34a',
    skirt: '#57534e',
    crown: 'corinthian_red',
    weapon: 'spear',
    shield: 'dark',
  },
  shade: {
    skin: '#475569',
    skinShade: '#1e293b',
    hair: '#0f172a',
    eyeColor: '#c084fc',
    eyeGlow: true,
    tunic: '#1e293b',
    cape: '#090d16',
    capeTrim: '#7e22ce',
    weapon: 'none',
  },
  echidna: {
    skin: '#d9c3a8',
    skinShade: '#ad967a',
    hair: '#1e3a1e',
    eyeColor: '#a3e635',
    eyeGlow: true,
    tunic: '#365314',
    crown: 'diadem',
    longHair: true,
    female: true,
    serpentLower: '#4d7c0f',
  },
  campe: {
    skin: '#8b9d8b',
    skinShade: '#5f735f',
    hair: '#1e293b',
    eyeColor: '#4ade80',
    eyeGlow: true,
    tunic: '#14532d',
    crown: 'horned',
    wings: 'dark',
    longHair: true,
    female: true,
    serpentLower: '#15803d',
  },
  medusa: {
    skin: '#a9c79b',
    skinShade: '#769469',
    hair: '#16a34a',
    eyeColor: '#5eead4',
    eyeGlow: true,
    tunic: '#3f4a33',
    armor: '#8b6136',
    armorTrim: '#d4a34a',
    skirt: '#293022',
    belt: '#8b6136',
    wings: 'feathered',
    bracers: '#8b6136',
    crown: 'diadem',
    weapon: 'spear',
    shield: 'gorgon',
    female: true,
    serpentHair: true,
  },
};

function drawCape(
  ctx: CanvasRenderingContext2D,
  torsoW: number,
  color: string,
  trim: string | undefined,
  t: number,
  moving: boolean
) {
  const sway = Math.sin(t * (moving ? 6.5 : 3.2)) * (moving ? 7.5 : 3);
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-torsoW * 0.56, -22);
  ctx.bezierCurveTo(-torsoW * 0.9 - sway * 0.5, 4, -torsoW * 0.95 - sway, 24, -torsoW * 0.72 - sway, 36);
  ctx.lineTo(torsoW * 0.25 - sway * 0.5, 32);
  ctx.lineTo(torsoW * 0.7 - sway * 0.3, 35);
  ctx.quadraticCurveTo(torsoW * 0.72, 6, torsoW * 0.52, -22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (trim) {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.68 - sway * 0.9, 32);
    ctx.lineTo(torsoW * 0.24 - sway * 0.5, 28);
    ctx.lineTo(torsoW * 0.64 - sway * 0.3, 31);
    ctx.stroke();
  }
}

function drawCorinthianPlume(
  ctx: CanvasRenderingContext2D,
  headY: number,
  plumeColor: string,
  highlight: string
) {
  // Dramatic sweeping horsehair crest
  ctx.fillStyle = plumeColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-18, headY - 6);
  ctx.quadraticCurveTo(-22, headY - 26, -6, headY - 30);
  ctx.quadraticCurveTo(10, headY - 30, 12, headY - 18);
  ctx.lineTo(6, headY - 15);
  ctx.quadraticCurveTo(0, headY - 23, -11, headY - 20);
  ctx.quadraticCurveTo(-15, headY - 14, -14, headY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plume crest highlight ridge
  ctx.strokeStyle = highlight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-12, headY - 25);
  ctx.quadraticCurveTo(0, headY - 28, 7, headY - 22);
  ctx.stroke();

  // Bronze Corinthian dome + brow guard
  const hg = ctx.createLinearGradient(-14, headY - 20, 14, headY);
  hg.addColorStop(0, '#f3ca6e');
  hg.addColorStop(0.55, '#c48f3d');
  hg.addColorStop(1, '#7c5321');
  ctx.fillStyle = hg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, headY - 8, 15.2, Math.PI * 0.92, Math.PI * 0.04);
  ctx.lineTo(15, headY - 3);
  ctx.lineTo(6, headY - 6);
  ctx.lineTo(0, headY - 2);
  ctx.lineTo(-6, headY - 6);
  ctx.lineTo(-14, headY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawHumanoid(
  ctx: CanvasRenderingContext2D,
  spec: HumanoidSpec,
  sprite: CharacterSpriteId,
  opts: DrawOptions
) {
  const t = opts.time ?? 0;
  const moving = Boolean(opts.moving);
  const bob = Math.sin(t * (moving ? 10 : 3.2)) * (moving ? 2.8 : 1.3);
  const legSwing = moving ? Math.sin(t * 11) * 6 : 0;
  const armW = spec.bulky ? 9.5 : 7.5;
  const torsoW = spec.bulky ? 36 : spec.female ? 24 : 30;
  const torsoH = spec.tall ? 38 : 32;
  const swingAngle = (opts.swing ?? 0) * Math.PI * 0.78;
  const isOneEye = sprite === 'cyclops_smith' || sprite === 'polyphemus';

  ctx.save();
  ctx.translate(0, bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Quiver & curved bow slung behind Odysseus
  if (spec.quiver) {
    ctx.save();
    ctx.strokeStyle = '#7c4a26';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(-8, -24, 18, Math.PI * 0.95, Math.PI * 1.85);
    ctx.stroke();
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-25, -26);
    ctx.lineTo(6, -34);
    ctx.stroke();
    ctx.fillStyle = '#5c3a21';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.save();
    ctx.rotate(-0.4);
    drawRoundedRect(ctx, -18, -32, 9, 26, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // Dramatic feathered Gorgon or dark demon wings
  if (spec.wings) {
    const flap = Math.sin(t * 6.5) * 6;
    const isFeathered = spec.wings === 'feathered';
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.fillStyle = isFeathered ? '#25211c' : '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(dir * 8, -16);
      ctx.quadraticCurveTo(dir * 38, -48 + flap, dir * 56, -24 + flap * 0.5);
      ctx.lineTo(dir * 46, -8 + flap * 0.4);
      ctx.lineTo(dir * 42, -1);
      ctx.lineTo(dir * 31, 3);
      ctx.lineTo(dir * 18, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Feather vane accents
      if (isFeathered) {
        ctx.strokeStyle = '#474036';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dir * 20, -24 + flap * 0.3);
        ctx.lineTo(dir * 46, -20 + flap * 0.5);
        ctx.moveTo(dir * 20, -14 + flap * 0.2);
        ctx.lineTo(dir * 39, -6 + flap * 0.4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Flowing dynamic cape
  if (spec.cape) {
    drawCape(ctx, torsoW, spec.cape, spec.capeTrim, t, moving);
  }

  // Lower body: serpent coil or athletic greaved legs
  if (spec.serpentLower) {
    const coil = Math.sin(t * 5) * 4;
    const sg = ctx.createLinearGradient(-16, 10, 26, 40);
    sg.addColorStop(0, spec.serpentLower);
    sg.addColorStop(1, '#1a2e05');
    ctx.fillStyle = sg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.quadraticCurveTo(-24 + coil, 28, -4, 38);
    ctx.quadraticCurveTo(22 - coil, 44, 34, 30);
    ctx.quadraticCurveTo(20, 22, 14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    for (const side of [-1, 1]) {
      const lx = side * (spec.bulky ? 9.5 : 7);
      const offset = side === -1 ? legSwing : -legSwing;
      // Athletic thigh/calf
      ctx.fillStyle = side === -1 ? spec.skinShade : spec.skin;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.3;
      drawRoundedRect(ctx, lx - 5.2, 10 + offset * 0.3, 10.4, 21, 4);
      ctx.fill();
      ctx.stroke();
      // Bronze/leather shin greave or sandal straps
      if (spec.armor || spec.bracers) {
        ctx.fillStyle = spec.bracers ?? '#7c4a26';
        drawRoundedRect(ctx, lx - 5.2, 20 + offset * 0.3, 10.4, 10, 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#6b4423';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(lx - 4, 21 + offset * 0.3);
        ctx.lineTo(lx + 4, 27 + offset * 0.3);
        ctx.moveTo(lx + 4, 21 + offset * 0.3);
        ctx.lineTo(lx - 4, 27 + offset * 0.3);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a2e18';
      drawRoundedRect(ctx, lx - 6.2, 28 + offset * 0.3, 12.4, 6.2, 2.5);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Greek pteruges (studded war kilt strips)
  if (spec.skirt) {
    ctx.fillStyle = spec.skirt;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.48, 7);
    ctx.lineTo(-torsoW * 0.58, 22);
    ctx.lineTo(torsoW * 0.58, 22);
    ctx.lineTo(torsoW * 0.48, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pleat/strap lines + gold trim studs
    ctx.strokeStyle = spec.armorTrim ?? INK;
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * (torsoW * 0.18), 8);
      ctx.lineTo(i * (torsoW * 0.21), 21);
      ctx.stroke();
    }
  }

  // Tapered athletic graphic-novel torso / sculpted cuirass
  const tg = ctx.createLinearGradient(-torsoW / 2, -22, torsoW / 2, 12);
  const bodyBase = spec.armor ?? spec.tunic;
  tg.addColorStop(0, bodyBase);
  tg.addColorStop(0.55, bodyBase);
  tg.addColorStop(1, '#12161f55');
  ctx.fillStyle = bodyBase;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-torsoW * 0.56, -21);
  ctx.quadraticCurveTo(0, -25, torsoW * 0.56, -21);
  ctx.lineTo(torsoW * 0.42, torsoH - 22);
  ctx.lineTo(-torsoW * 0.42, torsoH - 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tg;
  ctx.fill();
  ctx.stroke();

  // Sculpted armor trim & pectoral/chest plate lines
  if (spec.armor) {
    ctx.strokeStyle = spec.armorTrim ?? '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.44, -18);
    ctx.quadraticCurveTo(0, -14, torsoW * 0.44, -18);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.28, -9);
    ctx.quadraticCurveTo(-torsoW * 0.1, -6, 0, -9);
    ctx.quadraticCurveTo(torsoW * 0.1, -6, torsoW * 0.28, -9);
    ctx.stroke();
  }

  // Signature Codex chest emblem
  if (spec.armorEmblem === 'eagle' || spec.armorEmblem === 'owl') {
    ctx.fillStyle = spec.armorTrim ?? '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-3, -3);
    ctx.lineTo(0, 1);
    ctx.lineTo(3, -3);
    ctx.lineTo(8, -11);
    ctx.closePath();
    ctx.fill();
  } else if (spec.armorEmblem === 'lion') {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, -4, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crossed leather strap (Hercules)
  if (spec.crossStrap) {
    ctx.strokeStyle = '#7c3f1c';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.48, -19);
    ctx.lineTo(torsoW * 0.36, 7);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Starry cosmos dots (Uranus)
  if (spec.starry) {
    ctx.fillStyle = '#fef08a';
    [
      [-7, -11],
      [6, -13],
      [-2, -1],
      [9, 4],
      [-8, 6],
    ].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Diagonal draped sash (Young Zeus forest green, Perseus cobalt, Hera purple, etc.)
  if (spec.sash) {
    ctx.strokeStyle = spec.sash;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.44, -20);
    ctx.lineTo(torsoW * 0.42, 6);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Iconic shoulder pelt (Hercules Nemean lion paws / Jason Golden Fleece ram pelt!)
  if (spec.shoulderPelt === 'lion') {
    ctx.fillStyle = '#c8923a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.62, -22);
    ctx.quadraticCurveTo(0, -28, torsoW * 0.62, -22);
    ctx.lineTo(torsoW * 0.48, -2);
    ctx.lineTo(torsoW * 0.34, -12);
    ctx.lineTo(-torsoW * 0.34, -12);
    ctx.lineTo(-torsoW * 0.48, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lion claw tips on paws
    ctx.fillStyle = '#fef3c7';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * torsoW * 0.46, -2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.shoulderPelt === 'fleece') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-torsoW * 0.34, -18, 12, 8.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Curled ram horn detail on Golden Fleece!
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-torsoW * 0.42, -16, 4.5, 0, Math.PI * 1.5);
    ctx.stroke();
  }

  // Pauldrons (sculpted bronze/scale shoulder armor)
  if (spec.pauldrons) {
    ctx.fillStyle = spec.pauldrons;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * (torsoW * 0.56), -18, 8.5, 6.2, dir * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Belt & ornate Greek clasp buckle
  ctx.fillStyle = spec.belt ?? '#6b4423';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, -torsoW * 0.46, 3.5, torsoW * 0.92, 6.5, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = spec.armorTrim ?? '#facc15';
  ctx.beginPath();
  ctx.arc(0, 6.8, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Signature brooch clasp on left shoulder
  if (spec.claspColor) {
    ctx.fillStyle = spec.claspColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-torsoW * 0.34, -18, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Left arm (off-hand shield or glowing Ariadne thread!)
  ctx.save();
  ctx.translate(-torsoW * 0.55 - 3, -15);
  ctx.fillStyle = spec.skinShade;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  drawRoundedRect(ctx, -armW / 2, 0, armW, 23, 4);
  ctx.fill();
  ctx.stroke();
  if (spec.bracers) {
    ctx.fillStyle = spec.bracers;
    drawRoundedRect(ctx, -armW / 2 - 0.5, 11, armW + 1, 8, 2);
    ctx.fill();
    ctx.stroke();
  }
  if (spec.offhand === 'ariadne_thread') {
    ctx.strokeStyle = '#fde047';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-2, 22, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-4, 24, 5, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  if (spec.shield && spec.shield !== 'none') {
    const sx = -4;
    const sy = 18;
    if (spec.shield === 'mirror') {
      const mg = ctx.createRadialGradient(sx - 3, sy - 4, 2, sx, sy, 14);
      mg.addColorStop(0, '#ecfdf5');
      mg.addColorStop(0.55, '#a7f3d0');
      mg.addColorStop(1, '#c99846');
      ctx.fillStyle = mg;
    } else if (spec.shield === 'golden_argo') {
      const gg = ctx.createRadialGradient(sx - 3, sy - 4, 2, sx, sy, 15);
      gg.addColorStop(0, '#fef08a');
      gg.addColorStop(0.65, '#eab308');
      gg.addColorStop(1, '#a16207');
      ctx.fillStyle = gg;
    } else if (spec.shield === 'bronze') {
      ctx.fillStyle = '#c99846';
    } else if (spec.shield === 'gorgon') {
      ctx.fillStyle = '#8b6136';
    } else {
      ctx.fillStyle = '#334155';
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(sx, sy, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = spec.shield === 'mirror' ? '#38bdf8' : spec.shield === 'dark' ? '#94a3b8' : '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 9.2, -0.7, Math.PI * 0.9);
    ctx.stroke();
  }
  ctx.restore();

  // Right arm (weapon hand with dynamic attack swing!)
  ctx.save();
  ctx.translate(torsoW * 0.55 + 3, -15);
  ctx.rotate(-0.48 + swingAngle);
  ctx.fillStyle = spec.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.3;
  drawRoundedRect(ctx, -armW / 2, 0, armW, 22, 4);
  ctx.fill();
  ctx.stroke();
  if (spec.bracers) {
    ctx.fillStyle = spec.bracers;
    drawRoundedRect(ctx, -armW / 2 - 0.5, 10, armW + 1, 8, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Codex-matched signature weapons
  const wx = 0;
  if (spec.weapon === 'staff_lightning') {
    // Young Zeus crooked shepherd staff crackling with lightning!
    ctx.strokeStyle = '#6b4222';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(wx, 32);
    ctx.lineTo(wx, -16);
    ctx.quadraticCurveTo(wx, -30, wx - 11, -24);
    ctx.stroke();
    ctx.strokeStyle = '#bae6fd';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(wx - 6, -24);
    ctx.lineTo(wx + 3, -12);
    ctx.lineTo(wx - 4, -2);
    ctx.lineTo(wx + 4, 10);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (spec.weapon === 'staff') {
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(wx, -24);
    ctx.lineTo(wx, 34);
    ctx.stroke();
  } else if (spec.weapon === 'bolt') {
    drawBolt(ctx, wx + 2, 12, 0.96, true);
  } else if (spec.weapon === 'trident') {
    ctx.save();
    ctx.shadowColor = '#2dd4bf';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#d4a34a';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(wx, -14);
    ctx.lineTo(wx, 34);
    ctx.stroke();
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, -32);
    ctx.lineTo(wx, -14);
    ctx.moveTo(wx - 9, -28);
    ctx.quadraticCurveTo(wx - 10, -14, wx, -14);
    ctx.moveTo(wx + 9, -28);
    ctx.quadraticCurveTo(wx + 10, -14, wx, -14);
    ctx.stroke();
    ctx.restore();
  } else if (spec.weapon === 'bident') {
    ctx.save();
    ctx.shadowColor = '#5eead4';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(wx, -12);
    ctx.lineTo(wx, 34);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(wx - 7, -30);
    ctx.lineTo(wx - 5, -13);
    ctx.lineTo(wx + 5, -13);
    ctx.lineTo(wx + 7, -30);
    ctx.stroke();
    ctx.restore();
  } else if (spec.weapon === 'sickle') {
    // Cronus colossal adamant crescent scythe
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(wx, 2);
    ctx.lineTo(wx, 28);
    ctx.stroke();
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(wx - 10, -2, 20, -Math.PI * 0.85, Math.PI * 0.15);
    ctx.arc(wx - 10, -2, 13, Math.PI * 0.15, -Math.PI * 0.85, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.weapon === 'harpe') {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(wx - 2, 4);
    ctx.lineTo(wx - 3, -24);
    ctx.quadraticCurveTo(wx + 6, -32, wx + 12, -22);
    ctx.lineTo(wx + 3, -14);
    ctx.lineTo(wx + 3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    drawRoundedRect(ctx, wx - 8, 4, 16, 4, 1.5);
    ctx.fill();
    ctx.stroke();
  } else if (spec.weapon === 'sword') {
    ctx.fillStyle = '#e5b23c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx - 3.5, 4);
    ctx.lineTo(wx - 3.5, -24);
    ctx.lineTo(wx, -32);
    ctx.lineTo(wx + 3.5, -24);
    ctx.lineTo(wx + 3.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c99846';
    drawRoundedRect(ctx, wx - 8, 4, 16, 4, 1.5);
    ctx.fill();
    ctx.stroke();
  } else if (spec.weapon === 'club') {
    ctx.fillStyle = '#8b5e34';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(wx - 3.5, 6);
    ctx.lineTo(wx - 9.5, -30);
    ctx.quadraticCurveTo(wx, -34, wx + 9.5, -30);
    ctx.lineTo(wx + 3.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Iron club bands
    ctx.fillStyle = '#64748b';
    ctx.fillRect(wx - 8.5, -23, 17, 4);
    ctx.strokeRect(wx - 8.5, -23, 17, 4);
  } else if (spec.weapon === 'spear') {
    ctx.strokeStyle = '#784c28';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(wx, -26);
    ctx.lineTo(wx, 34);
    ctx.stroke();
    ctx.fillStyle = '#e5b23c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(wx, -38);
    ctx.lineTo(wx - 5.5, -22);
    ctx.lineTo(wx + 5.5, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.weapon === 'lotus_sceptre') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(wx, -22);
    ctx.lineTo(wx, 28);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(wx, -34);
    ctx.lineTo(wx - 7, -23);
    ctx.lineTo(wx, -19);
    ctx.lineTo(wx + 7, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.weapon === 'sceptre') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(wx, -20);
    ctx.lineTo(wx, 24);
    ctx.stroke();
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(wx, -22, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (spec.weapon === 'hammer') {
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx, -18);
    ctx.lineTo(wx, 22);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, wx - 12, -25, 24, 13, 3);
    ctx.fill();
    ctx.stroke();
  } else if (spec.weapon === 'flame') {
    ctx.save();
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(wx, -6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(wx, -5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (spec.weapon === 'earth_orb') {
    ctx.save();
    ctx.shadowColor = '#84cc16';
    ctx.shadowBlur = 12;
    const eg = ctx.createRadialGradient(wx - 2, -6, 1, wx, -4, 9);
    eg.addColorStop(0, '#fef08a');
    eg.addColorStop(0.55, '#4ade80');
    eg.addColorStop(1, '#14532d');
    ctx.fillStyle = eg;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(wx, -4, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (spec.weapon === 'boulder') {
    ctx.fillStyle = '#64748b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(wx, -12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Head
  const headY = -36;
  // Flowing back hair
  if (spec.longHair) {
    ctx.fillStyle = spec.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    const sway = Math.sin(t * 4.2) * 2.5;
    ctx.beginPath();
    ctx.moveTo(-17, headY - 8);
    ctx.quadraticCurveTo(-24 - sway, headY + 12, -16 - sway, headY + 22);
    ctx.lineTo(16 - sway * 0.4, headY + 20);
    ctx.quadraticCurveTo(22, headY + 8, 17, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Chiseled graphic-novel face shape
  ctx.fillStyle = spec.skin;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(-13.5, headY - 12);
  ctx.lineTo(13.5, headY - 12);
  ctx.lineTo(13, headY + 3);
  ctx.quadraticCurveTo(7, headY + 15, 0, headY + 15.5);
  ctx.quadraticCurveTo(-7, headY + 15, -13, headY + 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sculpted beard
  if (spec.beard) {
    ctx.fillStyle = spec.beard;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-13.5, headY + 2);
    ctx.lineTo(-11, headY + 16);
    ctx.lineTo(0, headY + 24);
    ctx.lineTo(11, headY + 16);
    ctx.lineTo(13.5, headY + 2);
    ctx.lineTo(6, headY + 6);
    ctx.lineTo(-6, headY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (spec.hairHighlight) {
      ctx.strokeStyle = spec.hairHighlight;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, headY + 11);
      ctx.lineTo(-1, headY + 20);
      ctx.moveTo(4, headY + 11);
      ctx.lineTo(2, headY + 19);
      ctx.stroke();
    }
  }

  // Hair or writhing emerald Gorgon serpent crown!
  if (spec.serpentHair) {
    for (let i = -3; i <= 3; i++) {
      const wave = Math.sin(t * 5.5 + i * 1.1) * 4;
      const sx = i * 5.5;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(sx * 0.7, headY - 9);
      ctx.quadraticCurveTo(sx * 1.6 + wave, headY - 26, sx * 2.1 + wave * 1.2, headY - 18);
      ctx.stroke();
      ctx.strokeStyle = i % 2 === 0 ? '#16a34a' : '#22c55e';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Little snake head + yellow eye
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(sx * 2.1 + wave * 1.2, headY - 18, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx * 2.1 + wave * 1.2 + 1, headY - 18.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = spec.hair;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, headY - 6, 14.8, Math.PI * 0.96, Math.PI * 0.04);
    ctx.lineTo(14, headY - 1);
    ctx.lineTo(7, headY - 6);
    ctx.lineTo(0, headY - 3);
    ctx.lineTo(-7, headY - 6);
    ctx.lineTo(-14, headY - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (spec.hairHighlight) {
      ctx.strokeStyle = spec.hairHighlight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, headY - 9, 10, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  // Expressive eyes (glowing god eyes or Cyclops giant eye)
  if (isOneEye) {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, headY - 2, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = spec.eyeColor ?? '#ef4444';
    ctx.beginPath();
    ctx.arc(1, headY - 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (const dir of [-1, 1]) {
      if (spec.eyeGlow) {
        ctx.save();
        ctx.shadowColor = spec.eyeColor ?? '#fde047';
        ctx.shadowBlur = 8;
        ctx.fillStyle = spec.eyeColor ?? '#fde047';
        ctx.beginPath();
        ctx.ellipse(dir * 5.8, headY - 2, 3.6, 2.2, dir * -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(dir * 5.8, headY - 2, 3.6, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = spec.eyeColor ?? '#1e293b';
        ctx.beginPath();
        ctx.arc(dir * 6.2, headY - 2, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9.5, headY - 7);
    ctx.lineTo(-2.5, headY - 4.8);
    ctx.moveTo(9.5, headY - 7);
    ctx.lineTo(2.5, headY - 4.8);
    ctx.stroke();
  }

  // Determined mouth line
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-4, headY + 7);
  ctx.lineTo(4, headY + 7);
  ctx.stroke();

  // Iconic Codex crowns, helms & hoods!
  if (spec.crown === 'corinthian_red') {
    drawCorinthianPlume(ctx, headY, '#991b1b', '#f87171');
  } else if (spec.crown === 'corinthian_blue') {
    drawCorinthianPlume(ctx, headY, '#1d4ed8', '#93c5fd');
  } else if (spec.crown === 'lion_hood') {
    // Hercules golden Nemean Lion head hood with ears & fangs!
    ctx.fillStyle = '#c8923a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, headY - 12, 17, Math.PI * 0.92, Math.PI * 0.08);
    ctx.lineTo(15, headY - 6);
    ctx.lineTo(9, headY - 11);
    ctx.lineTo(0, headY - 8);
    ctx.lineTo(-9, headY - 11);
    ctx.lineTo(-15, headY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lion ears
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * 12, headY - 22, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Lion fangs peeking over Hercules' brow
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(-8, headY - 9);
    ctx.lineTo(-5.5, headY - 3);
    ctx.lineTo(-3, headY - 9);
    ctx.moveTo(3, headY - 9);
    ctx.lineTo(5.5, headY - 3);
    ctx.lineTo(8, headY - 9);
    ctx.fill();
  } else if (spec.crown === 'laurel_gold') {
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, headY - 8, 14.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 11, headY - 14, 4, 2, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.crown === 'hades_crown') {
    ctx.fillStyle = '#27272a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 10);
    ctx.lineTo(-13, headY - 26);
    ctx.lineTo(-6, headY - 17);
    ctx.lineTo(0, headY - 30);
    ctx.lineTo(6, headY - 17);
    ctx.lineTo(13, headY - 26);
    ctx.lineTo(14, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.crown === 'coral_crown') {
    ctx.fillStyle = '#e1886a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, headY - 11);
    ctx.lineTo(-15, headY - 24);
    ctx.lineTo(-6, headY - 16);
    ctx.lineTo(0, headY - 27);
    ctx.lineTo(6, headY - 16);
    ctx.lineTo(15, headY - 24);
    ctx.lineTo(13, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#99f6e4';
    ctx.beginPath();
    ctx.arc(0, headY - 15, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.crown === 'peacock_polos') {
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13, headY - 10);
    ctx.lineTo(-15, headY - 28);
    ctx.lineTo(15, headY - 28);
    ctx.lineTo(13, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.arc(0, headY - 20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (spec.crown === 'cronus_crown') {
    ctx.fillStyle = '#7a5230';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-14, headY - 11);
    ctx.lineTo(-17, headY - 25);
    ctx.lineTo(-6, headY - 16);
    ctx.lineTo(0, headY - 26);
    ctx.lineTo(6, headY - 16);
    ctx.lineTo(17, headY - 25);
    ctx.lineTo(14, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.crown === 'gold') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-13, headY - 11);
    ctx.lineTo(-10, headY - 25);
    ctx.lineTo(-3, headY - 17);
    ctx.lineTo(0, headY - 27);
    ctx.lineTo(3, headY - 17);
    ctx.lineTo(10, headY - 25);
    ctx.lineTo(13, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.crown === 'diadem') {
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 11);
    ctx.lineTo(0, headY - 20);
    ctx.lineTo(12, headY - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (spec.crown === 'helm' || spec.crown === 'horned') {
    ctx.fillStyle = spec.crown === 'helm' ? '#334155' : '#57534e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, headY - 9, 15, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (spec.crown === 'horned') {
      ctx.fillStyle = '#e2e8f0';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 12, headY - 12);
        ctx.lineTo(dir * 22, headY - 24);
        ctx.lineTo(dir * 14, headY - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (spec.crown === 'laurel') {
    ctx.strokeStyle = '#65a30d';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, headY - 8, 14.5, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-8, headY - 18, 2.4, 0, Math.PI * 2);
    ctx.arc(8, headY - 18, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.crown === 'winged') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 12, headY - 10);
      ctx.lineTo(dir * 22, headY - 18);
      ctx.lineTo(dir * 16, headY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawBeast(ctx: CanvasRenderingContext2D, sprite: CharacterSpriteId, opts: DrawOptions) {
  const t = opts.time ?? 0;
  const bob = Math.sin(t * 5) * 2.5;
  ctx.save();
  ctx.translate(0, bob);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;

  if (sprite === 'amalthea') {
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, -18, -8, 36, 20, 8);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 10, -24, 16, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, -26, 7, Math.PI * 0.8, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(21, -17, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (sprite === 'nemean_lion') {
    // Muscular golden lion body + shaggy amber mane + claws
    const lg = ctx.createLinearGradient(-28, -10, 14, 20);
    lg.addColorStop(0, '#f5c04f');
    lg.addColorStop(1, '#b4781f');
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(12, -10, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lg;
    drawRoundedRect(ctx, -28, -8, 44, 26, 11);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14, -10, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(19, -13, 2.8, 0, Math.PI * 2);
    ctx.arc(11, -13, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.lineTo(15, 3);
    ctx.lineTo(17, -3);
    ctx.fill();
  } else if (sprite === 'hydra') {
    // Bubbling toxic emerald marsh base
    ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 22, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Scaled muscular torso with pale lime belly plates
    const hg = ctx.createLinearGradient(-28, -8, 28, 24);
    hg.addColorStop(0, '#14b8a6');
    hg.addColorStop(1, '#064e3b');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.ellipse(0, 10, 29, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.ellipse(0, 12, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 5 fierce writhing emerald-jade dragon heads!
    [-26, -12, 0, 14, 26].forEach((ox, idx) => {
      const sway = Math.sin(t * 4.5 + idx * 1.2) * 5.5;
      const topY = idx === 2 ? -44 : idx === 1 || idx === 3 ? -36 : -28;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(ox * 0.4, 2);
      ctx.quadraticCurveTo(ox + sway, topY + 20, ox + sway * 1.2, topY);
      ctx.stroke();
      ctx.strokeStyle = idx % 2 === 0 ? '#0d9488' : '#15803d';
      ctx.lineWidth = 7.5;
      ctx.stroke();
      // Snarling dragon head
      const hx = ox + sway * 1.2;
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(hx, topY - 2, 8.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Acid green glow eyes
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(hx + 3, topY - 3.5, 2, 0, Math.PI * 2);
      ctx.fill();
      // Venom puff wisp
      ctx.fillStyle = 'rgba(134, 239, 172, 0.55)';
      ctx.beginPath();
      ctx.arc(hx + 8, topY - 1 + Math.sin(t * 8 + idx) * 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (sprite === 'cerberus') {
    // Coiling viper tail behind
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.quadraticCurveTo(-48, -14, -36, -34);
    ctx.stroke();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(-36, -34, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Muscular charcoal three-headed hound body
    const cg = ctx.createLinearGradient(-28, -8, 24, 24);
    cg.addColorStop(0, '#3f3f46');
    cg.addColorStop(1, '#18181b');
    ctx.fillStyle = cg;
    drawRoundedRect(ctx, -28, -8, 48, 29, 12);
    ctx.fill();
    ctx.stroke();
    // Violet hellfire rim accent
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, 18);
    ctx.lineTo(16, 18);
    ctx.stroke();
    // Three ferocious collared hound heads!
    [-16, 2, 18].forEach((ox, i) => {
      const hy = i === 1 ? -24 : -16;
      // Spiked bronze collar
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, ox - 5, hy + 5, 16, 6, 2);
      ctx.fill();
      ctx.stroke();
      // Head
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.ellipse(ox + 4, hy, 11, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Fiery amber eyes
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(ox + 8, hy - 2.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ox + 8, hy - 2.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (sprite === 'minotaur') {
    // Muscular russet bull torso + battle axe + iron shield + nose ring!
    const mg = ctx.createLinearGradient(-22, -24, 22, 22);
    mg.addColorStop(0, '#c26032');
    mg.addColorStop(1, '#7c2d12');
    // Double-bladed battle axe in right hand
    const swingAngle = (opts.swing ?? 0) * Math.PI * 0.68;
    ctx.save();
    ctx.translate(24, -12);
    ctx.rotate(-0.4 + swingAngle);
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(0, 22);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(14, -32);
    ctx.lineTo(12, -10);
    ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Round timber-iron shield in left hand
    ctx.fillStyle = '#57534e';
    ctx.beginPath();
    ctx.arc(-26, -2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Massive bull torso
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.lineTo(24, -22);
    ctx.lineTo(18, 22);
    ctx.lineTo(-18, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Studded war kilt
    ctx.fillStyle = '#451a03';
    drawRoundedRect(ctx, -19, 8, 38, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, 12, 4, 0, Math.PI * 2);
    ctx.fill();
    // Fierce bull head
    ctx.fillStyle = '#9a3f22';
    ctx.beginPath();
    ctx.ellipse(0, -34, 15, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Broad curved ivory bull horns
    ctx.fillStyle = '#fef3c7';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 12, -39);
      ctx.quadraticCurveTo(dir * 34, -46, dir * 29, -58);
      ctx.quadraticCurveTo(dir * 22, -45, dir * 13, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Bronze nose ring + burning eyes
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -24, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-5.5, -36, 2.8, 0, Math.PI * 2);
    ctx.arc(5.5, -36, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (sprite === 'typhon') {
    const flap = Math.sin(t * 5.8) * 7;
    // Colossal ragged bat-dragon wings
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(dir * 14, -22);
      ctx.lineTo(dir * 62, -52 + flap);
      ctx.lineTo(dir * 54, -14 + flap * 0.4);
      ctx.lineTo(dir * 42, -6);
      ctx.lineTo(dir * 28, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Storm-blue colossal muscular body
    const tg = ctx.createLinearGradient(-30, -34, 30, 26);
    tg.addColorStop(0, '#334155');
    tg.addColorStop(1, '#0f172a');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-34, 26);
    ctx.lineTo(-28, -32);
    ctx.lineTo(0, -48);
    ctx.lineTo(28, -32);
    ctx.lineTo(34, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Molten magma chest & neck glow!
    ctx.save();
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(0, -24, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 4 roaring fire-dragon shoulder heads
    [-34, -18, 18, 34].forEach((hx, i) => {
      const hy = (i === 0 || i === 3 ? -26 : -44) + Math.sin(t * 6 + i) * 4;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(hx, hy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(hx + (hx > 0 ? 6 : -6), hy + 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(hx, hy - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    // Ram horns + blazing eyes
    ctx.fillStyle = '#475569';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 9, -40);
      ctx.quadraticCurveTo(dir * 24, -52, dir * 18, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-8, -30, 3.6, 0, Math.PI * 2);
    ctx.arc(8, -30, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (sprite === 'colchian_dragon' || sprite === 'delphyne') {
    const color = sprite === 'colchian_dragon' ? '#b91c1c' : '#334155';
    const wing = Math.sin(t * 6) * 8;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-46, -34 + wing);
    ctx.lineTo(-28, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 8, 29, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.ellipse(0, 12, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(20, -18, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(24, -20, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Hatchling / generic serpent spawn
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(5, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  sprite: CharacterSpriteId,
  opts: DrawOptions
) {
  ctx.save();
  ctx.translate(opts.x, opts.y);
  ctx.scale((opts.scale ?? 1) * (opts.facing ?? 1), opts.scale ?? 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const spec = HUMANOIDS[sprite];
  if (spec) {
    drawHumanoid(ctx, spec, sprite, opts);
  } else {
    drawBeast(ctx, sprite, opts);
  }

  // Hit flash burst overlay
  if (opts.hitFlash && opts.hitFlash > 0) {
    ctx.globalAlpha = opts.hitFlash * 0.6;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(0, -12, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
