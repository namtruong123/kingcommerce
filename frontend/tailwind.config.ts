import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class", ""],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/layouts/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Montserrat", "Segoe UI", "Arial", "sans-serif"],
        display: ["Montserrat", "Segoe UI", "Arial", "sans-serif"],
      },
      colors: {
        // PRIMARY - HP Electronics blue
        primary: {
          DEFAULT: "#4169e1",
          hover: "#3157c9",
          50: "#eef3ff",
          100: "#dce7ff",
          200: "#bed0ff",
          300: "#94afff",
          400: "#6686f5",
          500: "#4169e1",
          600: "#3157c9",
          700: "#2848a6",
          800: "#243f86",
          900: "#22396c",
        },
        // ACCENT - HP Electronics orange
        accent: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#ff9418",
          600: "#ea7b0b",
          700: "#c26008",
          800: "#9a4d0e",
          900: "#7c4010",
        },
        // NEUTRAL - Premium neutral colors
        background: "#fafbfc",
        "bg-light": "#ffffff",
        "bg-dark": "#0f172a",
        "bg-darker": "#0a0f1d",
        border: "#e2e8f0",
        "border-light": "#f1f5f9",
        "border-subtle": "#e8ecf1",
        text: "#1e293b",
        "text-muted": "#64748b",
        "text-light": "#94a3b8",
        sidebar: "#0f172a",
        // Status colors (muted)
        success: "#059669",
        warning: "#d97706",
        error: "#dc2626",
        info: "#0284c7",
        // Neutral grays (zinc palette for better premium feel)
        zinc: {
          50: "#fafafa",
          100: "#f4f4f5",
          200: "#e4e4e7",
          300: "#d4d4d8",
          400: "#a1a1a6",
          500: "#71717a",
          600: "#52525b",
          700: "#3f3f46",
          800: "#27272a",
          900: "#18181b",
          950: "#09090b",
        },
      },
      spacing: {
        // Consistent spacing scale
        xs: "0.25rem",    // 4px
        sm: "0.5rem",     // 8px
        md: "1rem",       // 16px
        lg: "1.5rem",     // 24px
        xl: "2rem",       // 32px
        "2xl": "2.5rem",  // 40px
        "3xl": "3rem",    // 48px
        "4xl": "4rem",    // 64px
      },
      gap: {
        xs: "0.25rem",
        sm: "0.5rem",
        md: "1rem",
        lg: "1.5rem",
        xl: "2rem",
        "2xl": "2.5rem",
        "3xl": "3rem",
      },
      padding: {
        xs: "0.25rem",
        sm: "0.5rem",
        md: "1rem",
        lg: "1.5rem",
        xl: "2rem",
        "2xl": "2.5rem",
      },
      margin: {
        xs: "0.25rem",
        sm: "0.5rem",
        md: "1rem",
        lg: "1.5rem",
        xl: "2rem",
        "2xl": "2.5rem",
      },
      borderRadius: {
        xs: "0.25rem",
        sm: "0.375rem",
        md: "0.5rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
        full: "9999px",
      },
      boxShadow: {
        none: "none",
        // Subtle shadows
        xs: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
        sm: "0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.04)",
        md: "0 4px 8px -2px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.04)",
        // Premium shadows
        lg: "0 10px 24px -5px rgba(0, 0, 0, 0.08)",
        xl: "0 20px 40px -8px rgba(0, 0, 0, 0.1)",
        "2xl": "0 25px 50px -12px rgba(0, 0, 0, 0.12)",
        "3xl": "0 35px 60px -15px rgba(0, 0, 0, 0.15)",
        // Luxury shadows for cards
        premium: "0 10px 40px rgba(0, 0, 0, 0.08)",
        "premium-lg": "0 20px 50px rgba(0, 0, 0, 0.1)",
        "premium-xl": "0 30px 80px rgba(0, 0, 0, 0.12)",
        "hp-soft": "var(--shadow-soft)",
        "hp-lifted": "var(--shadow-lifted)",
        // Inner shadow
        inner: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.05)",
      },
      fontSize: {
        // Premium Typography System
        xs: ["0.75rem", { lineHeight: "1rem", letterSpacing: "0.01em" }],
        sm: ["0.875rem", { lineHeight: "1.25rem", letterSpacing: "0.005em" }],
        base: ["1rem", { lineHeight: "1.5rem", letterSpacing: "0em" }],
        lg: ["1.125rem", { lineHeight: "1.75rem", letterSpacing: "-0.005em" }],
        xl: ["1.25rem", { lineHeight: "1.75rem", letterSpacing: "-0.01em" }],
        "2xl": ["1.5rem", { lineHeight: "2rem", letterSpacing: "-0.01em" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem", letterSpacing: "-0.015em" }],
        "4xl": ["2.25rem", { lineHeight: "2.5rem", letterSpacing: "-0.02em" }],
        "5xl": ["3rem", { lineHeight: "1.2", letterSpacing: "-0.025em" }],
        "6xl": ["3.75rem", { lineHeight: "1.1", letterSpacing: "-0.03em" }],
        // Extra large for hero sections
        "7xl": ["4.5rem", { lineHeight: "1.1", letterSpacing: "-0.03em" }],
      },
      fontWeight: {
        light: "300",
        normal: "400",
        medium: "500",
        semibold: "600",
        bold: "700",
        extrabold: "700",
      },
      opacity: {
        0: "0",
        5: "0.05",
        10: "0.1",
        20: "0.2",
        30: "0.3",
        40: "0.4",
        50: "0.5",
        60: "0.6",
        70: "0.7",
        80: "0.8",
        90: "0.9",
        95: "0.95",
        100: "1",
      },
      animation: {
        "fade-in": "fadeIn 0.3s ease-in-out",
        "fade-in-up": "fadeInUp 0.5s ease-out",
        "slide-up": "slideUp 0.3s ease-out",
        "slide-down": "slideDown 0.3s ease-out",
        "slide-left": "slideLeft 0.3s ease-out",
        "slide-right": "slideRight 0.3s ease-out",
        "scale-in": "scaleIn 0.3s ease-out",
        "scale-up": "scaleUp 0.5s ease-out",
        "zoom": "zoom 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
        pulse: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        shimmer: "shimmer 2s infinite",
        "bounce-smooth": "bounceSmooth 3s ease-in-out infinite",
        "ds-enter": "fadeInUp var(--motion-slow) cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideDown: {
          "0%": { transform: "translateY(-10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        slideLeft: {
          "0%": { transform: "translateX(10px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        slideRight: {
          "0%": { transform: "translateX(-10px)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        scaleIn: {
          "0%": { transform: "scale(0.95)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        scaleUp: {
          "0%": { transform: "scale(0.9)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        zoom: {
          "0%": { transform: "scale(0.95) translateY(10px)", opacity: "0" },
          "100%": { transform: "scale(1) translateY(0)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
        bounceSmooth: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
      },
      backdropBlur: {
        xs: "2px",
        sm: "4px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
        "3xl": "24px",
      },
      // Add translate and scale utilities
      translate: {
        0.5: "2px",
        1.5: "6px",
        2.5: "10px",
      },
      scale: {
        98: ".98",
        99: ".99",
        101: "1.01",
        102: "1.02",
        105: "1.05",
      },
    },
  },
  plugins: [animate],
};

export default config;
