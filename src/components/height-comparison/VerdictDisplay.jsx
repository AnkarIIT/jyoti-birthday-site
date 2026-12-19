import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Share2, Copy, Check } from "lucide-react";
import { playClick, playChime } from "../../utils/sound";
import { getClassification, getClassificationLabel } from "../../utils/scoring";

/**
 * Verdict display with classification badge, share URL generation, and copy-as-image.
 */
function VerdictDisplay({
  heightCm,
  unlockedNames,
}) {

  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const canvasRef = useRef(null);

  const classification = getClassification(heightCm);
  const label = getClassificationLabel(heightCm);

  // Generate share URL
  useEffect(() => {
    const params = new URLSearchParams();
    params.set("height", String(heightCm));
    if (unlockedNames.length > 0) {
      params.set("unlock", unlockedNames.join(","));
    }
    const url = `${window.location.origin}${window.location.pathname}?${params.toString()}`;
    setShareUrl(url);
  }, [heightCm, unlockedNames]);

  const handleCopyUrl = useCallback(async () => {
    playClick();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const input = document.createElement("input");
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [shareUrl]);

  const handleShare = useCallback(async () => {
    playClick();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Jyoti's Height: ${heightCm}cm — ${label}!`,
          text: `Jyoti is ${heightCm}cm tall (${classification}). ${label}`,
          url: shareUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      handleCopyUrl();
    }
  }, [shareUrl, heightCm, classification, label, handleCopyUrl]);

  const handleDownloadImage = useCallback(() => {
    playChime();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const width = 800;
    const height = 450;
    canvas.width = width * 2;
    canvas.height = height * 2;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(2, 2);

    // Background
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#fff0f5");
    gradient.addColorStop(1, "#ffe8ef");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Decorative border
    ctx.strokeStyle = "#27212a";
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Title
    ctx.fillStyle = "#27212a";
    ctx.font = "italic 700 36px 'Playfair Display', serif";
    ctx.textAlign = "center";
    ctx.fillText("OFFICIAL HEIGHT VERDICT", width / 2, 80);

    // Height
    ctx.font = "900 72px 'DM Sans', sans-serif";
    ctx.fillText(`${heightCm} cm`, width / 2, 170);

    // Classification badge
    const badgeWidth = 400;
    const badgeHeight = 60;
    ctx.fillStyle = "#ff6f9e";
    ctx.fillRect((width - badgeWidth) / 2, 200, badgeWidth, badgeHeight);
    ctx.fillStyle = "white";
    ctx.font = "700 20px 'DM Mono', monospace";
    ctx.fillText(label.toUpperCase(), width / 2, 242);

    // Classification text
    ctx.fillStyle = "#27212a";
    ctx.font = "italic 400 22px 'Playfair Display', serif";
    ctx.fillText(classification, width / 2, 290);

    // Decorative elements
    ctx.fillStyle = "#ff6f9e";
    ctx.font = "40px sans-serif";
    ctx.fillText("✦  ♡  ✧", width / 2, 340);

    // Footer
    ctx.font = "500 12px 'DM Mono', monospace";
    ctx.fillStyle = "#6b5d64";
    ctx.fillText("JYOTI.EXE — BIRTHDAY EDITION", width / 2, 380);
    ctx.fillText("CLASSIFIED BIRTHDAY FILE", width / 2, 405);

    // Download
    const link = document.createElement("a");
    link.download = `jyoti-height-${heightCm}cm.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }, [heightCm, classification, label]);

  return (
    <div className="verdict-display">
      <canvas ref={canvasRef} className="verdict-canvas" aria-hidden="true" />

      <div className="verdict-content">
        <div className="verdict-main">
          <div className="verdict-height">
            <span className="height-value">{heightCm}</span>
            <span className="height-unit">cm</span>
          </div>

          <div className="verdict-badge" aria-live="polite">
            {label}
          </div>

          <p className="verdict-classification">{classification}</p>
        </div>

        <div className="verdict-actions">
          <button
            type="button"
            className="action-btn primary"
            onClick={handleDownloadImage}
            aria-label="Download verdict as image"
          >
            <Download size={18} /> Download PNG
          </button>

          <button
            type="button"
            className="action-btn secondary"
            onClick={handleShare}
            aria-label="Share verdict"
          >
            <Share2 size={18} /> Share
          </button>

          <button
            type="button"
            className="action-btn secondary"
            onClick={handleCopyUrl}
            aria-label={copied ? "Copied to clipboard" : "Copy link"}
          >
            {copied ? <Check size={18} /> : <Copy size={18} />}
            {copied ? "Copied!" : "Copy Link"}
          </button>
        </div>

        <div className="verdict-share-url" aria-live="polite">
          <small>Share URL: </small>
          <code>{shareUrl}</code>
        </div>
      </div>
    </div>
  );
}

export default VerdictDisplay;