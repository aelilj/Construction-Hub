export type TemplateId = "modern" | "minimal" | "luxury" | "classic" | "bold";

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
  headerLayout: "side-by-side" | "centered" | "left-heavy";
}

export interface SectionConfig {
  id: string;
  label: string;
  visible: boolean;
  order: number;
}

export interface QuoteDesignConfig {
  templateId: TemplateId;
  sections: SectionConfig[];
}

export const DEFAULT_SECTIONS: SectionConfig[] = [
  { id: "header",      label: "Header (Logo & Company Info)", visible: true, order: 0 },
  { id: "clientInfo",  label: "Client & Project Info",        visible: true, order: 1 },
  { id: "scope",       label: "Scope of Work",                visible: true, order: 2 },
  { id: "works",       label: "Works Included",               visible: true, order: 3 },
  { id: "whyUs",       label: "Why Choose Us",                visible: true, order: 4 },
  { id: "pricing",     label: "Pricing Summary",              visible: true, order: 5 },
  { id: "payment",     label: "Payment Terms",                visible: true, order: 6 },
  { id: "terms",       label: "Terms & Conditions",           visible: true, order: 7 },
  { id: "signature",   label: "Signature Block",              visible: true, order: 8 },
];

export const DEFAULT_DESIGN: QuoteDesignConfig = {
  templateId: "modern",
  sections: DEFAULT_SECTIONS,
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
    headerLayout: "side-by-side",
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
    headerLayout: "side-by-side",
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
    headerLayout: "centered",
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
    headerLayout: "left-heavy",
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
    headerLayout: "side-by-side",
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

    // Merge saved sections with defaults (add new defaults not yet saved)
    const merged = DEFAULT_SECTIONS.map(def => {
      const saved = savedSections.find(s => s.id === def.id);
      return saved ?? def;
    });

    return { templateId, sections: merged };
  } catch {
    return DEFAULT_DESIGN;
  }
}
