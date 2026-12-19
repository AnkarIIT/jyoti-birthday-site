import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Trophy, Heart, Download, Share2, X } from "lucide-react";
import { playChime, playClick } from "../utils/sound";
import { getClassification } from "../utils/scoring";

const INK = "#2b2027";
const PINK = "#ff6f9e";
const MUTED = "#776a71";
const GOLD = "#e2b877";
const GOLD_DEEP = "#c99a4e";
const PLUM = "#2c2330";

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fillTracked(ctx, text, x, y, spacing, align = "center") {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * Math.max(0, chars.length - 1);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const previous = ctx.textAlign;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, cursor, y);
    cursor += widths[i] + spacing;
  });
  ctx.textAlign = previous;
}

function drawDiamond(ctx, cx, cy, r, color) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawStar(ctx, cx, cy, outer, inner, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawHeart(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 0.9, s * 0.35, -s * 1.15, -s * 0.25, -s * 0.55, -s * 0.65);
  ctx.bezierCurveTo(-s * 0.25, -s * 0.85, 0, -s * 0.55, 0, -s * 0.25);
  ctx.bezierCurveTo(0, -s * 0.55, s * 0.25, -s * 0.85, s * 0.55, -s * 0.65);
  ctx.bezierCurveTo(s * 1.15, -s * 0.25, s * 0.9, s * 0.35, 0, s * 0.9);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawCornerFlourish(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.quadraticCurveTo(0, 0, 26, 0);
  ctx.stroke();
  drawDiamond(ctx, 13, 13, 2.8, "#ff9fba");
  ctx.restore();
}

function drawSeal(ctx, cx, cy) {
  // Ribbon tails behind the medallion
  ctx.fillStyle = "#ff8fb0";
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 18);
  ctx.lineTo(cx - 27, cy + 64);
  ctx.lineTo(cx - 14, cy + 58);
  ctx.lineTo(cx - 6, cy + 66);
  ctx.lineTo(cx - 1, cy + 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffb3c9";
  ctx.beginPath();
  ctx.moveTo(cx + 1, cy + 24);
  ctx.lineTo(cx + 6, cy + 66);
  ctx.lineTo(cx + 14, cy + 58);
  ctx.lineTo(cx + 27, cy + 64);
  ctx.lineTo(cx + 13, cy + 18);
  ctx.closePath();
  ctx.fill();

  // Outer medallion
  ctx.beginPath();
  ctx.arc(cx, cy, 31, 0, Math.PI * 2);
  ctx.fillStyle = "#fff5dd";
  ctx.fill();
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Dotted ring
  ctx.fillStyle = GOLD_DEEP;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 26.5, cy + Math.sin(a) * 26.5, 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner gold disc
  const grad = ctx.createRadialGradient(cx - 8, cy - 10, 3, cx, cy, 24);
  grad.addColorStop(0, "#ffe9bb");
  grad.addColorStop(1, "#f5c56c");
  ctx.beginPath();
  ctx.arc(cx, cy, 23, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = PINK;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawHeart(ctx, cx, cy, 11, "#c9517a");
}

/**
 * Certificate Generator - Create shareable 3x-crisp PNG birthday certificate
 * Combines Sky Rise, Top Shelf Jump, and Height Analysis stats.
 */
function CertificateGenerator({
  skyRiseScore = 0,
  skyRisePopped = 0,
  jumpScore = 0,
  jumpStars = 0,
  heightCm = 150,
}) {
  const [certificateVisible, setCertificateVisible] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [shareNote, setShareNote] = useState("");
  // idle -> working -> (ready | error). "working" disables the trigger so a
  // double tap cannot kick off two renders; the ref is the real guard because
  // state updates are async within a single tick.
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const workingRef = useRef(false);
  const downloadUrlRef = useRef("");
  const generatedAtRef = useRef(0);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const dialogRef = useRef(null);

  const generateCertificate = async () => {
    if (workingRef.current) return;
    workingRef.current = true;
    setStatus("working");
    setShareNote("");
    setErrorMessage("");
    playChime();

    const fail = (message) => {
      workingRef.current = false;
      setStatus("error");
      setErrorMessage(message);
    };

    // Canvas does not wait for web fonts; without this the first run draws fallbacks.
    try {
      const faces = [
        '500 9px "DM Mono"',
        '400 9px "DM Mono"',
        '500 11px "DM Mono"',
        '700 12px "DM Sans"',
        '700 13px "DM Sans"',
        '700 25px "Playfair Display"',
        'italic 700 21px "Playfair Display"',
        'italic 400 18px "Playfair Display"',
        'italic 700 25px "Playfair Display"',
      ];
      await Promise.allSettled(faces.map((f) => document.fonts?.load(f, "Jyoti")));
      await document.fonts?.ready;
    } catch {
      // Fonts are optional; keep the fallback rendering.
    }

    try {
      const logicalW = 420;
      const logicalH = 580;
      const scale = 3;
      const canvas = document.createElement("canvas");
      canvas.width = logicalW * scale;
      canvas.height = logicalH * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";

      // Paper with a soft warm gradient and edge vignette
      const paper = ctx.createLinearGradient(0, 0, 0, logicalH);
      paper.addColorStop(0, "#fffdfb");
      paper.addColorStop(1, "#fbf2ec");
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, logicalW, logicalH);

      const vignette = ctx.createRadialGradient(
        logicalW / 2,
        logicalH / 2,
        80,
        logicalW / 2,
        logicalH / 2,
        360
      );
      vignette.addColorStop(0, "rgba(255,255,255,0)");
      vignette.addColorStop(1, "rgba(222,190,180,0.16)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, logicalW, logicalH);

      // Ornamental frame: pink outer rule, gold inner hairline, corner flourishes
      roundRectPath(ctx, 13, 13, logicalW - 26, logicalH - 26, 12);
      ctx.strokeStyle = PINK;
      ctx.lineWidth = 2;
      ctx.stroke();

      roundRectPath(ctx, 21, 21, logicalW - 42, logicalH - 42, 8);
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1;
      ctx.stroke();

      drawCornerFlourish(ctx, 21, 21, 1, 1);
      drawCornerFlourish(ctx, logicalW - 21, 21, -1, 1);
      drawCornerFlourish(ctx, 21, logicalH - 21, 1, -1);
      drawCornerFlourish(ctx, logicalW - 21, logicalH - 21, -1, -1);

      // Header badge
      roundRectPath(ctx, 101, 39, 218, 23, 11.5);
      ctx.fillStyle = "#fff1f5";
      ctx.fill();
      ctx.strokeStyle = "#f4c5d4";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = "#9c5270";
      ctx.font = '500 9px "DM Mono", monospace';
      fillTracked(ctx, "JYOTI.EXE · OFFICIAL RECORD", logicalW / 2, 54.5, 1.1);

      // Document title + headline
      ctx.fillStyle = INK;
      ctx.font = 'italic 700 21px "Playfair Display", serif';
      ctx.fillText("Official Birthday Certificate", logicalW / 2, 88);

      ctx.font = '700 25px "Playfair Display", serif';
      ctx.fillText("HAPPY BIRTHDAY, JYOTI!", logicalW / 2, 118);

      // Divider
      ctx.strokeStyle = "#e9cda6";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(logicalW / 2 - 62, 132);
      ctx.lineTo(logicalW / 2 - 10, 132);
      ctx.moveTo(logicalW / 2 + 10, 132);
      ctx.lineTo(logicalW / 2 + 62, 132);
      ctx.stroke();
      drawDiamond(ctx, logicalW / 2, 132, 3, PINK);

      // Classification pill
      const classification = getClassification(heightCm);
      const classText = `Classification: ${classification}`;
      ctx.font = '700 12px "DM Sans", sans-serif';
      const pillW = ctx.measureText(classText).width + 34;
      roundRectPath(ctx, logicalW / 2 - pillW / 2, 145, pillW, 26, 13);
      ctx.fillStyle = "#fff0f4";
      ctx.fill();
      ctx.strokeStyle = "#ffc4d6";
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = "#d94f7c";
      ctx.fillText(classText, logicalW / 2, 162);

      // Verified height with flanking rules
      const heightText = `Verified Height: ${heightCm} cm`;
      ctx.font = '500 11px "DM Mono", monospace';
      ctx.fillStyle = MUTED;
      ctx.fillText(heightText, logicalW / 2, 192);
      const heightHalf = ctx.measureText(heightText).width / 2;
      ctx.strokeStyle = "#e3cdd5";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(logicalW / 2 - heightHalf - 32, 188);
      ctx.lineTo(logicalW / 2 - heightHalf - 12, 188);
      ctx.moveTo(logicalW / 2 + heightHalf + 12, 188);
      ctx.lineTo(logicalW / 2 + heightHalf + 32, 188);
      ctx.stroke();

      // Celebration stars
      for (let i = 0; i < 5; i++) {
        drawStar(ctx, logicalW / 2 + (i - 2) * 26, 211, 8.5, 3.6, "#f0b84b");
      }

      // Achievements panel
      const panelX = 44;
      const panelY = 236;
      const panelW = logicalW - 88;
      const panelH = 132;
      ctx.save();
      ctx.shadowColor = "rgba(43, 32, 39, 0.22)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      roundRectPath(ctx, panelX, panelY, panelW, panelH, 12);
      ctx.fillStyle = PLUM;
      ctx.fill();
      ctx.restore();

      roundRectPath(ctx, panelX + 5, panelY + 5, panelW - 10, panelH - 10, 9);
      ctx.strokeStyle = "rgba(226, 184, 119, 0.5)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.fillStyle = "#ffb3c9";
      ctx.font = '500 9px "DM Mono", monospace';
      fillTracked(ctx, "ACHIEVEMENTS UNLOCKED", logicalW / 2, 260, 1.4);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(logicalW / 2 - 30, 268);
      ctx.lineTo(logicalW / 2 + 30, 268);
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = '700 13px "DM Sans", sans-serif';
      const poppedText = skyRisePopped > 0 ? ` (${skyRisePopped} popped)` : "";
      ctx.fillText(`Sky Rise: ${skyRiseScore} pts${poppedText}`, logicalW / 2, 291);
      ctx.fillText(`Top Shelf: ${jumpScore} pts (${jumpStars}/8 stars)`, logicalW / 2, 315);

      ctx.strokeStyle = "rgba(226, 184, 119, 0.35)";
      ctx.beginPath();
      ctx.moveTo(logicalW / 2 - 100, 327);
      ctx.lineTo(logicalW / 2 + 100, 327);
      ctx.stroke();

      ctx.fillStyle = "#ffd166";
      ctx.font = '500 11px "DM Mono", monospace';
      fillTracked(ctx, `TOTAL CHAOS SCORE: ${skyRiseScore + jumpScore}`, logicalW / 2, 349, 0.6);

      // Personal message
      ctx.fillStyle = INK;
      ctx.font = 'italic 400 18px "Playfair Display", serif';
      ctx.fillText("Small in height, gigantic in spirit!", logicalW / 2, 402);

      // Small bottom flourish
      ctx.strokeStyle = "#e9cda6";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(logicalW / 2 - 50, 421);
      ctx.lineTo(logicalW / 2 - 9, 421);
      ctx.moveTo(logicalW / 2 + 9, 421);
      ctx.lineTo(logicalW / 2 + 50, 421);
      ctx.stroke();
      drawDiamond(ctx, logicalW / 2, 421, 2.4, PINK);

      // Signature block (left)
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      ctx.font = 'italic 700 25px "Playfair Display", serif';
      ctx.fillText("Jyoti.exe", 48, 472);

      ctx.strokeStyle = "#d8c2c9";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(48, 482);
      ctx.lineTo(288, 482);
      ctx.stroke();

      ctx.fillStyle = MUTED;
      ctx.font = '500 9px "DM Mono", monospace';
      fillTracked(ctx, "MADE WITH 50% ROASTS & 100% AFFECTION", 48, 498, 0.25, "left");

      ctx.fillStyle = "#9b828d";
      ctx.font = '400 9px "DM Mono", monospace';
      fillTracked(ctx, "No height was added in making this.", 48, 514, 0.1, "left");
      ctx.textAlign = "center";

      // Seal (right)
      drawSeal(ctx, 346, 480);

      generatedAtRef.current = Date.now();

      canvas.toBlob((blob) => {
        if (!blob) {
          fail("The certificate could not be rendered. Please try again.");
          return;
        }
        // Blob URLs download correctly on iOS, unlike data: URLs.
        if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
        const url = URL.createObjectURL(blob);
        downloadUrlRef.current = url;
        setDownloadUrl(url);
        setCertificateVisible(true);
        workingRef.current = false;
        setStatus("ready");
      }, "image/png");
    } catch {
      fail("The certificate could not be rendered. Please try again.");
    }
  };

  const handleShare = async () => {
    playClick();
    if (!downloadUrl || !navigator.share) return;
    try {
      const res = await fetch(downloadUrl);
      const blob = await res.blob();
      const file = new File([blob], "jyoti-birthday-certificate.png", { type: "image/png" });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Jyoti.exe Birthday Certificate",
          text: "Official Birthday & Height Classification Certificate!",
        });
      } else {
        await navigator.share({
          title: "Jyoti.exe Birthday Certificate",
          text: "Official Birthday & Height Classification Certificate!",
          files: [file],
        });
      }
    } catch (e) {
      if (e?.name !== "AbortError") {
        setShareNote("Use the Download PNG button to save and share!");
      }
    }
  };

  const handleClose = () => {
    playClick();
    setCertificateVisible(false);
  };

  // Escape closes, Tab is trapped inside the dialog, the rest of the page is
  // made inert (and hidden from AT), scroll is frozen, focus returns to the
  // button that opened it.
  useEffect(() => {
    if (!certificateVisible) return;

    const dialog = dialogRef.current;
    const shell = document.querySelector(".site-shell");

    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        playClick();
        setCertificateVisible(false);
        return;
      }
      if (e.key !== "Tab" || !dialog) return;

      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || !dialog.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !dialog.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The dialog is portalled to <body>, so it stays interactive while the
    // page behind it stops accepting pointer and AT interaction.
    if (shell) {
      shell.inert = true;
      shell.setAttribute("aria-hidden", "true");
    }
    closeRef.current?.focus();

    const trigger = triggerRef.current;
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (shell) {
        shell.inert = false;
        shell.removeAttribute("aria-hidden");
      }
      trigger?.focus();
    };
  }, [certificateVisible]);

  useEffect(() => {
    return () => {
      if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    };
  }, []);

  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="primary-btn"
        onClick={generateCertificate}
        disabled={status === "working"}
        aria-busy={status === "working"}
        aria-label="Generate birthday certificate"
      >
        <Trophy size={18} />
        {status === "working" ? "PREPARING…" : "Generate My Certificate"}
      </button>

      {status === "error" && errorMessage && (
        <p className="certificate-error" role="alert">
          {errorMessage}
        </p>
      )}

      {certificateVisible &&
        createPortal(
          <div
            ref={dialogRef}
            className="certificate-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="certificate-title"
            onClick={handleClose}
          >
            <div className="certificate-modal-card" onClick={(e) => e.stopPropagation()}>
              <button
                ref={closeRef}
                type="button"
                className="modal-close"
                onClick={handleClose}
                aria-label="Close certificate"
              >
                <X size={20} />
              </button>

              <h3 id="certificate-title" className="certificate-modal-title">
                Official Birthday Certificate
              </h3>

              {downloadUrl && (
                <img
                  src={downloadUrl}
                  alt="Birthday height certificate for Jyoti"
                  className="certificate-preview-img"
                />
              )}

              {shareNote && (
                <p style={{ fontSize: "12px", color: "#887a80", margin: "10px 0 0" }}>
                  {shareNote}
                </p>
              )}

              <div className="certificate-actions">
                <a
                  className="primary-btn"
                  href={downloadUrl}
                  download={`jyoti-birthday-certificate-${generatedAtRef.current}.png`}
                  onClick={() => playClick()}
                >
                  <Download size={16} /> Download PNG
                </a>

                {canShare && (
                  <button type="button" className="secondary-btn" onClick={handleShare}>
                    <Share2 size={16} /> Share
                  </button>
                )}

                <button type="button" className="secondary-btn" onClick={handleClose}>
                  Done <Heart size={15} />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export default CertificateGenerator;
