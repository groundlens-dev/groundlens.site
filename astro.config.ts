import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import expressiveCode from 'astro-expressive-code';
import spectre from './package/src';
import { spectreDark } from './src/ec-theme';

const config = defineConfig({
	site: 'https://groundlens.dev',
	output: 'static',
	integrations: [
        react(),
		expressiveCode({
			themes: [spectreDark],
		}),
		mdx(),
		sitemap(),
		spectre({
			name: 'GroundLens',
			themeColor: '#030E29',
			openGraph: {
				home: {
					title: 'GroundLens',
					description: 'GroundLens is a deterministic verification engine. Check figures, dates and structured fields against your sources. Apply your policy and keep signed evidence for AI assurance and governance.',
				},
				blog: {
					title: 'Blog',
					description: 'Research behind GroundLens: hallucination, grounding and verification of LLM answers.',
				},
				projects: {
				    title: 'Projects',
				    description: 'GroundLens, the deterministic verification engine, and the research it grew from.',
				},
			},
		}),
	],
});

export default config;
