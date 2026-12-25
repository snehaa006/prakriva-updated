import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1200px",
      },
    },
    extend: {
      // Where the sidebar and a twelve-column bento both fit. Matches `.bento`.
      screens: { xl: "1180px" },
      fontFamily: {
        // Rethink Sans for Latin; Anek Devanagari carries Hindi, Marathi,
        // Sanskrit and Nepali, and system faces the other scripts.
        sans: [
          '"Rethink Sans"',
          '"Anek Devanagari"',
          "system-ui",
          "-apple-system",
          '"Segoe UI"',
          '"Noto Sans"',
          "sans-serif",
        ],
        // The brand serif, for the landing page's headings only: the
        // wordmark is a serif, so the public face reads as the same family.
        serif: ['"Newsreader"', "Georgia", "serif"],
        display: ['"Rethink Sans"', '"Anek Devanagari"', "system-ui", "sans-serif"],
        // Kept for actual codes (patient IDs, licence numbers), nothing else.
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      // Nothing in the app goes under 12px.
      fontSize: {
        caption2: ["12px", { lineHeight: "15px" }],
        caption1: ["13px", { lineHeight: "18px" }],
        xs: ["13px", { lineHeight: "18px" }],
        footnote: ["14px", { lineHeight: "20px" }],
        sm: ["14.5px", { lineHeight: "20px" }],
        subhead: ["15px", { lineHeight: "22px" }],
        base: ["15.5px", { lineHeight: "24px" }],
        body: ["16px", { lineHeight: "25px" }],
        headline: ["16.5px", { lineHeight: "22px", fontWeight: "700", letterSpacing: "-0.01em" }],
        title3: ["18px", { lineHeight: "24px", fontWeight: "700", letterSpacing: "-0.015em" }],
        title2: ["23px", { lineHeight: "28px", fontWeight: "700", letterSpacing: "-0.025em" }],
        title1: ["28px", { lineHeight: "32px", fontWeight: "700", letterSpacing: "-0.03em" }],
        "large-title": ["34px", { lineHeight: "38px", fontWeight: "700", letterSpacing: "-0.035em" }],
        // The number on a tile.
        figure: ["clamp(2.5rem, 2.1rem + 1.4vw, 3.5rem)", { lineHeight: "0.95", fontWeight: "700", letterSpacing: "-0.05em" }],
        "figure-sm": ["clamp(1.75rem, 1.6rem + 0.6vw, 2.15rem)", { lineHeight: "1", fontWeight: "700", letterSpacing: "-0.04em" }],
        page: ["clamp(1.8rem, 1.45rem + 1.4vw, 2.5rem)", { lineHeight: "1.06", fontWeight: "700", letterSpacing: "-0.035em" }],
        "display-sm": ["clamp(1.8rem, 1.35rem + 1.8vw, 2.6rem)", { lineHeight: "1.08", letterSpacing: "-0.035em" }],
        "display-md": ["clamp(2.2rem, 1.5rem + 2.9vw, 3.75rem)", { lineHeight: "1.02", letterSpacing: "-0.04em" }],
        "display-lg": ["clamp(2.9rem, 1.6rem + 5.4vw, 6rem)", { lineHeight: "0.98", letterSpacing: "-0.045em" }],
      },
      colors: {
        tile: {
          rose: "hsl(var(--tile-rose))",
          marigold: "hsl(var(--tile-marigold))",
          lilac: "hsl(var(--tile-lilac))",
          leaf: "hsl(var(--tile-leaf))",
        },
        border: "hsl(var(--border))",
        "border-strong": "hsl(var(--border-strong))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        "background-elevated": "hsl(var(--background-elevated))",
        foreground: {
          DEFAULT: "hsl(var(--foreground))",
          secondary: "hsl(var(--foreground-secondary))",
          tertiary: "hsl(var(--foreground-tertiary))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
          soft: "hsl(var(--accent-soft))",
          "soft-foreground": "hsl(var(--accent-soft-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        gold: {
          DEFAULT: "hsl(var(--gold))",
          soft: "hsl(var(--gold-soft))",
          foreground: "hsl(var(--gold-foreground))",
        },
        marigold: "hsl(var(--marigold))",
        "leaf-soft": "hsl(var(--leaf-soft))",
        "lilac-soft": "hsl(var(--lilac-soft))",
        night: {
          DEFAULT: "hsl(var(--night))",
          raised: "hsl(var(--night-raised))",
          border: "hsl(var(--night-border))",
          foreground: "hsl(var(--night-foreground))",
          muted: "hsl(var(--night-muted))",
        },
        vata: "hsl(var(--vata))",
        pitta: "hsl(var(--pitta))",
        kapha: "hsl(var(--kapha))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))",
        info: "hsl(var(--info))",

        // Ramps. Pages reach for these by Tailwind's names, so remapping them
        // here is what keeps every badge and chart chip inside the palette.
        //   gray/slate  neutrals, tinted toward the berry
        //   rose/pink   berry: on track, selected, the brand
        //   coral       marigold: partial, needs a nudge
        //   plum        lilac: information
        gray: {
          50: "hsl(342 36% 97%)",
          100: "hsl(341 30% 94%)",
          200: "hsl(340 24% 89%)",
          300: "hsl(339 17% 79%)",
          400: "hsl(335 11% 60%)",
          500: "hsl(332 9% 44%)",
          600: "hsl(331 13% 33%)",
          700: "hsl(331 20% 24%)",
          800: "hsl(330 27% 17%)",
          900: "hsl(330 31% 13%)",
          950: "hsl(330 33% 9%)",
        },
        slate: {
          50: "hsl(342 36% 97%)",
          100: "hsl(341 30% 94%)",
          200: "hsl(340 24% 89%)",
          300: "hsl(339 17% 79%)",
          400: "hsl(335 11% 60%)",
          500: "hsl(332 9% 44%)",
          600: "hsl(331 13% 33%)",
          700: "hsl(331 20% 24%)",
          800: "hsl(330 27% 17%)",
          900: "hsl(330 31% 13%)",
          950: "hsl(330 33% 9%)",
        },
        pink: {
          50: "hsl(341 64% 97%)",
          100: "hsl(340 62% 93.5%)",
          200: "hsl(340 60% 87%)",
          300: "hsl(340 58% 76%)",
          400: "hsl(340 58% 61%)",
          500: "hsl(339 58% 49%)",
          600: "hsl(338 58% 41%)",
          700: "hsl(337 60% 33%)",
          800: "hsl(336 60% 25%)",
          900: "hsl(334 56% 19%)",
        },
        rose: {
          50: "hsl(341 64% 97%)",
          100: "hsl(340 62% 93.5%)",
          200: "hsl(340 60% 87%)",
          300: "hsl(340 58% 76%)",
          400: "hsl(340 58% 61%)",
          500: "hsl(339 58% 49%)",
          600: "hsl(338 58% 41%)",
          700: "hsl(337 60% 33%)",
          800: "hsl(336 60% 25%)",
          900: "hsl(334 56% 19%)",
        },
        plum: {
          50: "hsl(266 50% 97%)",
          100: "hsl(264 48% 93.5%)",
          200: "hsl(263 44% 87%)",
          300: "hsl(263 40% 76%)",
          400: "hsl(263 36% 64%)",
          500: "hsl(263 34% 54%)",
          600: "hsl(263 33% 45%)",
          700: "hsl(264 34% 36%)",
          800: "hsl(266 35% 28%)",
          900: "hsl(268 35% 21%)",
        },
        coral: {
          50: "hsl(40 90% 95.5%)",
          100: "hsl(39 86% 89%)",
          200: "hsl(38 84% 79%)",
          300: "hsl(37 82% 67%)",
          400: "hsl(37 80% 57%)",
          500: "hsl(33 82% 48%)",
          600: "hsl(30 84% 38%)",
          700: "hsl(28 82% 30%)",
          800: "hsl(26 76% 23%)",
          900: "hsl(24 70% 17%)",
        },
      },
      // Containers are 16px, the things inside them are 10 to 12px, so a nested
      // corner always sits inside the one around it.
      borderRadius: {
        none: "0px",
        sm: "8px",
        DEFAULT: "10px",
        md: "12px",
        lg: "14px",
        xl: "18px",
        "2xl": "24px",
        // Tiles and cards.
        "3xl": "30px",
        full: "9999px",
      },
      // Cast in night plum, never black. Resting tiles have neither border nor
      // shadow; a shadow means the thing is floating.
      boxShadow: {
        xs: "0 1px 2px 0 hsl(324 46% 12% / 0.05)",
        sm: "0 1px 2px 0 hsl(324 46% 12% / 0.06)",
        DEFAULT: "0 2px 6px -1px hsl(324 46% 12% / 0.08)",
        md: "0 6px 16px -6px hsl(324 46% 12% / 0.16)",
        lg: "0 14px 36px -12px hsl(324 46% 12% / 0.24)",
        xl: "0 24px 56px -18px hsl(324 46% 12% / 0.32)",
        glass: "0 14px 36px -12px hsl(324 46% 12% / 0.24)",
        glow: "0 8px 20px -8px hsl(338 58% 41% / 0.45)",
        "glow-gold": "0 8px 20px -8px hsl(338 58% 41% / 0.45)",
        lift: "0 14px 36px -12px hsl(324 46% 12% / 0.24)",
      },
      spacing: {
        control: "var(--control)",
        "control-sm": "var(--control-sm)",
        card: "var(--card-pad)",
        "page-x": "var(--page-x)",
        "page-y": "var(--page-y)",
        stack: "var(--stack)",
        "bottom-nav": "var(--bottom-nav)",
      },
      // --- Motion curves -------------------------------------------------
      // One family, borrowed from how iOS moves things: everything decelerates
      // into place. `ios` is the workhorse — a strong ease-out that starts at
      // full speed and settles, which is what makes a transition read as
      // momentum rather than as a timer counting down. The old value here was
      // `cubic-bezier(0.25, 0.1, 0.25, 1)`, CSS `ease` under another name: it
      // accelerates *into* the middle of the move, so every hover and every
      // panel arrived with a small mechanical lurch.
      //
      // `ios-spring` is for things that appear — sheets, dialogs, the chat
      // panel — and carries a deliberately tiny overshoot (~3%). It used to be
      // `cubic-bezier(0.34, 1.56, 0.64, 1)`, a 56% overshoot, which is a
      // cartoon bounce on anything the size of a modal.
      //
      // `ios-in` is the mirror, for things leaving: they should accelerate
      // away rather than decelerate into nothing.
      transitionTimingFunction: {
        // Also the DEFAULT, so the ~110 call sites that write a bare
        // `transition-colors` or `transition-all` — with no `ease-*` beside
        // it — pick up the app's curve instead of Tailwind's stock
        // `cubic-bezier(0.4, 0, 0.2, 1)`. That one change is most of why the
        // app moves consistently now.
        DEFAULT: "cubic-bezier(0.22, 1, 0.36, 1)",
        ios: "cubic-bezier(0.22, 1, 0.36, 1)",
        // Softer and longer-tailed — for larger travel (panels, sheets, page
        // transitions) where the full ease-out would look abrupt at the start.
        "ios-smooth": "cubic-bezier(0.16, 1, 0.3, 1)",
        "ios-spring": "cubic-bezier(0.32, 1.06, 0.36, 1)",
        "ios-in": "cubic-bezier(0.4, 0, 1, 1)",
        // Symmetrical, for state that toggles both ways (switches, tabs).
        "ios-in-out": "cubic-bezier(0.4, 0, 0.2, 1)",
      },
      // A short scale, so durations are picked rather than defaulted. The
      // rule of thumb they encode: the smaller the element and the shorter
      // its travel, the faster it should be — a 2px hover lift at 300ms feels
      // like syrup, and a full-height sheet at 150ms feels like a jump cut.
      //
      // Every duration in the app is named here rather than written inline as
      // `duration-[320ms]`. Two reasons, one of them non-obvious:
      //
      //   * the same three or four numbers were being retyped across a dozen
      //     files, and a motion system with a dozen durations has none;
      //   * `tailwindcss-animate` teaches `duration-*` to set
      //     `animation-duration` as well as `transition-duration`, which makes
      //     an *arbitrary* value ambiguous — Tailwind resolves the ambiguity by
      //     emitting nothing at all, so `duration-[320ms]` silently produces no
      //     CSS. Named values are unambiguous and emit both.
      transitionDuration: {
        // A bare `transition-colors` gets 200ms rather than Tailwind's 150ms —
        // long enough to read as a fade, short enough that a menu row still
        // highlights the instant it is pointed at.
        DEFAULT: "200ms",
        // Press feedback — must land inside the same frame budget as the tap.
        press: "110ms",
        // Hover tints, icon nudges, small state flips.
        quick: "180ms",
        // Cards, dropdowns, popovers, chips.
        base: "260ms",
        // Something closing. Always shorter than the matching entrance: nobody
        // waits on a thing they have already dismissed.
        exit: "220ms",
        // A section folding away — accordion, collapsible.
        collapse: "240ms",
        // A rail folding — the sidebar's width.
        fold: "280ms",
        // A panel settling into place — dialogs, toasts.
        settle: "320ms",
        // Panels, sheets, drawers, route changes.
        panel: "380ms",
        // A bar filling, a photo zooming: motion that *is* the content.
        sweep: "420ms",
      },
      keyframes: {
        // The recipe's edits: the old words struck, then the new ones written in.
        strike: { from: { backgroundSize: "0% 2px" }, to: { backgroundSize: "100% 2px" } },
        "write-in": {
          from: { opacity: "0", clipPath: "inset(0 100% 0 0)" },
          to: { opacity: "1", clipPath: "inset(0 0 0 0)" },
        },
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "rise-in": {
          // 10px, not 12: the reveal should read as the content settling into
          // place, not as it travelling in from somewhere else.
          from: { opacity: "0", transform: "translate3d(0, 10px, 0)" },
          to: { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        // Menus, popovers, dropdowns and selects: they grow out of their
        // trigger rather than appearing. The direction is carried entirely by
        // `transform-origin` (see src/lib/motion.ts), which is why there is no
        // translate here — one keyframe serves a surface opening in any of the
        // four directions, and none of them drift sideways on the way in.
        "surface-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        // Route changes. Deliberately tiny — 6px and a fade. A page that
        // slides a whole card-width on every navigation stops feeling fast.
        "page-in": {
          from: { opacity: "0", transform: "translate3d(0, 6px, 0)" },
          to: { opacity: "1", transform: "translate3d(0, 0, 0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "draw-stroke": {
          from: { strokeDashoffset: "1" },
          to: { strokeDashoffset: "0" },
        },
        breathe: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.025)" },
        },
        // The loading flower: each petal fills and empties in turn.
        petal: {
          "0%, 60%, 100%": { opacity: "0.35" },
          "25%": { opacity: "1" },
        },
        "message-in": {
          from: { opacity: "0", transform: "translate3d(0, 8px, 0) scale(0.99)" },
          to: { opacity: "1", transform: "translate3d(0, 0, 0) scale(1)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(0, -8px, 0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
      },
      // Durations here follow the same rule as the scale above: travel and
      // size set the duration. Entrances all use the ease-out family so they
      // decelerate into place; the looping ambient ones keep a symmetric
      // in-out curve, because a loop with an ease-out reads as a stutter.
      animation: {
        strike: "strike 380ms ease-out both",
        "write-in": "write-in 520ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "accordion-down": "accordion-down 0.26s cubic-bezier(0.22, 1, 0.36, 1)",
        "accordion-up": "accordion-up 0.22s cubic-bezier(0.4, 0, 1, 1)",
        "rise-in": "rise-in 0.55s cubic-bezier(0.16, 1, 0.3, 1) both",
        "fade-in": "fade-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both",
        "surface-in": "surface-in 0.2s cubic-bezier(0.22, 1, 0.36, 1) both",
        "page-in": "page-in 0.38s cubic-bezier(0.16, 1, 0.3, 1) both",
        "draw-stroke": "draw-stroke 1.2s cubic-bezier(0.65, 0, 0.35, 1) both",
        breathe: "breathe 5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        petal: "petal 1.6s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "message-in": "message-in 0.34s cubic-bezier(0.22, 1, 0.36, 1) both",
        shimmer: "shimmer 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        float: "float 5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "pulse-soft": "pulse-soft 3.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
