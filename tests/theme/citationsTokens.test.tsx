import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MetricsWidgetTheme } from '@/shared/interfaces';
import { ThemeProvider } from '@/shared/providers';

const css = readFileSync(resolve(__dirname, '../../src/index.css'), 'utf8');
const readme = readFileSync(resolve(__dirname, '../../README.md'), 'utf8');
const rootVar = (token: string) =>
	document.documentElement.style.getPropertyValue(`--${token}`);
const mount = (theme: MetricsWidgetTheme) =>
	render(
		<ThemeProvider theme={theme}>
			<span />
		</ThemeProvider>,
	);

describe('the Citations tokens', () => {
	it.each([
		'mw-chart-citations',
		'mw-color-link',
	])('%s has a default, is documented and is written as a colour', (token) => {
		expect(css).toMatch(new RegExp(`--${token}: [^;]+;`));
		expect(readme).toContain(token);

		mount({ [token]: '#123456' } as MetricsWidgetTheme);
		expect(rootVar(token)).toBe('#123456');
	});

	it.each([
		'mw-chart-citations',
		'mw-color-link',
	])('%s ignores a value that is not a colour', (token) => {
		mount({ [token]: 'not-a-colour' } as MetricsWidgetTheme);
		expect(rootVar(token)).toBe('');
	});

	it('bridges the link colour to a utility class', () => {
		expect(css).toContain('--color-link: var(--mw-color-link);');
	});
});
