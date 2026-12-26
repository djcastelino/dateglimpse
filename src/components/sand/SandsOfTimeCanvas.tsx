import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {generateSandCloud, SandShapeId} from './sandShapes';

const VERTEX_SHADER = `
  attribute vec3 aTarget;
  attribute float aShadeFrom;
  attribute float aShadeTo;
  attribute vec3 aSeed; // x: phase, y: stagger (0..0.35), z: size scale

  uniform float uTime;
  uniform float uMorph;
  uniform vec3 uPointer;
  uniform vec3 uPointerVel;
  uniform float uHover;
  uniform float uPixelRatio;
  uniform float uReducedMotion;

  varying float vShade;
  varying float vHighlight;
  varying float vAlpha;

  void main() {
    float stagger = aSeed.y;
    float localT = clamp((uMorph - stagger) / max(0.001, 1.0 - stagger), 0.0, 1.0);
    // Smooth cubic ease
    float easeT = localT * localT * (3.0 - 2.0 * localT);
    vec3 basePos = mix(position, aTarget, easeT);

    // Organic wind swirl burst during morph transition
    float swirlAmt = sin(easeT * 3.14159265) * (1.0 - uReducedMotion);
    if (swirlAmt > 0.001) {
      float ph = aSeed.x * 6.28318;
      float angle = swirlAmt * (1.35 + aSeed.x * 1.4);
      float ca = cos(angle);
      float sa = sin(angle);
      vec2 rotXZ = vec2(basePos.x * ca - basePos.z * sa, basePos.x * sa + basePos.z * ca);
      basePos.x = rotXZ.x;
      basePos.z = rotXZ.y;
      basePos += vec3(
        sin(uTime * 2.2 + ph + basePos.y * 2.0) * 0.62,
        cos(uTime * 1.9 + ph * 1.3 + basePos.x * 1.6) * 0.4,
        sin(uTime * 2.4 + ph * 0.8 + basePos.x * 1.4) * 0.62
      ) * swirlAmt;
    }

    // Subtle idle desert-sand micro-drift so sculptures breathe organically
    float idle = 1.0 - uReducedMotion;
    float phase = aSeed.x * 6.283185;
    basePos.x += sin(uTime * 0.9 + phase + basePos.y * 2.3) * 0.017 * idle;
    basePos.y += cos(uTime * 0.75 + phase * 1.4 + basePos.x * 2.1) * 0.015 * idle;
    basePos.z += sin(uTime * 0.8 + phase * 0.9 + basePos.x * 1.7) * 0.017 * idle;

    // Cursor scatter physics with warm terracotta highlight shift
    float highlight = 0.0;
    if (uHover > 0.01 && uReducedMotion < 0.5) {
      vec3 diff = basePos - uPointer;
      float dist = length(vec3(diff.x, diff.y, diff.z * 0.55));
      float radius = 1.12;
      if (dist < radius) {
        float strength = pow(1.0 - dist / radius, 1.8) * uHover;
        vec3 dir = normalize(diff + vec3(0.0001, 0.0001, 0.0));
        vec3 swirl = vec3(-dir.y, dir.x, dir.z * 0.3);
        basePos += (dir * 0.42 + swirl * 0.24 + uPointerVel * 0.9) * strength;
        highlight = strength;
      }
    }

    vShade = mix(aShadeFrom, aShadeTo, easeT);
    vHighlight = clamp(highlight + swirlAmt * 0.35, 0.0, 1.0);
    vAlpha = clamp(0.84 + 0.14 * (1.0 - vShade) + vHighlight * 0.12 - swirlAmt * 0.08, 0.0, 0.98);

    vec4 mvPosition = modelViewMatrix * vec4(basePos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float size = (11.2 * aSeed.z + vHighlight * 5.2) * uPixelRatio / max(1.5, -mvPosition.z);
    gl_PointSize = clamp(size, 1.6, 8.2);
  }
`;

const FRAGMENT_SHADER = `
  varying float vShade;
  varying float vHighlight;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;

    // Matte mineral sand grains tuned for warm archival parchment (light background)
    float mask = smoothstep(0.5, 0.18, d);

    vec3 deepEspresso = vec3(0.115, 0.085, 0.060); // #1d160f
    vec3 rawUmber     = vec3(0.325, 0.228, 0.140); // #533a24
    vec3 antiqueBronze= vec3(0.555, 0.382, 0.205); // #8e6134
    vec3 terracotta   = vec3(0.735, 0.345, 0.165); // #bb582a

    vec3 col = mix(deepEspresso, rawUmber, smoothstep(0.0, 0.6, vShade));
    col = mix(col, antiqueBronze, smoothstep(0.55, 1.0, vShade));
    col = mix(col, terracotta, vHighlight * 0.72);

    gl_FragColor = vec4(col, mask * vAlpha);
  }
`;

export interface SandsOfTimeCanvasProps {
  shapeId: SandShapeId;
  preloadShapes: SandShapeId[];
  compact?: boolean;
  onUserInteract?: () => void;
}

export default function SandsOfTimeCanvas({
  shapeId,
  preloadShapes,
  compact = false,
  onUserInteract,
}: SandsOfTimeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  const shapeIdRef = useRef<SandShapeId>(shapeId);
  const preloadKey = preloadShapes.join('|');
  const preloadRef = useRef<SandShapeId[]>(preloadShapes);
  preloadRef.current = preloadShapes;
  const triggerMorphRef = useRef<((nextShape: SandShapeId) => void) | null>(null);
  const onUserInteractRef = useRef(onUserInteract);
  onUserInteractRef.current = onUserInteract;

  useEffect(() => {
    shapeIdRef.current = shapeId;
    triggerMorphRef.current?.(shapeId);
  }, [shapeId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isMobile = window.innerWidth < 768;
    const count = compact ? (isMobile ? 4200 : 9000) : isMobile ? 5500 : 13500;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(compact ? 36 : 38, width / height, 0.1, 50);
    camera.position.set(
      0,
      compact ? 0.25 : 0.35,
      isMobile ? (compact ? 6.6 : 7.0) : compact ? 5.6 : 6.15
    );
    camera.lookAt(0, 0.04, 0);

    // Precompute only the shapes needed by this canvas (< 8ms)
    const clouds = new Map<SandShapeId, {positions: Float32Array; shades: Float32Array}>();
    const shapesToBuild = new Set<SandShapeId>([...preloadRef.current, shapeIdRef.current]);
    for (const id of shapesToBuild) {
      clouds.set(id, generateSandCloud(id, count));
    }

    const initial = clouds.get(shapeIdRef.current) ?? clouds.values().next().value!;
    const seeds = new Float32Array(count * 3);
    let s = 4219;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < count; i++) {
      seeds[i * 3] = rand();
      seeds[i * 3 + 1] = rand() * 0.34;
      seeds[i * 3 + 2] = 0.72 + rand() * 0.74;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(initial.positions), 3));
    geometry.setAttribute('aTarget', new THREE.BufferAttribute(new Float32Array(initial.positions), 3));
    geometry.setAttribute('aShadeFrom', new THREE.BufferAttribute(new Float32Array(initial.shades), 1));
    geometry.setAttribute('aShadeTo', new THREE.BufferAttribute(new Float32Array(initial.shades), 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

    const uniforms = {
      uTime: {value: 0},
      uMorph: {value: 1},
      uPointer: {value: new THREE.Vector3(0, 0, 0)},
      uPointerVel: {value: new THREE.Vector3(0, 0, 0)},
      uHover: {value: 0},
      uPixelRatio: {value: dpr},
      uReducedMotion: {value: reducedMotion ? 1 : 0},
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    let morphProgress = 1;
    let isMorphing = false;
    let currentDisplayed: SandShapeId = shapeIdRef.current;

    const triggerMorph = (nextShape: SandShapeId) => {
      if (nextShape === currentDisplayed) return;
      let targetCloud = clouds.get(nextShape);
      if (!targetCloud) {
        targetCloud = generateSandCloud(nextShape, count);
        clouds.set(nextShape, targetCloud);
      }

      const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
      const tgtAttr = geometry.getAttribute('aTarget') as THREE.BufferAttribute;
      const sfAttr = geometry.getAttribute('aShadeFrom') as THREE.BufferAttribute;
      const stAttr = geometry.getAttribute('aShadeTo') as THREE.BufferAttribute;

      const pArr = posAttr.array as Float32Array;
      const tArr = tgtAttr.array as Float32Array;
      const sfArr = sfAttr.array as Float32Array;
      const stArr = stAttr.array as Float32Array;

      if (morphProgress < 0.999) {
        const m = morphProgress;
        for (let i = 0; i < count; i++) {
          const st = seeds[i * 3 + 1];
          const lt = Math.max(0, Math.min(1, (m - st) / Math.max(0.001, 1 - st)));
          const et = lt * lt * (3 - 2 * lt);
          const i3 = i * 3;
          pArr[i3] += (tArr[i3] - pArr[i3]) * et;
          pArr[i3 + 1] += (tArr[i3 + 1] - pArr[i3 + 1]) * et;
          pArr[i3 + 2] += (tArr[i3 + 2] - pArr[i3 + 2]) * et;
          sfArr[i] += (stArr[i] - sfArr[i]) * et;
        }
      } else {
        pArr.set(tArr);
        sfArr.set(stArr);
      }

      tArr.set(targetCloud.positions);
      stArr.set(targetCloud.shades);

      posAttr.needsUpdate = true;
      tgtAttr.needsUpdate = true;
      sfAttr.needsUpdate = true;
      stAttr.needsUpdate = true;

      currentDisplayed = nextShape;
      morphProgress = reducedMotion ? 1 : 0;
      isMorphing = !reducedMotion;
      uniforms.uMorph.value = morphProgress;
    };

    triggerMorphRef.current = triggerMorph;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(0, 0);
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const targetPointer = new THREE.Vector3(0, 0, 0);
    const smoothedPointer = new THREE.Vector3(0, 0, 0);
    const prevPointer = new THREE.Vector3(0, 0, 0);
    const pointerVel = new THREE.Vector3(0, 0, 0);
    let hoverTarget = 0;
    let pointerXNorm = 0;
    let pointerYNorm = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragRotOffset = 0;
    let rotOffsetAtDragStart = 0;

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
      pointerNdc.set(nx, ny);
      pointerXNorm = nx;
      pointerYNorm = ny;

      raycaster.setFromCamera(pointerNdc, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(plane, hit)) {
        points.worldToLocal(hit);
        targetPointer.copy(hit);
      }
      hoverTarget = 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerFromClient(e.clientX, e.clientY);
      if (isDragging) {
        dragRotOffset = rotOffsetAtDragStart + (e.clientX - dragStartX) * 0.008;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      rotOffsetAtDragStart = dragRotOffset;
      onUserInteractRef.current?.();
      updatePointerFromClient(e.clientX, e.clientY);
    };
    const onPointerUp = () => {
      isDragging = false;
    };
    const onPointerLeave = () => {
      isDragging = false;
      hoverTarget = 0;
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let isVisible = true;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (isMorphing) {
        morphProgress = Math.min(1, morphProgress + dt * 0.82);
        uniforms.uMorph.value = morphProgress;
        if (morphProgress >= 1) isMorphing = false;
      }

      uniforms.uTime.value = elapsed;
      uniforms.uHover.value += (hoverTarget - uniforms.uHover.value) * Math.min(1, dt * 6);

      prevPointer.copy(smoothedPointer);
      smoothedPointer.lerp(targetPointer, Math.min(1, dt * 11));
      pointerVel.subVectors(smoothedPointer, prevPointer).clampLength(0, 0.35);
      uniforms.uPointer.value.copy(smoothedPointer);
      uniforms.uPointerVel.value.lerp(pointerVel, Math.min(1, dt * 10));

      const autoY = reducedMotion ? 0.25 : elapsed * 0.14;
      points.rotation.y = autoY + dragRotOffset + pointerXNorm * 0.16;
      points.rotation.x += (pointerYNorm * -0.1 - points.rotation.x) * Math.min(1, dt * 4);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderer.render(scene, camera);
    startLoop();

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) startLoop();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      {threshold: 0.02}
    );
    io.observe(container);

    return () => {
      isVisible = false;
      if (rafId) cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      triggerMorphRef.current = null;
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact, preloadKey]);

  if (fallbackMode) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-40 h-40 rounded-full border border-[#8e6134]/30 bg-[radial-gradient(circle,rgba(142,97,52,0.14),transparent_70%)] flex items-center justify-center text-center px-4">
          <span className="font-mono text-[11px] text-[#57534e] uppercase tracking-wider">
            Interactive Sand Canvas
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
    />
  );
}
