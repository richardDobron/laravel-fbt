import React, { useEffect, useRef } from "react";
import exampleData from "../examples.json";

const GLYPHS = [
  ...new Set(
    Object.values(exampleData.examples)
      .flatMap((cases) => cases.flatMap((example) => Object.values(example.outputs)))
      .join("")
      .replace(/[\s\d.,!?()「」。、]/g, ""),
  ),
];

const CELL_W = 10;
const CELL_H = 18;
const FRAME_MS = 1000 / 30;
const LENS = 140;

function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = smooth(x - xi);
  const v = smooth(y - yi);
  const a = hash(xi, yi, 1);
  const b = hash(xi + 1, yi, 1);
  const c = hash(xi, yi + 1, 1);
  const d = hash(xi + 1, yi + 1, 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function clearance(x, y, boxes, pad, fade) {
  let m = 1;
  for (const r of boxes) {
    const dx = Math.max(r.left - pad - x, 0, x - r.right - pad);
    const dy = Math.max(r.top - pad - y, 0, y - r.bottom - pad);
    m = Math.min(m, Math.min(Math.hypot(dx, dy) / fade, 1));
  }
  return m;
}

function readColors() {
  const style = getComputedStyle(document.documentElement);
  const get = (name) => style.getPropertyValue(name).trim();
  return {
    tints: [get("--color-glyph-1"), get("--color-glyph-2"), get("--color-glyph-3"), get("--color-glyph-4")],
    lens: get("--color-accent"),
    font: `12px ${get("--font-outlier")}`,
    cjk: `10px ${get("--font-outlier")}`,
  };
}

export default function HeroField({ paused = false, still: stillField = false, className }) {
  const canvasRef = useRef(null);
  const pausedRef = useRef(paused);
  const startRef = useRef(null);

  useEffect(() => {
    pausedRef.current = paused;
    startRef.current?.();
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let colors = readColors();
    let width = 0;
    let height = 0;
    let boxes = [];
    let pointer = null;
    let visible = true;
    let frame = 0;
    let last = 0;
    let time = 0;

    const measure = () => {
      const rect = host.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      boxes = [...host.querySelectorAll("[data-field-clear]")].map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left - rect.left, top: r.top - rect.top, right: r.right - rect.left, bottom: r.bottom - rect.top };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = "top";
      const cols = Math.ceil(width / CELL_W);
      const rows = Math.ceil(height / CELL_H);

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * CELL_W;
          const y = row * CELL_H;
          const clear = clearance(x + CELL_W / 2, y + CELL_H / 2, boxes, 16, 72);
          if (clear === 0) {
            continue;
          }

          let density = noise(col * 0.045 - time * 0.4, row * 0.32 + time * 0.03) * 0.75 + noise(col * 0.16 - time * 0.2, row * 0.6) * 0.25;

          let lit = 0;
          if (pointer) {
            lit = Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / LENS);
            density += lit * 0.35;
          }

          density *= clear;
          if (density < 0.54) {
            continue;
          }

          const rate = 5 * (1 - x / width) ** 2;
          const step = Math.floor(time * rate + hash(col, row, 7) * 10);
          const glyph = GLYPHS[Math.floor(hash(col, row, step) * GLYPHS.length)];
          const level = density > 0.82 ? 3 : density > 0.72 ? 2 : density > 0.63 ? 1 : 0;

          ctx.fillStyle = lit > 0.45 ? colors.lens : colors.tints[level];
          ctx.font = glyph.charCodeAt(0) >= 0x3000 ? colors.cjk : colors.font;
          ctx.fillText(glyph, x, y);
        }
      }
    };

    const tick = (now) => {
      frame = 0;
      if (pausedRef.current || still.matches || !visible || document.hidden) {
        return;
      }
      if (now - last >= FRAME_MS) {
        time += Math.min(now - last, 100) / 1000;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (stillField) {
        return;
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    startRef.current = start;


    const onPointerMove = (event) => {
      const rect = host.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (pausedRef.current || still.matches || stillField) {
        draw();
      }
    };
    const onPointerLeave = () => {
      pointer = null;
      draw();
    };

    const resize = new ResizeObserver(() => {
      measure();
      draw();
    });
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        start();
      }
    });
    const theme = new MutationObserver(() => {
      colors = readColors();
      draw();
    });
    const onVisibility = () => !document.hidden && start();

    measure();
    draw();
    resize.observe(host);
    intersection.observe(host);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    still.addEventListener("change", start);
    document.fonts?.ready.then(() => {
      colors = readColors();
      draw();
    });
    start();

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      theme.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      still.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
