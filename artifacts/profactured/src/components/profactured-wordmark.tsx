/**
 * ProFactured brand wordmark — scales perfectly at any font size.
 * The "t" in Factured is replaced by a real claw-hammer silhouette
 * matching the original logo: dark charcoal head with curved claw + red handle.
 */

interface Props {
  className?: string;
  light?: boolean; // true = white text for dark backgrounds
}

export function ProFacturedWordmark({ className = "", light = false }: Props) {
  const textColor = light ? "#ffffff" : "#3d1a14";
  const headColor = light ? "#cbd5e1" : "#2d3142";

  return (
    <span
      className={`inline-flex items-end font-black leading-none tracking-tight select-none ${className}`}
    >
      <span style={{ color: textColor }}>ProFac</span>

      {/* "t" replaced by claw hammer — scales with font-size via em units */}
      <span
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          margin: "0 0.04em",
          lineHeight: 0,
          paddingBottom: "0.08em",
        }}
        aria-hidden="true"
      >
        {/*
          Claw hammer head — viewBox 0 0 130 70
          Face (flat) on the LEFT, claw sweeps UP and RIGHT.
          Traced to match the original logo silhouette.
        */}
        <svg
          style={{ width: "1.05em", height: "0.56em", display: "block" }}
          viewBox="0 0 130 66"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill={headColor}
            d="
              M 4,62
              L 4,22
              Q 4,18 8,18
              L 60,18
              C 62,18 64,20 64,22

              C 70,14 82,6 96,4
              C 108,2 120,6 126,14
              Q 130,20 124,28
              C 116,24 104,24 96,30
              C 104,36 112,44 114,54
              Q 116,62 108,64
              C 100,56 90,50 82,50
              C 80,54 80,58 80,62

              L 80,66
              Q 80,66 76,66
              L 8,66
              Q 4,66 4,62
              Z
            "
          />
          {/*
            Hammer eye — the ellipse on the body where the handle fits,
            gives depth and authenticity.
          */}
          <ellipse cx="50" cy="42" rx="10" ry="6" fill={light ? "#6b7280" : "#1a1f2e"} />
        </svg>

        {/* Red handle — the vertical stroke of the "t" */}
        <span
          style={{
            display: "block",
            width: "0.17em",
            height: "0.72em",
            backgroundColor: "#cc1f1f",
            borderRadius: "1px 1px 2px 2px",
          }}
        />
      </span>

      <span style={{ color: textColor }}>ured</span>
    </span>
  );
}
