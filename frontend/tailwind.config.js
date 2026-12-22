/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			'brand-maroon': '#A22416',
  			'brand-maroon-hover': '#7E1B10',
  			'brand-orange': '#E8862D',
  			'brand-orange-hover': '#C96F1E',
  			'obsidian': '#FFFFFF',
  			'charcoal': '#F0F0F0',
  			'slate-subtle': '#E5E5E5',
  			'neon-maroon': '#A22416',
  			'neon-orange': '#E8862D',
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			}
  		},
  		fontFamily: {
  			'heading': ['Barlow Condensed', 'sans-serif'],
  			'body': ['DM Sans', 'sans-serif'],
  			'accent': ['Teko', 'sans-serif']
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)',
  			'2xl': '1rem',
  			'3xl': '1.5rem'
  		},
  		boxShadow: {
  			'neon-maroon': '0 0 20px rgba(162, 36, 22, 0.35)',
  			'neon-maroon-lg': '0 0 30px rgba(162, 36, 22, 0.5)',
  			'neon-orange': '0 0 20px rgba(232, 134, 45, 0.3)',
  			'card': '0 4px 16px -4px rgba(0, 0, 0, 0.08)',
  			'card-hover': '0 16px 32px -12px rgba(0, 0, 0, 0.12)',
  			'soft': '0 2px 12px rgba(0, 0, 0, 0.04)'
  		},
  		animation: {
  			'fade-in': 'fadeIn 0.5s ease-out forwards',
  			'fade-in-up': 'fadeInUp 0.6s ease-out forwards',
  			'pulse-glow': 'pulseGlow 2s ease-in-out infinite'
  		},
  		keyframes: {
  			fadeIn: {
  				'0%': { opacity: '0' },
  				'100%': { opacity: '1' }
  			},
  			fadeInUp: {
  				'0%': { opacity: '0', transform: 'translateY(20px)' },
  				'100%': { opacity: '1', transform: 'translateY(0)' }
  			},
  			pulseGlow: {
  				'0%, 100%': { boxShadow: '0 0 20px rgba(162, 36, 22, 0.35)' },
  				'50%': { boxShadow: '0 0 40px rgba(162, 36, 22, 0.5)' }
  			}
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}
