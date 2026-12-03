import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    // As cores dos estados (convite, resposta) estão definidas em lib/
    './src/lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // Paleta da landing page: papel quente, tinta e um único tom de destaque
        paper: '#FBF7F2',
        sand: '#F1E9DF',
        hairline: '#E4D9CB',
        ink: {
          DEFAULT: '#221C1A',
          soft: '#5B504B',
        },
        brand: {
          DEFAULT: '#A83A5A',
          dark: '#8C2F4A',
        },
        sage: '#4F6B55',
        // Rosa empoeirado para superfícies suaves (fundos, seleções, ilustrações)
        blush: {
          DEFAULT: '#F6E6EA',
          soft: '#FCF4F5',
          deep: '#E8C4CF',
        },
        // Página pública do evento: cores do convite escolhido (variáveis definidas em .ev-theme)
        ev: {
          bg: 'rgb(var(--ev-bg) / <alpha-value>)',
          ink: 'rgb(var(--ev-ink) / <alpha-value>)',
          names: 'rgb(var(--ev-names) / <alpha-value>)',
          accent: 'rgb(var(--ev-accent) / <alpha-value>)',
          label: 'rgb(var(--ev-label) / <alpha-value>)',
          'on-accent': 'rgb(var(--ev-on-accent) / <alpha-value>)',
          card: 'rgb(var(--ev-card) / var(--ev-card-alpha))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        serif: ['var(--font-serif)'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
        'ev-display': ['var(--ev-font-display)'],
        'ev-body': ['var(--ev-font-body)'],
        'ev-label': ['var(--ev-font-label)'],
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;

