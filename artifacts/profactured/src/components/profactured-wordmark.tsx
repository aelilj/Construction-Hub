/**
 * ProFactured brand wordmark rendered entirely in HTML/SVG.
 * Scales perfectly at any size — apply Tailwind text-* classes to control size.
 * The "t" in Factured is replaced by a hammer: dark head + red handle.
 */

interface Props {
  className?: string;
  light?: boolean; // true = white text for dark backgrounds
}

export function ProFacturedWordmark({ className = "", light = false }: Props) {
  const textColor = light ? "#ffffff" : "#3d1a14";
  const hammerColor = light ? "#d1d5db" : "#1f2937";

  return (
    <span
      dir="ltr"
      className={`inline-flex items-center font-black leading-none tracking-tight select-none ${className}`}
    >
      <span style={{ color: textColor }}>ProFac</span>

      {/* "t" replaced by hammer */}
      <span
        className="inline-flex flex-col items-center"
        style={{ margin: "0 0.03em", lineHeight: 0 }}
        aria-hidden="true"
      >
        {/* Hammer head */}
        <svg
          style={{ width: "0.55em", height: "0.28em", display: "block" }}
          viewBox="0 0 22 11"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="0" y="1" width="22" height="8.5" rx="2" fill={hammerColor} />
          <rect x="14" y="0" width="8" height="11" rx="1.5" fill={hammerColor} />
        </svg>
        {/* Red handle = vertical stroke of the "t" */}
        <span
          style={{
            display: "block",
            width: "0.13em",
            height: "0.7em",
            backgroundColor: "#dc2626",
            borderRadius: "1px",
          }}
        />
      </span>

      <span style={{ color: textColor }}>ured</span>
    </span>
  );
}
