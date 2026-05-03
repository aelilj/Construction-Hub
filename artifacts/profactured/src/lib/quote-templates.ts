export type TemplateId = "modern" | "minimal" | "luxury" | "classic" | "bold";

export type LogoPosition = "left" | "center" | "right";
export type LogoSize = "small" | "medium" | "large";
export type CompanyInfoPlacement = "beside" | "below";
export type CompanyInfoAlign = "left" | "center" | "right";
export type SectionSpacing = "small" | "medium" | "large";
export type DividerOverride = "template" | "none" | "thin" | "thick" | "accent";
export type FontSize = "small" | "normal" | "large";
export type SectionTitleStyle = "bold" | "underlined" | "accent";
export type SectionColumn = "full" | "left" | "right";

export interface QuoteTemplate {
  id: TemplateId;
  name: string;
  description: string;
  accent: string;
  dark: string;
  muted: string;
  light: string;
  border: string;
  headerBg: string;
  headerText: string;
  fontFamily: string;
  sectionLabelColor: string;
  sectionLabelBorder: string;
  totalBg: string;
  totalText: string;
  dividerStyle: "gradient" | "solid" | "double" | "dashed" | "thick";
  cardRadius: string;
}

export interface HeaderLayoutConfig {
  logoPosition: LogoPosition;
  logoSize: LogoSize;
  companyInfoPlacement: CompanyInfoPlacement;
  companyInfoAlign: CompanyInfoAlign;
}

export interface SpacingConfig {
  sectionSpacing: SectionSpacing;
  dividerStyle: DividerOverride;
}

export interface TypographyConfig {
  fontSize: FontSize;
  sectionTitleStyle: SectionTitleStyle;
}

export interface SectionConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
  column: SectionColumn;
}

export interface QuoteDesignConfig {
  templateId: TemplateId;
  sections: SectionConfig[];
  headerLayout: HeaderLayoutConfig;
  spacing: SpacingConfig;
  typography: TypographyConfig;
}

export const DEFAULT_SECTIONS: SectionConfig[] = [
  { id: "header",     label: "Header (Logo & Company Info)", visible: true, order: 0, column: "full" },
  { id: "clientInfo", label: "Client & Project Info",        visible: true, order: 1, column: "full" },
  { id: "scope",      label: "Scope of Work",                visible: true, order: 2, column: "full" },
  { id: "works",      label: "Works Included",               visible: true, order: 3, column: "full" },
  { id: "whyUs",      label: "Why Choose Us",                visible: true, order: 4, column: "full" },
  { id: "pricing",    label: "Pricing Summary",              visible: true, order: 5, column: "full" },
  { id: "payment",    label: "Payment Terms",                visible: true, order: 6, column: "full" },
  { id: "terms",      label: "Terms & Conditions",           visible: true, order: 7, column: "full" },
  { id: "signature",  label: "Signature Block",              visible: true, order: 8, column: "full" },
];

export const DEFAULT_HEADER_LAYOUT: HeaderLayoutConfig = {
  logoPosition: "left",
  logoSize: "medium",
  companyInfoPlacement: "beside",
  companyInfoAlign: "left",
};

export const DEFAULT_SPACING: SpacingConfig = {
  sectionSpacing: "medium",
  dividerStyle: "template",
};

export const DEFAULT_TYPOGRAPHY: TypographyConfig = {
  fontSize: "normal",
  sectionTitleStyle: "bold",
};

export const DEFAULT_DESIGN: QuoteDesignConfig = {
  templateId: "modern",
  sections: DEFAULT_SECTIONS,
  headerLayout: DEFAULT_HEADER_LAYOUT,
  spacing: DEFAULT_SPACING,
  typography: DEFAULT_TYPOGRAPHY,
};

export const TEMPLATES: Record<TemplateId, QuoteTemplate> = {
  modern: {
    id: "modern",
    name: "Modern Corporate",
    description: "Orange gradient accent, clean cards",
    accent: "#ea580c",
    dark: "#1f2937",
    muted: "#6b7280",
    light: "#f8fafc",
    border: "#e2e8f0",
    headerBg: "#ffffff",
    headerText: "#1f2937",
    fontFamily: "'Inter', sans-serif",
    sectionLabelColor: "#64748b",
    sectionLabelBorder: "#ea580c",
    totalBg: "#1f2937",
    totalText: "#ffffff",
    dividerStyle: "gradient",
    cardRadius: "8px",
  },
  minimal: {
    id: "minimal",
    name: "Minimal Clean",
    description: "Light grey tones, thin lines, pure whitespace",
    accent: "#374151",
    dark: "#111827",
    muted: "#9ca3af",
    light: "#fafafa",
    border: "#e5e7eb",
    headerBg: "#ffffff",
    headerText: "#111827",
    fontFamily: "'Inter', sans-serif",
    sectionLabelColor: "#9ca3af",
    sectionLabelBorder: "#d1d5db",
    totalBg: "#111827",
    totalText: "#ffffff",
    dividerStyle: "dashed",
    cardRadius: "4px",
  },
  luxury: {
    id: "luxury",
    name: "Luxury / Premium",
    description: "Deep navy & gold, elevated spacing",
    accent: "#b8964e",
    dark: "#0f172a",
    muted: "#64748b",
    light: "#fefdf8",
    border: "#e2d9c0",
    headerBg: "#0f172a",
    headerText: "#f8f4ea",
    fontFamily: "'Georgia', serif",
    sectionLabelColor: "#b8964e",
    sectionLabelBorder: "#b8964e",
    totalBg: "#0f172a",
    totalText: "#f8f4ea",
    dividerStyle: "double",
    cardRadius: "2px",
  },
  classic: {
    id: "classic",
    name: "Classic Contractor",
    description: "Blue & white, traditional business look",
    accent: "#1d4ed8",
    dark: "#1e3a5f",
    muted: "#6b7280",
    light: "#f0f4ff",
    border: "#dbeafe",
    headerBg: "#1e3a5f",
    headerText: "#ffffff",
    fontFamily: "'Inter', sans-serif",
    sectionLabelColor: "#1d4ed8",
    sectionLabelBorder: "#1d4ed8",
    totalBg: "#1e3a5f",
    totalText: "#ffffff",
    dividerStyle: "solid",
    cardRadius: "6px",
  },
  bold: {
    id: "bold",
    name: "Bold / High-Contrast",
    description: "Red & black, strong impact",
    accent: "#dc2626",
    dark: "#0a0a0a",
    muted: "#525252",
    light: "#f9f9f9",
    border: "#e5e5e5",
    headerBg: "#0a0a0a",
    headerText: "#ffffff",
    fontFamily: "'Inter', sans-serif",
    sectionLabelColor: "#dc2626",
    sectionLabelBorder: "#dc2626",
    totalBg: "#dc2626",
    totalText: "#ffffff",
    dividerStyle: "thick",
    cardRadius: "0px",
  },
};

export function parseDesignConfig(json: string | null | undefined): QuoteDesignConfig {
  try {
    const parsed = JSON.parse(json ?? "{}");
    const templateId: TemplateId = TEMPLATES[parsed.templateId as TemplateId]
      ? parsed.templateId
      : "modern";

    const savedSections: SectionConfig[] = Array.isArray(parsed.sections)
      ? parsed.sections
      : [];

    const merged = DEFAULT_SECTIONS.map(def => {
      const saved = savedSections.find(s => s.id === def.id);
      return saved ? { ...def, ...saved, column: (saved.column ?? def.column) as SectionColumn } : def;
    });

    const headerLayout: HeaderLayoutConfig = {
      ...DEFAULT_HEADER_LAYOUT,
      ...(parsed.headerLayout ?? {}),
    };

    const spacing: SpacingConfig = {
      ...DEFAULT_SPACING,
      ...(parsed.spacing ?? {}),
    };

    const typography: TypographyConfig = {
      ...DEFAULT_TYPOGRAPHY,
      ...(parsed.typography ?? {}),
    };

    return { templateId, sections: merged, headerLayout, spacing, typography };
  } catch {
    return DEFAULT_DESIGN;
  }
}

// ── Render helpers shared by design editor + print page ──

export const LOGO_SIZE_MAP: Record<LogoSize, number> = { small: 32, medium: 48, large: 64 };

export const SECTION_SPACING_MAP: Record<SectionSpacing, string> = {
  small: "10px",
  medium: "20px",
  large: "32px",
};

export const FONT_SCALE_MAP: Record<FontSize, number> = {
  small: 0.875,
  normal: 1,
  large: 1.125,
};

export function resolveDividerStyle(
  override: DividerOverride,
  templateStyle: QuoteTemplate["dividerStyle"]
): "none" | "thin" | "thick" | "accent" | "gradient" | "solid" | "double" | "dashed" {
  if (override === "template") return templateStyle;
  return override;
}

/** Group visible sections for 2-column pair rendering */
export interface RenderGroup {
  type: "single";
  section: SectionConfig;
}
export interface RenderPair {
  type: "pair";
  left: SectionConfig;
  right: SectionConfig;
}
export type RenderItem = RenderGroup | RenderPair;

export function groupSectionsForRender(sections: SectionConfig[]): RenderItem[] {
  const visible = [...sections]
    .filter(s => s.visible)
    .sort((a, b) => a.order - b.order);

  const result: RenderItem[] = [];
  const used = new Set<string>();

  for (let i = 0; i < visible.length; i++) {
    if (used.has(visible[i].id)) continue;
    const s = visible[i];
    if (s.column === "left") {
      const rightIdx = visible.findIndex((r, idx) => idx > i && r.column === "right" && !used.has(r.id));
      if (rightIdx !== -1) {
        result.push({ type: "pair", left: s, right: visible[rightIdx] });
        used.add(s.id);
        used.add(visible[rightIdx].id);
        continue;
      }
    }
    result.push({ type: "single", section: s });
    used.add(s.id);
  }
  return result;
}
