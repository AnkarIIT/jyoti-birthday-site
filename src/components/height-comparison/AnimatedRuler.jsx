import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { INITIAL_OBJECTS, MIN_HEIGHT, MAX_HEIGHT } from "../../data/comparisonObjects";

/**
 * Canvas-based animated ruler with draggable Jyoti marker.
 * Features:
 * - Draggable marker (mouse/touch/keyboard)
 * - Object markers at each height with icons
 * - Live comparison bars that animate with marker
 * - Threshold particle triggers
 * - Parallax background elements
 */
function AnimatedRuler({
  heightCm,
  onHeightChange,
  unlockedNames,
  onThresholdCross,
  reducedMotion: reducedMotionProp,
}) {
  const reducedMotion = useReducedMotion();
  const isReduced = reducedMotion || reducedMotionProp;

  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const markerPosRef = useRef(heightCm);
  const targetPosRef = useRef(heightCm);
  const velocityRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastCrossedRef = useRef(new Set());
  const parallaxOffsetRef = useRef(0);

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 200 });

  // Objects sorted by height for rendering
  const sortedObjects = [...INITIAL_OBJECTS].sort((a, b) => a.heightCm - b.heightCm);

  // Resize handler
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = 200 * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `200px`;
      setCanvasSize({ width: rect.width, height: 200 });
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  // Sync height from parent
  useEffect(() => {
    if (!isDraggingRef.current) {
      targetPosRef.current = heightCm;
    }
  }, [heightCm]);

  // The ruler SCALE runs 0..MAX_HEIGHT so small objects (9cm mug, 15cm
  // phone) are on-canvas. Jyoti's draggable range still clamps to
  // MIN_HEIGHT..MAX_HEIGHT in the pointer/keyboard handlers below.
  const RULER_MIN = 0;
  const heightToX = useCallback(
    (h) => {
      const { width } = canvasSize;
      if (!width) return 0;
      const clamped = Math.max(RULER_MIN, Math.min(MAX_HEIGHT, h));
      return ((clamped - RULER_MIN) / (MAX_HEIGHT - RULER_MIN)) * width;
    },
    [canvasSize]
  );

  // X position to height conversion (full 0..MAX scale; callers clamp)
  const xToHeight = useCallback(
    (x) => {
      const { width } = canvasSize;
      if (!width) return MIN_HEIGHT;
      const ratio = Math.max(0, Math.min(1, x / width));
      return Math.round(RULER_MIN + ratio * (MAX_HEIGHT - RULER_MIN));
    },
    [canvasSize]
  );

  const clampJyotiHeight = useCallback(
    (h) => Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, h)),
    []
  );


  // Helpers must be declared BEFORE `draw` below — its dependency array
  // references drawParallax, and referencing a const before its declaration
  // line runs is a TDZ ReferenceError that crashed the whole page.
  function drawCloud(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.3, y - h * 0.2, w * 0.3, h * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.3, y - h * 0.1, w * 0.35, h * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const drawParallax = useCallback((ctx, width) => {
    const offset = parallaxOffsetRef.current;
    // Sun
    ctx.fillStyle = "#ffda73";
    ctx.beginPath();
    ctx.arc(width * 0.85 + offset * 20, 42, 20, 0, Math.PI * 2);
    ctx.fill();
    // Clouds
    ctx.fillStyle = "rgba(255, 209, 225, 0.65)";
    for (let i = 0; i < 3; i++) {
      const cx = (width * (0.15 + i * 0.3) + offset * (10 + i * 5)) % (width + 100) - 50;
      const cy = 35 + i * 8;
      drawCloud(ctx, cx, cy, 40 + i * 10, 18 + i * 4);
    }
  }, []);

  // Draw function - memoized to stabilize useEffect dependencies
  const draw = useCallback(
    (ctx, width, height) => {
      const dpr = window.devicePixelRatio || 1;
      ctx.clearRect(0, 0, width * dpr, height * dpr);
      ctx.save();
      ctx.scale(dpr, dpr);

      const rulerY = height - 40;
      const markerX = heightToX(markerPosRef.current);
      const markerHeight = Math.round(markerPosRef.current);

      // Parallax background (clouds/sun)
      drawParallax(ctx, width);

      // Ruler track
      ctx.strokeStyle = "#d9cbd0";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, rulerY);
      ctx.lineTo(width, rulerY);
      ctx.stroke();

      // Major tick marks (every 50cm, scale starts at 0)
      for (let h = 0; h <= MAX_HEIGHT; h += 50) {
        const x = heightToX(h);
        const isMajor = h % 100 === 0;
        ctx.strokeStyle = "#9f8d97";
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, rulerY);
        ctx.lineTo(x, rulerY - (isMajor ? 22 : 13));
        ctx.stroke();

        // Label
        if (isMajor) {
          ctx.fillStyle = "#6b5d64";
          ctx.font = "600 13px 'DM Mono', monospace";
          ctx.textAlign = h === 0 ? "left" : h === MAX_HEIGHT ? "right" : "center";
          ctx.fillText(`${h}cm`, x, rulerY - 30);
        }
      }

      // Object markers — dashed line + rotated name label (staggered
      // heights so the clustered mug/phone labels don't collide)
      sortedObjects.forEach((obj, idx) => {
        const x = heightToX(obj.heightCm);
        const isUnlocked = unlockedNames.includes(obj.name);
        const isPassed = markerHeight >= obj.heightCm;

        // Marker line
        ctx.strokeStyle = isPassed ? (isUnlocked ? "#72d6c2" : "#ffd166") : "#eadfe1";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, rulerY - 38);
        ctx.lineTo(x, rulerY - 5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Name label, rotated, alternating vertical offset
        const labelY = rulerY - 52 - (idx % 2) * 26;
        ctx.save();
        ctx.translate(x, labelY);
        ctx.rotate(-0.65);
        ctx.fillStyle = isPassed ? "#8c3653" : "#b3a3ad";
        ctx.font = "600 11px 'DM Sans', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(obj.name, 4, 0);
        ctx.restore();

        // Unlock indicator
        if (isUnlocked) {
          ctx.fillStyle = "#72d6c2";
          ctx.beginPath();
          ctx.arc(x, rulerY - 58 - (idx % 2) * 26, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "white";
          ctx.font = "bold 9px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("✓", x, rulerY - 55 - (idx % 2) * 26);
        }
      });

      // Jyoti marker (draggable)
      drawJyotiMarker(ctx, markerX, rulerY, markerHeight, isDraggingRef.current);

      // Height label above marker
      ctx.fillStyle = "#27212a";
      ctx.font = "700 18px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${markerHeight} cm`, markerX, rulerY - 118);

      ctx.restore();
    },
    [sortedObjects, unlockedNames, heightToX, drawParallax]
  );


  // Animation loop for spring physics on marker
  useEffect(() => {
    if (isReduced) return;

    const animate = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      const { width, height } = canvasSize;
      if (!width) return;

      // Spring physics for smooth marker movement
      const target = targetPosRef.current;
      const current = markerPosRef.current;
      const diff = target - current;
      velocityRef.current = velocityRef.current * 0.75 + diff * 0.15;
      markerPosRef.current = current + velocityRef.current;

      // Parallax background drift
      parallaxOffsetRef.current += (markerPosRef.current - 200) * 0.0002;

      // Check threshold crossings
      const currentHeight = Math.round(markerPosRef.current);
      for (const obj of sortedObjects) {
        const crossed = currentHeight >= obj.heightCm;
        const wasCrossed = lastCrossedRef.current.has(obj.name);
        if (crossed && !wasCrossed) {
          lastCrossedRef.current.add(obj.name);
          onThresholdCross?.(obj);
        } else if (!crossed && wasCrossed) {
          lastCrossedRef.current.delete(obj.name);
        }
      }

      draw(ctx, width, height);
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [canvasSize, onThresholdCross, isReduced, draw, sortedObjects]);

  // Immediate draw for reduced motion
  useEffect(() => {
    if (!isReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    markerPosRef.current = heightCm;
    targetPosRef.current = heightCm;
    draw(ctx, canvasSize.width, canvasSize.height);
  }, [heightCm, canvasSize, isReduced, draw]);

  // Drag handlers
  const handlePointerDown = useCallback((e) => {
    isDraggingRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const h = clampJyotiHeight(xToHeight(x));
    targetPosRef.current = h;
    onHeightChange?.(h);
  }, [xToHeight, clampJyotiHeight, onHeightChange]);

  const handlePointerMove = useCallback((e) => {
    if (!isDraggingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const h = clampJyotiHeight(xToHeight(x));
    targetPosRef.current = h;
    onHeightChange?.(h);
  }, [xToHeight, clampJyotiHeight, onHeightChange]);

  const handlePointerUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key))
        return;
      e.preventDefault();
      let step = 1;
      if (e.shiftKey) step = 10;
      if (e.key === "PageUp") step = 50;
      if (e.key === "PageDown") step = -50;
      if (e.key === "Home") {
        targetPosRef.current = MIN_HEIGHT;
        onHeightChange?.(MIN_HEIGHT);
        return;
      }
      if (e.key === "End") {
        targetPosRef.current = MAX_HEIGHT;
        onHeightChange?.(MAX_HEIGHT);
        return;
      }
      if (["ArrowLeft", "ArrowDown"].includes(e.key)) step = -step;
      const next = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, targetPosRef.current + step));
      targetPosRef.current = next;
      onHeightChange?.(next);
    },
    [onHeightChange]
  );

  // Attach listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("keydown", handleKeyDown);
    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute("role", "slider");
    canvas.setAttribute("aria-label", "Jyoti's height");
    canvas.setAttribute("aria-valuemin", String(MIN_HEIGHT));
    canvas.setAttribute("aria-valuemax", String(MAX_HEIGHT));
    canvas.setAttribute("aria-valuenow", String(Math.round(markerPosRef.current)));

    return () => {
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("keydown", handleKeyDown);
    };
  }, [handlePointerDown, handlePointerMove, handlePointerUp, handleKeyDown]);

  function drawJyotiMarker(ctx, x, rulerY, height, dragging) {
    // Marker pole
    ctx.strokeStyle = dragging ? "#ff6f9e" : "#27212a";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, rulerY - 72);
    ctx.lineTo(x, rulerY - 5);
    ctx.stroke();

    // Jyoti head/body (cute avatar)
    const headY = rulerY - 72;
    const bounce = dragging ? Math.sin(Date.now() / 100) * 3 : 0;

    // Body
    ctx.fillStyle = "#ffd8e5";
    ctx.beginPath();
    ctx.ellipse(x, headY + 24 + bounce, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = "#ffe8ef";
    ctx.beginPath();
    ctx.arc(x, headY - 6 + bounce, 22, 0, Math.PI * 2);
    ctx.fill();

    // Hair bow
    ctx.fillStyle = "#e9458b";
    ctx.beginPath();
    ctx.ellipse(x - 12, headY - 26 + bounce, 10, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 12, headY - 26 + bounce, 10, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, headY - 29 + bounce, 6, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = "#8b6b76";
    ctx.beginPath();
    ctx.arc(x - 7, headY - 6 + bounce, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 7, headY - 6 + bounce, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Smile
    ctx.strokeStyle = "#8b6b76";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, headY + 2 + bounce, 6, 0, Math.PI);
    ctx.stroke();

    // Arms (waving when dragging)
    if (dragging) {
      ctx.strokeStyle = "#ffd8e5";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - 16, headY + 12);
      ctx.lineTo(x - 30, headY + 5 + Math.sin(Date.now() / 60) * 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 16, headY + 12);
      ctx.lineTo(x + 30, headY + 5 + Math.cos(Date.now() / 60) * 8);
      ctx.stroke();
    }

    // Height badge on pole (low, so it never collides with the avatar head)
    ctx.fillStyle = "#e9458b";
    ctx.fillRect(x - 34, rulerY - 42, 68, 26);
    ctx.fillStyle = "white";
    ctx.font = "700 13px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${height}cm`, x, rulerY - 24);
  }

  return (
    <div className="animated-ruler-wrap">
      <canvas
        ref={canvasRef}
        className="animated-ruler"
        aria-label="Interactive height ruler — drag the marker or use arrow keys"
        role="slider"
        aria-valuemin={MIN_HEIGHT}
        aria-valuemax={MAX_HEIGHT}
        aria-valuenow={Math.round(markerPosRef.current)}
        tabIndex={0}
      />
    </div>
  );
}

export default AnimatedRuler;