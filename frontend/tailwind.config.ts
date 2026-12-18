import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			fontFamily: {
				sans: ['"Atkinson Hyperlegible Next"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
				display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
			},
			colors: {
				// NovaLearn palette. The stock blue / indigo / gray / green scales are
				// remapped so every page that already uses them inherits the design system.
				ink: { DEFAULT: '#161A33', soft: '#232848', line: '#343A63' },
				fog: '#F3F4F8',
				nova: { DEFAULT: '#FFB547', soft: '#FFE3B3', deep: '#9A5F12' },
				blue: { 50: '#F0F2FD', 100: '#E0E4FA', 200: '#C4CBF4', 300: '#9DA8EB', 400: '#7180E0', 500: '#5161D6', 600: '#3D4BC7', 700: '#323DA6', 800: '#2B3486', 900: '#262D6A', 950: '#181C42' },
				indigo: { 50: '#F0F2FD', 100: '#E0E4FA', 200: '#C4CBF4', 300: '#9DA8EB', 400: '#7180E0', 500: '#5161D6', 600: '#3D4BC7', 700: '#323DA6', 800: '#2B3486', 900: '#262D6A', 950: '#181C42' },
				gray: { 50: '#F6F7FA', 100: '#EDEFF5', 200: '#DDE1EC', 300: '#C4C9DA', 400: '#9399B2', 500: '#6B7190', 600: '#50566F', 700: '#3C4157', 800: '#282C40', 900: '#161A33', 950: '#0E1124' },
				green: { 50: '#EDF8F3', 100: '#D3F0E3', 200: '#A8E0C8', 300: '#73CBA7', 400: '#45B386', 500: '#2F9E76', 600: '#24855F', 700: '#1E6B4E', 800: '#1A5540', 900: '#164636', 950: '#0C2A20' },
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
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			borderRadius: {
				'2xl': 'calc(var(--radius) + 10px)',
				xl: 'calc(var(--radius) + 4px)',
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
