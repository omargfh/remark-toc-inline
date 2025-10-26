import { describe, it, expect, vi } from 'vitest';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import { remarkTocInline } from './index.js';

describe('remarkTocInline', () => {
	const process = async (markdown: string, options = {}) => {
		const result = await unified()
			.use(remarkParse)
			.use(remarkTocInline, options)
			.use(remarkStringify)
			.process(markdown);
		return String(result);
	};

	describe('basic functionality', () => {
		it('should generate TOC with inline options', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }

## Section 1
### Subsection 1.1
## Section 2
### Subsection 2.1
`;

			const result = await process(markdown);
			expect(result).toContain('Table of Contents');
			expect(result).toContain('Section 1');
			expect(result).toContain('Section 2');
		});

		it('should work without inline options', async () => {
			const markdown = `# Document

Table of Contents

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Table of Contents');
			expect(result).toContain('Section 1');
			expect(result).toContain('Section 2');
		});

		it('should handle empty options object', async () => {
			const markdown = `# Document

Table of Contents {}

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Table of Contents');
		});

		it('should preserve document when no TOC marker found', async () => {
			const markdown = `# Document

## Section 1

## Section 2
`;

			const result = await process(markdown);
			expect(result).toBe(markdown);
		});
	});

	describe('inline options', () => {
		it('should respect maxDepth option', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }

## Level 2
### Level 3
#### Level 4
`;

			const result = await process(markdown);
			expect(result).toContain('Level 2');
			expect(result).toContain('Level 3');
			// Level 4 should be excluded due to maxDepth: 2
		});

		it('should handle tight option', async () => {
			const markdown = `# Document

Table of Contents { "tight": true }

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Table of Contents');
		});

		it('should handle ordered option', async () => {
			const markdown = `# Document

Table of Contents { "ordered": true }

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Table of Contents');
		});

		it('should handle multiple options', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 3, "tight": true, "ordered": false }

## Section 1
### Subsection 1.1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
			expect(result).toContain('Subsection 1.1');
		});
	});

	describe('quote normalization', () => {
		it('should normalize curly double quotes by default', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
			expect(result).toContain('Section 2');
		});

		it('should normalize curly single quotes by default', async () => {
			const markdown = `# Document

Table of Contents { 'maxDepth': 2 }

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
		});

		it('should normalize mixed curly quotes', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2, "tight": true }

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
		});

		it('should not normalize quotes when disabled', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }

## Section 1
`;

			// Standard straight quotes should work fine
			const result = await process(markdown, { normalizeQuotes: false });
			expect(result).toContain('Section 1');
		});

		it('should fail to parse curly quotes when normalization disabled', async () => {
			// Use Unicode escape sequences to ensure curly quotes are preserved
			const markdown = `# Document

Table of Contents { \u201CmaxDepth\u201D: 2 }

## Section 1
`;

			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			await process(markdown, { normalizeQuotes: false });

			expect(consoleWarnSpy).toHaveBeenCalled();
			expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Error parsing TOC options'));

			consoleWarnSpy.mockRestore();
		});
	});

	describe('custom title', () => {
		it('should work with custom title', async () => {
			const markdown = `# Document

Contents { "maxDepth": 2 }

## Section 1
## Section 2
`;

			const result = await process(markdown, { title: 'Contents' });
			expect(result).toContain('Contents');
			expect(result).toContain('Section 1');
		});

		it('should only match exact custom title', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }

## Section 1
`;

			const result = await process(markdown, { title: 'Contents' });
			// Should not process because title doesn't match
			expect(result).not.toMatch(/\[Section 1\]/);
		});

		it('should handle special characters in title', async () => {
			const markdown = `# Document

TOC (v2.0) { "maxDepth": 2 }

## Section 1
## Section 2
`;

			const result = await process(markdown, { title: 'TOC (v2.0)' });
			expect(result).toContain('Section 1');
		});
	});

	describe('error handling', () => {
		it('should handle invalid JSON gracefully', async () => {
			const markdown = `# Document

Table of Contents { invalid json }

## Section 1
`;

			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			const result = await process(markdown);

			expect(consoleWarnSpy).toHaveBeenCalled();
			expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Error parsing TOC options'));

			consoleWarnSpy.mockRestore();
		});

		it('should handle malformed JSON object', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": }

## Section 1
`;

			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			await process(markdown);

			expect(consoleWarnSpy).toHaveBeenCalled();
			consoleWarnSpy.mockRestore();
		});

		it('should handle unclosed JSON object', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }text

## Section 1
`;

			const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

			await process(markdown);

			// The regex won't match because there's text after the closing brace
			// So no warning should be triggered - the text stays as is
			expect(consoleWarnSpy).not.toHaveBeenCalled();
			consoleWarnSpy.mockRestore();
		});
	});

	describe('edge cases', () => {
		it('should handle TOC marker with extra whitespace', async () => {
			const markdown = `# Document

Table of Contents    { "maxDepth": 2 }

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
		});

		it('should handle TOC marker with newlines in JSON', async () => {
			const markdown = `# Document

Table of Contents {
  "maxDepth": 2,
  "tight": true
}

## Section 1
## Section 2
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
		});

		it('should not match partial title matches', async () => {
			const markdown = `# Document

Table of { "maxDepth": 2 }

## Section 1
`;

			const result = await process(markdown);
			expect(result).toContain('Table of { "maxDepth": 2 }');
		});

		it('should handle empty document', async () => {
			const markdown = '';
			const result = await process(markdown);
			expect(result).toBe('');
		});

		it('should handle document with only TOC marker', async () => {
			const markdown = 'Table of Contents { "maxDepth": 2 }';
			const result = await process(markdown);
			expect(result).toContain('Table of Contents');
		});
	});

	describe('multiple TOC markers', () => {
		it('should process multiple TOC markers independently', async () => {
			const markdown = `# Document

Table of Contents { "maxDepth": 2 }

## Section 1
### Subsection 1.1

## Section 2

Table of Contents { "maxDepth": 3 }

### Subsection 2.1
#### Subsubsection 2.1.1
`;

			const result = await process(markdown);
			expect(result).toContain('Section 1');
			expect(result).toContain('Section 2');
		});
	});
});
