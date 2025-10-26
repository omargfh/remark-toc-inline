import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkTocInline from './dist/index.js';
import remarkStringify from 'remark-stringify';

const markdown = `
# My Documentation

Table of Contents { "maxDepth": 3, "tight": true }

## Introduction

This is the introduction section.

### Getting Started

How to get started.

### Installation

How to install.

## Usage

How to use the library.

### Basic Usage

Basic examples.

### Advanced Usage

Advanced examples.

## API Reference

API documentation.
`;

const processor = unified()
	.use(remarkParse)
	.use(remarkTocInline, {
		title: 'Table of Contents',
		normalizeQuotes: true,
	})
	.use(remarkStringify);

const result = await processor.process(markdown);
console.log(String(result));
