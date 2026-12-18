import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MetricsWidgetTheme } from '@/shared/interfaces';
import { ThemeProvider } from '@/shared/providers';
import { isValidColor } from '@/shared/utils/colors';

const read = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf8');
const rootVar = (t: string) =>
	document.documentElement.style.getPropertyValue(`--${t}`);
const mount = (theme: MetricsWidgetTheme) =>
	render(
		<ThemeProvider theme={theme}>
			<span />
		</ThemeProvider>,
	);

describe('host-following colour keywords', () => {
	it.each(['transparent', 'currentColor', 'CURRENTCOLOR'])(
		'accepts %s',
		(v) => expect(isValidColor(v)).toBe(true),
	);
	it('still rejects junk', () => {
		expect(isValidColor('not-a-colour')).toBe(false);
	});
	it('rejects inherit (invalid on :root)', () => {
		expect(isValidColor('inherit')).toBe(false);
		mount({ 'mw-color-typography': 'inherit' });
		expect(rootVar('mw-color-typography')).toBe('');
	});
});

describe('font scale validation', () => {
	it.each(['abc', '0', '-1'])('ignores %s', (v) => {
		mount({ 'mw-font-scale': v });
		expect(rootVar('mw-font-scale')).toBe('');
	});
});

describe('tick colour and font scale', () => {
	it('writes mw-chart-tick as a colour and mw-font-scale unvalidated', () => {
		mount({ 'mw-chart-tick': '#123456', 'mw-font-scale': '1.1' });
		expect(rootVar('mw-chart-tick')).toBe('#123456');
		expect(rootVar('mw-font-scale')).toBe('1.1');
	});
	it('defaults keep the unthemed output identical', () => {
		const css = read('src/index.css');
		expect(css).toContain('--mw-chart-tick: #666;');
		expect(css).toContain('--mw-font-scale: 1;');
		expect(css).toContain('--text-xs: calc(0.75rem * var(--mw-font-scale, 1))');
		expect(read('src/widgets/MeasuresTab/MeasureTick.tsx')).toContain(
			"var(--mw-chart-tick, #666)",
		);
		expect(read('src/widgets/TimelineTab/BucketTick.tsx')).toContain(
			"var(--mw-chart-tick, #666)",
		);
	});
});
