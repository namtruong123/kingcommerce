export const designTokens = {
  brand: {
    name: "Huy Phat Electronics",
    logo: {
      primary: "/images/hp-electronics-logo.png",
      transparent: "/images/hp-electronics-logo-transparent.png",
      minWidth: 132,
      clearSpace: "1x logo height",
    },
  },
  color: {
    primary: {
      50: "#eef3ff",
      100: "#dce7ff",
      500: "#4169e1",
      600: "#3157c9",
      700: "#2848a6",
    },
    accent: {
      50: "#fff7ed",
      100: "#ffedd5",
      500: "#ff9418",
      600: "#ea7b0b",
    },
    neutral: {
      0: "#ffffff",
      50: "#f8fafc",
      100: "#f1f5f9",
      200: "#e2e8f0",
      500: "#64748b",
      700: "#334155",
      900: "#0f172a",
      950: "#020617",
    },
    semantic: {
      success: "#059669",
      warning: "#d97706",
      danger: "#dc2626",
      info: "#0284c7",
    },
  },
  typography: {
    family: {
      sans: "Montserrat, Segoe UI, Arial, sans-serif",
      display: "Montserrat, Segoe UI, Arial, sans-serif",
    },
    weight: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    scale: {
      caption: { size: "12px", lineHeight: "18px", weight: 600 },
      body: { size: "14px", lineHeight: "22px", weight: 500 },
      bodyLarge: { size: "16px", lineHeight: "26px", weight: 500 },
      title: { size: "20px", lineHeight: "28px", weight: 600 },
      heading: { size: "28px", lineHeight: "36px", weight: 700 },
      display: { size: "44px", lineHeight: "52px", weight: 700 },
    },
  },
  spacing: {
    1: "4px",
    2: "8px",
    3: "12px",
    4: "16px",
    5: "20px",
    6: "24px",
    8: "32px",
    10: "40px",
    12: "48px",
    16: "64px",
  },
  radius: {
    xs: "4px",
    sm: "6px",
    md: "8px",
    lg: "12px",
    xl: "16px",
    pill: "999px",
  },
  shadow: {
    xs: "0 1px 2px rgba(15, 23, 42, 0.06)",
    sm: "0 4px 12px rgba(15, 23, 42, 0.08)",
    md: "0 10px 30px rgba(15, 23, 42, 0.08)",
    lg: "0 18px 44px rgba(30, 64, 175, 0.12)",
  },
  motion: {
    duration: {
      fast: "160ms",
      base: "220ms",
      slow: "360ms",
    },
    easing: {
      standard: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      exit: "cubic-bezier(0.4, 0, 1, 1)",
    },
  },
} as const;

export type DesignTokens = typeof designTokens;
