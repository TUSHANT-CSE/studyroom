import { useEffect, useRef } from 'react';

const TAU = Math.PI * 2;

const nodes = [
  { x: 0.48, y: 0.52, rx: 0.14, ry: 0.18, core: true },
  { x: 0.18, y: 0.78, rx: 0.18, ry: 0.14, core: true },
  { x: 0.74, y: 0.24, rx: 0.17, ry: 0.15, core: true },
  { x: 0.36, y: 0.66, rx: 0.16, ry: 0.12 },
  { x: 0.62, y: 0.38, rx: 0.16, ry: 0.13 },
  { x: 0.09, y: 0.22, rx: 0.1, ry: 0.12, core: true },
  { x: 0.84, y: 0.62, rx: 0.15, ry: 0.16 },
];

function makeSprite(size, stops) {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const context = sprite.getContext('2d');
  const half = size / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return sprite;
}

function makeSprites() {
  return {
    bokehA: makeSprite(128, [
      [0, 'rgba(23, 107, 70, 0.34)'],
      [0.42, 'rgba(16, 74, 50, 0.2)'],
      [0.78, 'rgba(11, 61, 42, 0.07)'],
      [1, 'rgba(11, 61, 42, 0)'],
    ]),
    bokehB: makeSprite(128, [
      [0, 'rgba(53, 168, 117, 0.28)'],
      [0.48, 'rgba(23, 107, 70, 0.15)'],
      [0.82, 'rgba(13, 148, 136, 0.04)'],
      [1, 'rgba(13, 148, 136, 0)'],
    ]),
    cloudA: makeSprite(160, [
      [0, 'rgba(23, 107, 70, 0.2)'],
      [0.38, 'rgba(11, 61, 42, 0.1)'],
      [1, 'rgba(11, 61, 42, 0)'],
    ]),
    cloudB: makeSprite(160, [
      [0, 'rgba(200, 169, 107, 0.15)'],
      [0.36, 'rgba(146, 119, 71, 0.07)'],
      [1, 'rgba(146, 119, 71, 0)'],
    ]),
    core: makeSprite(64, [
      [0, 'rgba(244, 235, 221, 0.98)'],
      [0.18, 'rgba(224, 201, 149, 0.84)'],
      [0.46, 'rgba(53, 168, 117, 0.42)'],
      [1, 'rgba(53, 168, 117, 0)'],
    ]),
    dotA: makeSprite(32, [
      [0, 'rgba(204, 235, 216, 0.95)'],
      [0.3, 'rgba(53, 168, 117, 0.78)'],
      [0.66, 'rgba(23, 107, 70, 0.2)'],
      [1, 'rgba(23, 107, 70, 0)'],
    ]),
    dotB: makeSprite(32, [
      [0, 'rgba(244, 235, 221, 0.9)'],
      [0.34, 'rgba(200, 169, 107, 0.7)'],
      [0.7, 'rgba(146, 119, 71, 0.18)'],
      [1, 'rgba(146, 119, 71, 0)'],
    ]),
  };
}

function random(min, max) {
  return min + Math.random() * (max - min);
}

function buildParticles(sprites, density) {
  const particles = [];
  const coreNodes = nodes.filter((node) => node.core);
  const bokehCount = Math.round(48 * density);
  const cloudCount = Math.round(58 * density);
  const dustCount = Math.round(850 * density);
  const coreCount = Math.round(90 * density);

  for (let index = 0; index < bokehCount; index += 1) {
    const useNode = Math.random() < 0.62;
    const node = nodes[Math.floor(Math.random() * nodes.length)];
    particles.push({
      layer: 0,
      x: useNode ? node.x + random(-1.2, 1.2) * node.rx : Math.random(),
      y: useNode ? node.y + random(-1.2, 1.2) * node.ry : Math.random(),
      orbitX: random(0.012, 0.05),
      orbitY: random(0.012, 0.05),
      frequency: Math.random() < 0.72 ? 1 : 2,
      phase: random(0, TAU),
      size: random(30, 100),
      alpha: random(0.22, 0.62),
      sprite: Math.random() < 0.7 ? sprites.bokehA : sprites.bokehB,
      curl: 0,
      impulseX: 0,
      impulseY: 0,
    });
  }

  for (let index = 0; index < cloudCount; index += 1) {
    const node = nodes[index % nodes.length];
    const angle = random(0, TAU);
    const distance = Math.pow(Math.random(), 0.7);
    particles.push({
      layer: 1,
      x: node.x + Math.cos(angle) * node.rx * distance * 1.4,
      y: node.y + Math.sin(angle) * node.ry * distance * 1.4,
      orbitX: random(0.01, 0.038),
      orbitY: random(0.01, 0.038),
      frequency: 1,
      phase: random(0, TAU),
      size: random(90, 210),
      alpha: random(0.22, 0.56),
      sprite: Math.random() < 0.84 ? sprites.cloudA : sprites.cloudB,
      curl: 0,
      impulseX: 0,
      impulseY: 0,
    });
  }

  for (let index = 0; index < dustCount; index += 1) {
    let x = Math.random();
    let y = Math.random();
    let inCore = false;

    if (Math.random() < 0.78) {
      const node = nodes[Math.floor(Math.random() * nodes.length)];
      const gaussianRadius = Math.sqrt(-2 * Math.log(Math.random() || 0.0001)) * 0.36;
      const angle = random(0, TAU);
      const localX = Math.cos(angle) * gaussianRadius * node.rx;
      const localY = Math.sin(angle) * gaussianRadius * node.ry;
      x = node.x + localX - localY * 0.35;
      y = node.y + localY - localX * 0.35;
      inCore = Boolean(node.core && gaussianRadius < 0.45);
    }

    const type = Math.random();
    const isBright = inCore && type < 0.4;
    particles.push({
      layer: isBright ? 3 : 2,
      x,
      y,
      orbitX: random(0.006, 0.036),
      orbitY: random(0.006, 0.036),
      frequency: Math.random() < 0.74 ? 1 : 2,
      phase: random(0, TAU),
      pulse: random(0, TAU),
      pulseRate: Math.random() < 0.55 ? 2 : 3,
      size: isBright ? random(4.5, 13) : random(2, 6.8),
      alpha: isBright ? random(0.65, 1) : random(0.32, 0.88),
      sprite: isBright ? sprites.core : type < 0.74 ? sprites.dotA : sprites.dotB,
      curl: random(0.014, 0.042),
      impulseX: 0,
      impulseY: 0,
    });
  }

  for (let index = 0; index < coreCount; index += 1) {
    const node = coreNodes[index % coreNodes.length];
    const angle = random(0, TAU);
    const radius = Math.pow(Math.random(), 1.6) * 0.74;
    particles.push({
      layer: 3,
      x: node.x + Math.cos(angle) * node.rx * radius,
      y: node.y + Math.sin(angle) * node.ry * radius,
      orbitX: random(0.004, 0.021),
      orbitY: random(0.004, 0.021),
      frequency: Math.random() < 0.62 ? 1 : 2,
      phase: random(0, TAU),
      pulse: random(0, TAU),
      pulseRate: 2,
      size: random(7, 22),
      alpha: random(0.58, 0.96),
      sprite: sprites.core,
      curl: random(0.01, 0.028),
      impulseX: 0,
      impulseY: 0,
    });
  }

  return particles;
}

function flowAt(x, y, phase) {
  const first = Math.cos(x * 3.2 + y * 2.1 + Math.cos(phase) * 1.15);
  const second = Math.sin(x * 2.4 - y * 3.5 + Math.sin(phase) * 1.15);
  const third = Math.cos((x + y) * 4.8 - Math.cos(phase * 2) * 0.65);
  return {
    x: (2.1 * first + 3.5 * second + 2.16 * third) * 0.35,
    y: -(3.2 * first - 2.4 * second + 2.16 * third) * 0.35,
  };
}

export function NebulaCanvas({ density = 1, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    if (!context) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerQuery = window.matchMedia('(pointer: fine)');
    const sprites = makeSprites();
    const pointer = { x: -1000, y: -1000, active: false };
    let particles = [];
    let width = 0;
    let height = 0;
    let phase = 0;
    let frameId = 0;
    let lastFrame = 0;
    let running = false;

    const draw = () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalCompositeOperation = 'source-over';
      context.globalAlpha = 1;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      context.globalCompositeOperation = 'lighter';

      particles.forEach((particle) => {
        const flow = particle.curl ? flowAt(particle.x, particle.y, phase) : { x: 0, y: 0 };
        const orbit = phase * particle.frequency + particle.phase;
        const x = (particle.x + Math.cos(orbit) * particle.orbitX + flow.x * particle.curl + particle.impulseX) * width;
        const y = (particle.y + Math.sin(orbit) * particle.orbitY + flow.y * particle.curl + particle.impulseY) * height;
        const pulse = particle.pulse === undefined ? 1 : 0.76 + Math.sin(phase * particle.pulseRate + particle.pulse) * 0.24;
        const size = particle.size * (particle.layer < 2 ? 1 + Math.sin(orbit * 0.6) * 0.08 : 1);
        context.globalAlpha = particle.alpha * pulse;
        context.drawImage(particle.sprite, x - size / 2, y - size / 2, size, size);
      });

      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
    };

    const updatePointer = () => {
      if (!pointer.active || !pointerQuery.matches) return;
      particles.forEach((particle) => {
        if (particle.layer === 0 || particle.layer === 1) return;
        const x = particle.x * width;
        const y = particle.y * height;
        const dx = pointer.x - x;
        const dy = pointer.y - y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance > 190) return;
        const falloff = (1 - distance / 190) ** 2;
        const directionX = dx / distance;
        const directionY = dy / distance;
        particle.impulseX += (-directionY * 2.8 + directionX * 0.55) * falloff * 0.0018;
        particle.impulseY += (directionX * 2.8 + directionY * 0.55) * falloff * 0.0018;
      });
      particles.forEach((particle) => {
        particle.impulseX *= 0.93;
        particle.impulseY *= 0.93;
      });
    };

    const tick = (timestamp) => {
      frameId = 0;
      if (!running) return;
      if (timestamp - lastFrame < 15) {
        frameId = window.requestAnimationFrame(tick);
        return;
      }
      const delta = lastFrame ? Math.min((timestamp - lastFrame) / 1000, 0.05) : 0;
      lastFrame = timestamp;
      phase = (phase + delta * (TAU / 18)) % TAU;
      updatePointer();
      draw();
      frameId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || document.hidden || motionQuery.matches || !width) return;
      running = true;
      lastFrame = 0;
      frameId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      if (frameId) window.cancelAnimationFrame(frameId);
      frameId = 0;
      lastFrame = 0;
    };

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(bounds.width));
      height = Math.max(1, Math.round(bounds.height));
      const ratio = Math.min(window.devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const areaScale = Math.min(Math.max((width * height) / (1280 * 800), 0.5), 1.15);
      particles = buildParticles(sprites, areaScale * density);
      draw();
      if (motionQuery.matches) stop();
      else start();
    };

    const onPointerMove = (event) => {
      if (event.pointerType === 'touch' || !pointerQuery.matches) return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
    };

    const resetPointer = () => {
      pointer.active = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else if (motionQuery.matches) draw();
      else start();
    };

    const onMotionChange = () => {
      if (motionQuery.matches) {
        stop();
        particles.forEach((particle) => {
          particle.impulseX = 0;
          particle.impulseY = 0;
        });
        draw();
      } else {
        start();
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('blur', resetPointer);
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', onMotionChange);
    pointerQuery.addEventListener('change', resetPointer);
    resize();

    return () => {
      stop();
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', resetPointer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', onMotionChange);
      pointerQuery.removeEventListener('change', resetPointer);
    };
  }, [density]);

  return <canvas ref={canvasRef} className={`ambient-nebula ${className}`.trim()} aria-hidden="true" />;
}
