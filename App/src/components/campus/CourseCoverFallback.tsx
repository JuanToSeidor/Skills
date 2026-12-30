/**
 * Cover of a course with no image: fills its (relative, overflow-hidden) parent.
 * Drawn with the theme variables, so it takes the colors of each workspace.
 */
export default function CourseCoverFallback() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 flex items-center justify-center"
      style={{
        backgroundColor: "var(--color-seidor-main)",
        backgroundImage: "radial-gradient(circle at 100% 0%, var(--color-info-main), transparent 65%)",
        color: "var(--color-seidor-main-text)",
      }}
    >
      <svg className="absolute inset-0 h-full w-full opacity-20" fill="none" stroke="currentColor" strokeWidth={1.5}>
        <circle cx="100%" cy="0" r="35%" />
        <circle cx="100%" cy="0" r="55%" />
        <circle cx="100%" cy="0" r="75%" />
      </svg>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={1.25}
        stroke="currentColor"
        className="relative h-2/5 max-h-20 opacity-90"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
        />
      </svg>
    </div>
  );
}
