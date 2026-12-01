"use client";

import React, { useEffect, useRef } from "react";
import { Button } from "caralstable";

interface GameSuccessScreenProps {
  xpEarned: number;
  maxStreak: number;
  totalTimeSeconds: number;
  onRepeat: () => void;
  onComplete: () => void;
}

export default function GameSuccessScreen({
  xpEarned = 10,
  maxStreak = 0,
  totalTimeSeconds = 0,
  onRepeat,
  onComplete,
}: GameSuccessScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Format seconds as MM:SS
  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.offsetWidth || 640);
    let height = (canvas.height = canvas.offsetHeight || 600);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth || 640;
      height = canvas.height = canvas.offsetHeight || 600;
    };
    window.addEventListener("resize", handleResize);

    const colors = ["#f88a00", "#44ca9f", "#0191ff", "#ff4a4a", "#ffcc00", "#d144ff"];
    
    interface Particle {
      x: number;
      y: number;
      size: number;
      color: string;
      speedX: number;
      speedY: number;
      rotation: number;
      rotationSpeed: number;
      opacity: number;
      gravity: number;
      friction: number;
      type: "burst" | "rain";
    }

    const particles: Particle[] = [];

    // Create initial burst from bottom-left and bottom-right
    const createBurst = () => {
      const burstCount = 50; // particles per corner
      for (let i = 0; i < burstCount; i++) {
        // Bottom left corner shooting up and right
        particles.push({
          x: 0,
          y: height,
          size: Math.random() * 8 + 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          speedX: Math.random() * 12 + 6,
          speedY: -(Math.random() * 14 + 10),
          rotation: Math.random() * 360,
          rotationSpeed: Math.random() * 8 - 4,
          opacity: 1,
          gravity: 0.3,
          friction: 0.97,
          type: "burst",
        });

        // Bottom right corner shooting up and left
        particles.push({
          x: width,
          y: height,
          size: Math.random() * 8 + 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          speedX: -(Math.random() * 12 + 6),
          speedY: -(Math.random() * 14 + 10),
          rotation: Math.random() * 360,
          rotationSpeed: Math.random() * 8 - 4,
          opacity: 1,
          gravity: 0.3,
          friction: 0.97,
          type: "burst",
        });
      }
    };

    // Create gentle rain particles
    const rainCount = 40;
    for (let i = 0; i < rainCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * -height,
        size: Math.random() * 6 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedX: Math.random() * 2 - 1,
        speedY: Math.random() * 2 + 1,
        rotation: Math.random() * 360,
        rotationSpeed: Math.random() * 4 - 2,
        opacity: Math.random() * 0.4 + 0.5,
        gravity: 0,
        friction: 1,
        type: "rain",
      });
    }

    // Trigger initial burst
    createBurst();

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        if (p.type === "burst") {
          p.speedY += p.gravity;
          p.speedX *= p.friction;
          p.speedY *= p.friction;
          p.x += p.speedX;
          p.y += p.speedY;
          p.rotation += p.rotationSpeed;
          p.opacity -= 0.007; // slowly fade out burst particles

          if (p.opacity <= 0) {
            particles.splice(i, 1);
            continue;
          }
        } else {
          // Rain
          p.x += p.speedX;
          p.y += p.speedY;
          p.rotation += p.rotationSpeed;

          // Recycle rain particles
          if (p.y > height) {
            p.y = -20;
            p.x = Math.random() * width;
            p.speedY = Math.random() * 2 + 1;
            p.speedX = Math.random() * 2 - 1;
          }
        }

        // Draw particle
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.opacity);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div
      className="bg-seidor-main rounded-3xl overflow-hidden shadow-2xl relative w-full max-w-2xl mx-auto p-8 flex flex-col items-center justify-center gap-8 min-h-[600px] border border-[#0d245c] text-white select-none animate-fade-in font-sans"
    >
      {/* Confetti Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0 rounded-3xl"
        style={{ mixBlendMode: "screen" }}
      />

      {/* Trophy Section */}
      <div className="relative z-10 w-[220px] md:w-[280px] aspect-square flex items-center justify-center animate-bounce">
        <img
          src="/img/trophy.png"
          alt="Copa del Éxito"
          className="w-full h-full object-contain filter drop-shadow-[0_8px_16px_rgba(248,138,0,0.3)]"
        />
      </div>

      {/* Title */}
      <div className="relative z-10 flex flex-col gap-1 text-center">
        <h2 className="text-3xl md:text-5xl font-black text-[#f88a00] tracking-tight leading-tight uppercase font-sans">
          ¡Lección completada!
        </h2>
        <p className="text-slate-350 text-sm md:text-base font-medium">
          Has completado todas las actividades con éxito.
        </p>
      </div>

      {/* Stats Summary Section */}
      <div className="relative z-10 grid grid-cols-3 gap-4 w-full max-w-lg mt-2">
        {/* Total XP Card */}
        <div className="bg-[#f88a00] p-1 flex flex-col gap-1.5 items-center rounded-xl shadow-md border border-[#ffa733]/25">
          <span className="font-extrabold text-[13px] md:text-sm text-white uppercase tracking-wider select-none py-0.5">
            Total xp
          </span>
          <div className="bg-seidor-main py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 w-full shrink-0">
            <img src="/img/bolt.svg" alt="Bolt icon" className="w-5 h-5 md:w-6 md:h-6 object-contain" />
            <span className="font-black text-[#f88a00] text-base md:text-lg tracking-tight leading-none">
              +{xpEarned}
            </span>
          </div>
        </div>

        {/* Correct Streak Card (Increíble) */}
        <div className="bg-[#44ca9f] p-1 flex flex-col gap-1.5 items-center rounded-xl shadow-md border border-[#64e4b9]/25">
          <span className="font-extrabold text-[13px] md:text-sm text-white uppercase tracking-wider select-none py-0.5">
            Increíble
          </span>
          <div className="bg-seidor-main py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 w-full shrink-0">
            <img src="/img/flag.svg" alt="Flag icon" className="w-5 h-5 md:w-6 md:h-6 object-contain" />
            <span className="font-black text-[#44ca9f] text-base md:text-lg tracking-tight leading-none">
              {maxStreak}
            </span>
          </div>
        </div>

        {/* Elapsed Time Card (Veloz) */}
        <div className="bg-info-main p-1 flex flex-col gap-1.5 items-center rounded-xl shadow-md border border-info-light">
          <span className="font-extrabold text-[13px] md:text-sm text-white uppercase tracking-wider select-none py-0.5">
            Veloz
          </span>
          <div className="bg-seidor-main py-2.5 px-3 rounded-lg flex items-center justify-center gap-1.5 w-full shrink-0">
            <img src="/img/clock.svg" alt="Clock icon" className="w-5 h-5 md:w-6 md:h-6 object-contain" />
            <span className="font-black text-info-main text-base md:text-lg tracking-tight leading-none">
              {formatTime(totalTimeSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons Section */}
      <div className="relative z-10 flex gap-4 w-full max-w-lg mt-4">
        {/* Repetir button */}
        <button
          onClick={onRepeat}
          className="flex-1 h-14 bg-[#99d3ff]/90 border border-[#006abb] hover:bg-[#99d3ff] active:scale-[0.98] transition-all rounded-xl font-bold text-[#006abb] text-base shadow-lg flex items-center justify-center"
        >
          Repetir
        </button>

        {/* Siguiente Lección button */}
        <button
          onClick={onComplete}
          className="flex-1 h-14 bg-info-main hover:bg-info-hard active:scale-[0.98] transition-all rounded-xl font-bold text-white text-base shadow-lg flex items-center justify-center"
        >
          Siguiente lección
        </button>
      </div>

      {/* Styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}} />
    </div>
  );
}
