import { useEffect, useRef } from 'react';

type ResultCupProps = {
  amount: number; // 0..1000 ml
  winner?: boolean;
  label?: string;
};

export function ResultCup({ amount, winner = false, label }: ResultCupProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 160;
    const H = 220;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const targetFrac = Math.max(0, Math.min(1, amount / 1000));
    let currentFrac = 0;
    let rafId = 0;
    const start = performance.now();

    const bubbles = Array.from({ length: 14 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + Math.random() * 2.1,
      speed: 0.14 + Math.random() * 0.25,
      wobble: Math.random() * Math.PI * 2,
    }));

    const drawCup = (now: number) => {
      const t = (now - start) / 1000;
      const ease = 1 - Math.pow(1 - Math.min(1, t / 0.85), 3);
      currentFrac = targetFrac * ease;

      ctx.clearRect(0, 0, W, H);

      const topY = 38;
      const botY = 196;
      const topHalfW = 56;
      const botHalfW = 39;
      const cx = W / 2;

      const xAtY = (y: number) => {
        const f = (y - topY) / (botY - topY);
        return topHalfW + (botHalfW - topHalfW) * f;
      };

      // Ground shadow
      const shadowGrad = ctx.createRadialGradient(cx, botY + 8, 6, cx, botY + 8, 56);
      shadowGrad.addColorStop(0, winner ? 'rgba(250, 204, 21, 0.42)' : 'rgba(2, 12, 27, 0.65)');
      shadowGrad.addColorStop(1, 'rgba(2, 12, 27, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(cx, botY + 9, 54, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cup inner wall path for clipping water
      const innerTopY = topY + 6;
      const innerBotY = botY - 12;
      const innerTopHW = topHalfW - 4;
      const innerBotHW = botHalfW - 4;

      const traceInnerCup = () => {
        ctx.beginPath();
        ctx.moveTo(cx - innerTopHW, innerTopY);
        ctx.lineTo(cx + innerTopHW, innerTopY);
        ctx.lineTo(cx + innerBotHW, innerBotY);
        ctx.quadraticCurveTo(cx, innerBotY + 8, cx - innerBotHW, innerBotY);
        ctx.closePath();
      };

      // Back subtle glass tint
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - topHalfW, topY);
      ctx.lineTo(cx + topHalfW, topY);
      ctx.lineTo(cx + botHalfW, botY);
      ctx.quadraticCurveTo(cx, botY + 9, cx - botHalfW, botY);
      ctx.closePath();
      const glassBack = ctx.createLinearGradient(cx - topHalfW, topY, cx + topHalfW, botY);
      glassBack.addColorStop(0, 'rgba(215, 245, 255, 0.22)');
      glassBack.addColorStop(0.28, 'rgba(120, 200, 230, 0.06)');
      glassBack.addColorStop(0.75, 'rgba(180, 235, 255, 0.05)');
      glassBack.addColorStop(1, 'rgba(240, 252, 255, 0.24)');
      ctx.fillStyle = glassBack;
      ctx.fill();
      ctx.restore();

      // Liquid inside cup
      if (currentFrac > 0.005) {
        const surfaceY = innerBotY - (innerBotY - (innerTopY + 10)) * currentFrac;
        const surfHW = xAtY(surfaceY) - 4;

        ctx.save();
        traceInnerCup();
        ctx.clip();

        // Main liquid body gradient
        const waterGrad = ctx.createLinearGradient(cx - surfHW, surfaceY, cx + surfHW, innerBotY + 6);
        if (winner) {
          waterGrad.addColorStop(0, 'rgba(255, 244, 179, 0.94)');
          waterGrad.addColorStop(0.35, 'rgba(245, 197, 83, 0.9)');
          waterGrad.addColorStop(0.75, 'rgba(202, 138, 40, 0.92)');
          waterGrad.addColorStop(1, 'rgba(146, 86, 16, 0.96)');
        } else {
          waterGrad.addColorStop(0, 'rgba(186, 246, 255, 0.88)');
          waterGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.82)');
          waterGrad.addColorStop(0.78, 'rgba(14, 116, 144, 0.88)');
          waterGrad.addColorStop(1, 'rgba(8, 70, 99, 0.94)');
        }

        ctx.fillStyle = waterGrad;
        ctx.beginPath();
        ctx.moveTo(cx - surfHW - 2, surfaceY);
        const wave = Math.sin(t * 2.8) * 1.8;
        ctx.quadraticCurveTo(cx, surfaceY + 4 + wave, cx + surfHW + 2, surfaceY);
        ctx.lineTo(cx + innerBotHW + 2, innerBotY + 12);
        ctx.lineTo(cx - innerBotHW - 2, innerBotY + 12);
        ctx.closePath();
        ctx.fill();

        // Rising bubbles
        ctx.fillStyle = winner ? 'rgba(255, 250, 220, 0.65)' : 'rgba(224, 252, 255, 0.62)';
        bubbles.forEach((b) => {
          const by = (b.y - t * b.speed) % 1;
          const normY = by < 0 ? by + 1 : by;
          const py = surfaceY + 6 + normY * Math.max(0, innerBotY - surfaceY - 8);
          if (py > surfaceY + 3 && py < innerBotY) {
            const halfW = xAtY(py) - 10;
            const px = cx + (b.x * 2 - 1) * halfW + Math.sin(t * 3 + b.wobble) * 2;
            ctx.beginPath();
            ctx.arc(px, py, b.r, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        ctx.restore();

        // Glowing top meniscus ellipse
        ctx.save();
        const menGrad = ctx.createRadialGradient(cx - 8, surfaceY - 1, 2, cx, surfaceY, surfHW);
        if (winner) {
          menGrad.addColorStop(0, 'rgba(255, 255, 232, 0.96)');
          menGrad.addColorStop(0.6, 'rgba(252, 211, 77, 0.85)');
          menGrad.addColorStop(1, 'rgba(217, 155, 38, 0.9)');
        } else {
          menGrad.addColorStop(0, 'rgba(240, 254, 255, 0.95)');
          menGrad.addColorStop(0.65, 'rgba(125, 211, 252, 0.78)');
          menGrad.addColorStop(1, 'rgba(14, 165, 233, 0.86)');
        }
        ctx.fillStyle = menGrad;
        ctx.beginPath();
        ctx.ellipse(cx, surfaceY, surfHW, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = winner ? 'rgba(255, 251, 210, 0.95)' : 'rgba(224, 252, 255, 0.9)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }

      // Heavy glass base refraction
      const baseGrad = ctx.createLinearGradient(cx - botHalfW, botY - 12, cx + botHalfW, botY + 4);
      baseGrad.addColorStop(0, 'rgba(224, 250, 255, 0.42)');
      baseGrad.addColorStop(0.5, winner ? 'rgba(252, 211, 77, 0.25)' : 'rgba(125, 211, 252, 0.22)');
      baseGrad.addColorStop(1, 'rgba(224, 250, 255, 0.42)');
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.moveTo(cx - botHalfW, botY - 10);
      ctx.quadraticCurveTo(cx, botY - 4, cx + botHalfW, botY - 10);
      ctx.lineTo(cx + botHalfW, botY);
      ctx.quadraticCurveTo(cx, botY + 8, cx - botHalfW, botY);
      ctx.closePath();
      ctx.fill();

      // Subtle vertical specular glass reflections
      ctx.save();
      const leftRefl = ctx.createLinearGradient(cx - topHalfW + 8, topY, cx - topHalfW + 19, topY);
      leftRefl.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
      leftRefl.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = leftRefl;
      ctx.beginPath();
      ctx.moveTo(cx - topHalfW + 9, topY + 12);
      ctx.lineTo(cx - topHalfW + 18, topY + 12);
      ctx.lineTo(cx - botHalfW + 13, botY - 12);
      ctx.lineTo(cx - botHalfW + 6, botY - 12);
      ctx.closePath();
      ctx.fill();

      const rightRefl = ctx.createLinearGradient(cx + topHalfW - 14, topY, cx + topHalfW - 6, topY);
      rightRefl.addColorStop(0, 'rgba(255, 255, 255, 0)');
      rightRefl.addColorStop(1, 'rgba(255, 255, 255, 0.34)');
      ctx.fillStyle = rightRefl;
      ctx.beginPath();
      ctx.moveTo(cx + topHalfW - 13, topY + 14);
      ctx.lineTo(cx + topHalfW - 7, topY + 14);
      ctx.lineTo(cx + botHalfW - 6, botY - 14);
      ctx.lineTo(cx + botHalfW - 11, botY - 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Etched measurement ticks
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.32)';
      ctx.lineWidth = 1;
      [0.25, 0.5, 0.75].forEach((f) => {
        const ty = innerBotY - (innerBotY - (innerTopY + 10)) * f;
        const hw = xAtY(ty);
        ctx.beginPath();
        ctx.moveTo(cx + hw - 14, ty);
        ctx.lineTo(cx + hw - 6, ty);
        ctx.stroke();
      });

      // Outer glass edge stroke
      ctx.strokeStyle = winner ? 'rgba(254, 240, 138, 0.85)' : 'rgba(224, 250, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - topHalfW, topY);
      ctx.lineTo(cx - botHalfW, botY);
      ctx.quadraticCurveTo(cx, botY + 9, cx + botHalfW, botY);
      ctx.lineTo(cx + topHalfW, topY);
      ctx.stroke();

      // Crisp top rim ellipse
      ctx.fillStyle = 'rgba(230, 252, 255, 0.16)';
      ctx.strokeStyle = winner ? 'rgba(254, 249, 195, 0.95)' : 'rgba(236, 254, 255, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, topY, topHalfW, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      rafId = requestAnimationFrame(drawCup);
    };

    rafId = requestAnimationFrame(drawCup);
    return () => cancelAnimationFrame(rafId);
  }, [amount, winner]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 160, height: 220 }}
      className={winner ? 'drop-shadow-[0_0_24px_rgba(250,204,21,0.55)]' : 'drop-shadow-[0_14px_20px_rgba(2,12,27,0.5)]'}
      aria-label={label ?? `Glass cup with ${amount} ml of water`}
    />
  );
}
