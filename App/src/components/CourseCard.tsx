"use client";

import Image from "next/image";
import { Chip, Button } from "caralstable";

interface CourseCardProps {
  title: string;
  description: string;
  badge: string;
  duration: string;
  lessons: string;
  icon?: string | React.ReactNode;
  backgroundImage?: string;
  hazImage?: string;
  priority?: boolean;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  title,
  description,
  badge,
  duration,
  lessons,
  icon = "⭐",
  backgroundImage,
  hazImage,
  priority
}) => {
  const isComingSoon = badge === "Proximamente";

  return (
    <div className="rounded-lg shadow-md flex flex-col h-full overflow-hidden"
      style={{
        backgroundColor: "var(--color-container)",
        border: "1px solid var(--color-neutral-800)",
      }}>
      <div className="min-h-[150px] relative">
        {/* Background Image */}
        {backgroundImage && (
          <Image
            src={backgroundImage}
            alt={title}
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            style={{ objectFit: "cover" }}
          />
        )}

        {/* Haz de luz overlay */}
        <div style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          pointerEvents: "none",
          opacity: 0.8
        }}>

        </div>

        {/* Optional Icon (smaller and subtle if needed, but removed by default as requested) */}
        {!backgroundImage && (
          <div style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            color: "white",
            fontSize: "48px",
            zIndex: 2
          }}>
            <div style={{
              width: "64px",
              height: "64px",
              background: "rgba(255,255,255,0.1)",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center"
            }}>
              {typeof icon === "string" ? icon : icon}
            </div>
          </div>
        )}
      </div>

      <div className="p-4">
        <div style={{ marginBottom: "12px" }}>
          <Chip
            label={badge}
            variant={badge === "New" ? "success" : "default"}
            status={badge === "New" ? "success" : "none"}
            hasBorder={true}
          />
        </div>

        <h3 style={{ fontSize: "24px", fontWeight: 700, marginBottom: "12px", color: "var(--neutral-900)" }}>
          {title}
        </h3>

        <p style={{ fontSize: "16px", color: "var(--neutral-800)", marginBottom: "24px", lineHeight: 1.5 }}>
          {description}
        </p>

        <div style={{ marginTop: "auto", display: "flex", gap: "10px", marginBottom: "20px" }}>
          <Button variant="ghost" style={{ border: "1px solid #94a3b8", color: "var(--neutral-900)", flex: 1 }}>
            Mas info
          </Button>
          <Button variant="info" style={{ flex: 1 }} disabled={isComingSoon}>
            Empezar ahora
          </Button>
        </div>

        <div style={{ display: "flex", gap: "20px", fontSize: "14px", color: "var(--neutral-800)", fontWeight: 500 }}>
          <div className="flex gap-2 items-center">
            <Chip
              hasBorder={true}
              iconName="clock"
              justIcon={true}
            />
            <span>{duration}</span>
          </div>
          <div className="flex gap-2 items-center">
            <Chip
              hasBorder={true}
              iconName="book"
              variant="sakura"
              justIcon={true}
            />
            <span>{lessons}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
