/** @type {import('tailwindcss').Config} */
// Design tokens relevés sur les maquettes Figma VéloSF.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Bebas Neue"', 'Poppins', 'sans-serif'],
      },
      colors: {
        // Bleu nuit : textes, boutons primaires, panneaux sombres
        ink: {
          DEFAULT: '#1f2a44',
          900: '#1e2943',
          950: '#13232f',
          muted: '#5b6478',
          subtle: '#848b9a',
          faint: '#adb1bb',
        },
        // Vert VéloSF : actions positives, accents
        brand: {
          DEFAULT: '#2ecc71',
          hover: '#29b965',
          logo: '#0be068',
          soft: '#eafaf1',
          ring: '#96e5b8',
        },
        page: '#f7f8f5',
        line: {
          DEFAULT: '#dde1d8',
          soft: '#eef0eb',
        },
        map: '#e9eee5',
        danger: {
          DEFAULT: '#db2626',
          soft: '#fdecec',
        },
        warning: {
          DEFAULT: '#ff8a3d',
          bg: '#fff4ec',
          line: '#ffd1b0',
        },
        info: '#2563eb',
        violet: '#8b5cf6',
      },
      borderRadius: {
        card: '28px',
      },
      boxShadow: {
        card: '0 30px 60px -30px rgba(31, 42, 68, 0.25)',
        cta: '0 10px 24px -12px rgba(46, 204, 113, 0.7)',
        pop: '0 20px 40px -20px rgba(31, 42, 68, 0.35)',
      },
    },
  },
  plugins: [],
};
