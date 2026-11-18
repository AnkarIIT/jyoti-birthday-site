import React, { useState, useEffect } from "react";
import { Trophy, Heart, Zap, Star, Download, X } from "lucide-react";

/**
 * Certificate Generator - Create shareable birthday certificate
 * Based on user's game interactions and height celebrations
 */
function CertificateGenerator({
  score = 0,
  heightClass = "pocket-sized",
  collectedStars = 0
}) {
  const [certificateVisible, setCertificateVisible] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const listener = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const generateCertificate = () => {
    // Create canvas for certificate
    const canvas = document.createElement('canvas');
    const width = 400;
    const height = 600;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#fff8f7';
    ctx.fillRect(0, 0, width, height);

    // Decorative border
    ctx.fillStyle = '#ff6f9e';
    ctx.fillRect(20, 20, width - 40, height - 40);
    ctx.fillStyle = '#fff8f7';
    ctx.fillRect(32, 32, width - 64, height - 64);

    // Title
    ctx.fillStyle = '#27212a';
    ctx.font = 'bold 24px "Playfair Display", serif';
    ctx.textAlign = 'center';
    ctx.fillText("HAPPY BIRTHDAY, JYOTI!", width / 2, 90);

    // Height class badge
    ctx.fillStyle = '#ff6f9e';
    ctx.font = 'bold 16px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    const heightLabel = heightClass.split(' ').map(w => w[0]).join('').toUpperCase();
    ctx.fillText(`Official Height Classification: ${heightLabel}`, width / 2, 140);

    // Celebration stars - simplified for reduced motion
    ctx.fillStyle = '#ffd166';
    ctx.font = reducedMotion ? '24px serif' : '32px serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 5; i++) {
      ctx.fillText('★', width / 2 - 60 + i * 30, 200);
    }

    // Score/Achievement
    ctx.fillStyle = '#27212a';
    ctx.font = 'bold 20px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Stars Collected: ${collectedStars}`, width / 2, 280);

    // Personal message
    ctx.font = 'italic 16px "Playfair Display", serif';
    ctx.fillText("Celebrating you — small in height, giant in spirit!", width / 2, 340);

    // Signoff
    ctx.font = 'bold 14px "DM Mono", monospace';
    ctx.fillText("Made with 50% roasts & 100% affection", width / 2, 400);
    ctx.font = 'italic 12px "DM Mono", monospace';
    ctx.fillText("(Generated for Jyoti's Birthday Celebration)", width / 2, 420);

    ctx.textAlign = 'center';

    // Confetti border accent
    ctx.fillStyle = '#72d6c2';
    ctx.beginPath();
    ctx.arc(380, 560, 15, 0, Math.PI * 2);
    ctx.fill();

    // Generate download URL
    const dataUrl = canvas.toDataURL('image/png');
    setDownloadUrl(dataUrl);
    setCertificateVisible(true);

    // Trigger download
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `jyoti-height-certificate-${Date.now()}.png`;
    link.click();
  };

  const handleClose = () => {
    setCertificateVisible(false);
  };

  return (
    <>
      <button
        className="primary-btn"
        onClick={generateCertificate}
        aria-label="Generate birthday certificate"
      >
        <Trophy size={20} /> Generate My Certificate
      </button>

      {certificateVisible && (
        <div
          className="certificate-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-title"
          onClick={handleClose}
        >
          <div
            className="certificate-modal-card"
            role="document"
            aria-label="Birthday certificate"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={handleClose} aria-label="Close certificate">
              <X size={24} />
            </button>

            {downloadUrl && (
              <img
                src={downloadUrl}
                alt="Birthday height certificate"
                style={{ width: '100%', height: 'auto', maxHeight: '500px' }}
              />
            )}

            <div className="certificate-footer">
              <Download size={16} /> Download Certificate
            </div>

            <button className="primary-btn" onClick={handleClose}>
              Start New Certificate <Heart size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default CertificateGenerator;