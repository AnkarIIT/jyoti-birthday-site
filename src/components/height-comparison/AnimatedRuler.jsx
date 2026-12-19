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

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 160 });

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
      canvas.height = 160 * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `160px`;
      setCanvasSize({ width: rect.width, height: 160 });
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

  // Height to x position conversion
  const heightToX = useCallback(
    (h) => {
      const { width } = canvasSize;
      if (!width) return 0;
      const clamped = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, h));
      return (clamped - MIN_HEIGHT) / (MAX_HEIGHT - MIN_HEIGHT) * width;
    },
    [canvasSize]
  );

  // X position to height conversion
  const xToHeight = useCallback(
    (x) => {
      const { width } = canvasSize;
      if (!width) return MIN_HEIGHT;
      const ratio = Math.max(0, Math.min(1, x / width));
      return Math.round(MIN_HEIGHT + ratio * (MAX_HEIGHT - MIN_HEIGHT));
    },
    [canvasSize]
  );

  // Drag handlers
  const handlePointerDown = useCallback((e) => {
    isDraggingRef.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const h = xToHeight(x);
    targetPosRef.current = h;
    onHeightChange?.(h);
  }, [xToHeight, onHeightChange]);

  const handlePointerMove = useCallback((e) => {
    if (!isDraggingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
    const h = xToHeight(x);
    targetPosRef.current = h;
    onHeightChange?.(h);
  }, [xToHeight, onHeightChange]);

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

      // Major tick marks (every 50cm)
      for (let h = MIN_HEIGHT; h <= MAX_HEIGHT; h += 50) {
        const x = heightToX(h);
        const isMajor = h % 100 === 0;
        ctx.strokeStyle = "#9f8d97";
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(x, rulerY);
        ctx.lineTo(x, rulerY - (isMajor ? 20 : 12));
        ctx.stroke();

        // Label
        if (isMajor) {
          ctx.fillStyle = "#6b5d64";
          ctx.font = "500 11px 'DM Mono', monospace";
          ctx.textAlign = "center";
          ctx.fillText(`${h}cm`, x, rulerY - 28);
        }
      }

      // Object markers
      for (const obj of sortedObjects) {
        const x = heightToX(obj.heightCm);
        const isUnlocked = unlockedNames.includes(obj.name);
        const isPassed = markerHeight >= obj.heightCm;

        // Marker line
        ctx.strokeStyle = isPassed ? (isUnlocked ? "#72d6c2" : "#ffd166") : "#eadfe1";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, rulerY - 35);
        ctx.lineTo(x, rulerY - 5);
        ctx.stroke();
        ctx.setLineDash([]);

        // Object icon
        ctx.font = "16px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(obj.emoji || "●", x, rulerY - 42);

        // Unlock indicator
        if (isUnlocked) {
          ctx.fillStyle = "#72d6c2";
          ctx.beginPath();
          ctx.arc(x, rulerY - 48, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "white";
          ctx.font = "bold 8px sans-serif";
          ctx.fillText("✓", x, rulerY - 45);
        }
      }

      // Jyoti marker (draggable)
      drawJyotiMarker(ctx, markerX, rulerY, markerHeight, isDraggingRef.current);

      // Height label above marker
      ctx.fillStyle = "#27212a";
      ctx.font = "700 14px 'DM Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${markerHeight} cm`, markerX, rulerY - 70);

      ctx.restore();
    },
    [sortedObjects, unlockedNames, heightToX, drawParallax]
  );

  const drawParallax = useCallback((ctx, width) => {
    const offset = parallaxOffsetRef.current;
    // Sun
    ctx.fillStyle = "#ffda73";
    ctx.beginPath();
    ctx.arc(width * 0.85 + offset * 20, 50, 30, 0, Math.PI * 2);
    ctx.fill();
    // Clouds
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 3; i++) {
      const cx = (width * (0.15 + i * 0.3) + offset * (10 + i * 5)) % (width + 100) - 50;
      const cy = 35 + i * 8;
      drawCloud(ctx, cx, cy, 40 + i * 10, 18 + i * 4);
    }
  }, []);

  function drawCloud(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.3, y - h * 0.2, w * 0.3, h * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.3, y - h * 0.1, w * 0.35, h * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawJyotiMarker(ctx, x, rulerY, height, dragging) {
    // Marker pole
    ctx.strokeStyle = dragging ? "#ff6f9e" : "#27212a";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, rulerY - 60);
    ctx.lineTo(x, rulerY - 5);
    ctx.stroke();

    // Jyoti head/body (cute avatar)
    const headY = rulerY - 60;
    const bounce = dragging ? Math.sin(Date.now() / 100) * 3 : 0;

    // Body
    ctx.fillStyle = "#ffd8e5";
    ctx.beginPath();
    ctx.ellipse(x, headY + 20 + bounce, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head
    ctx.fillStyle = "#ffe8ef";
    ctx.beginPath();
    ctx.arc(x, headY - 5 + bounce, 18, 0, Math.PI * 2);
    ctx.fill();

    // Hair bow
    ctx.fillStyle = "#ff6f9e";
    ctx.beginPath();
    ctx.ellipse(x - 10, headY - 22 + bounce, 8, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 10, headY - 22 + bounce, 8, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, headY - 24 + bounce, 5, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = "#8b6b76";
    ctx.beginPath();
    ctx.arc(x - 6, headY - 5 + bounce, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 6, headY - 5 + bounce, 2, 0, Math.PI * 2);
    ctx.fill();
    // Smile
    ctx.strokeStyle = "#8b6b76";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(x, headY + 2 + bounce, 5, 0, Math.PI);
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

    // Height badge on pole
    ctx.fillStyle = "#ff6f9e";
    ctx.fillRect(x - 30, rulerY - 68, 60, 22);
    ctx.fillStyle = "white";
    ctx.font = "600 11px 'DM Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${height}cm`, x, rulerY - 55);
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