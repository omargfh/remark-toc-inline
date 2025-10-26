import { visit } from 'unist-util-visit';
import type { Plugin } from 'unified';
import type { Root } from 'mdast';
import remarkToc from 'remark-toc';

export interface RemarkTocInlineOptions {
	/**
	 * Custom title/heading to match for TOC insertion
	 * @default "Table of Contents"
	 */
	title?: string;

	/**
	 * Whether to normalize curly quotes to straight quotes in JSON options
	 * Useful for handling copy-paste issues from rich text editors
	 * @default true
	 */
	normalizeQuotes?: boolean;
}

/**
 * Remark plugin to add per-page TOC options with inline configuration.
 *
 * Allows users to specify TOC options inline in their markdown:
 *
 * @example
 * Table of Contents { "maxDepth": 3, "tight": true }
 *
 * @param options - Plugin configuration options
 */
export const remarkTocInline: Plugin<[RemarkTocInlineOptions?], Root> = (options = {}) => {
	const { title = 'Table of Contents', normalizeQuotes = true } = options;

	return (tree) => {
		visit(tree, 'text', (node, index, parent) => {
			if (!parent) return;
			if (typeof index !== 'number') return;

			const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			const regex = new RegExp(`^${escapedTitle}\\s*(\\{[\\s\\S]+\\})$`);
			const tocOptionsMatch = node.value.match(regex);

			if (tocOptionsMatch && tocOptionsMatch[1]) {
				try {
					let optionsString = tocOptionsMatch[1].trim();

					if (normalizeQuotes) {
						optionsString = optionsString
							.replace(/[\u201C\u201D]/g, '"') // " "
							.replace(/[\u2018\u2019]/g, "'"); // ' '
					}

					const tocOptions = JSON.parse(optionsString);
					node.value = title;

					const tocPlugin = remarkToc({ heading: title, ...tocOptions });
					tocPlugin(tree);
				} catch (error) {
					console.warn(`Error parsing TOC options: ${error}`);
				}
			}
		});
	};
};

export default remarkTocInline;
