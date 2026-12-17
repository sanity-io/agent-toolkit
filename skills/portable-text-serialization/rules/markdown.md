---
title: Serialize Portable Text to Markdown
description: Convert Portable Text to Markdown strings using @portabletext/markdown
tags: [portable-text, markdown, serialization, conversion]
---

# Serialize Portable Text to Markdown

Use `@portabletext/markdown` to convert PT blocks to Markdown strings. Useful for AI/LLM pipelines, static site generators, README generation, and anywhere Markdown is the target format.

```bash
npm install @portabletext/markdown
```

## Basic Usage

```ts
import {portableTextToMarkdown} from '@portabletext/markdown'

const markdown = portableTextToMarkdown(portableTextBlocks)
```

## Built-in Support

Out of the box, `portableTextToMarkdown` handles:

- Headings (h1–h6)
- Paragraphs
- Bold (`**`), italic (`_`), inline code (`` ` ``), strikethrough (`~~`)
- Links (`[text](url)`)
- Blockquotes (`>`)
- Ordered and unordered lists (including nested)
- Code blocks (fenced with language)
- Horizontal rules (`---`)
- Images (`![alt](url)`)
- Tables (GFM)

## Built-in Type Renderers

`code`, `image`, `horizontal-rule`, `html`, `table` and `callout` render out of the box: `{code, language?}` becomes a fenced code block, `{src, alt?, title?}` becomes `![alt](src "title")`, and so on. You don't need to register them. Pass your own `types.<name>` renderer only to override one.

Any other block or inline object is written as a `json:object` fence (or an inline code span) holding the object as JSON, and `markdownToPortableText` reads it back into the same object, `_key` included. Supply `types.<name>` or `unknownType` when you'd rather render such objects as readable Markdown.

## Custom Renderers

Handle custom block types and marks with renderer functions:

```ts
import {DefaultBlockSpacingRenderer, portableTextToMarkdown} from '@portabletext/markdown'

const markdown = portableTextToMarkdown(blocks, {
  // Custom block types — receives {value, index, isInline}
  types: {
    callout: ({value}) => `> **${value.title}**\n> ${value.text}`,
    image: ({value, isInline}) => {
      if (isInline) return ''
      return `![${value.alt || ''}](${value.url})`
    },
  },

  // Custom block style renderers — receives {value, children, index}
  block: {
    h1: ({children}) => `# ${children}`,
    blockquote: ({children}) => `> ${children}`,
  },

  // Custom mark renderers — receives {value, children, text, markType, markKey}
  marks: {
    highlight: ({children}) => `==${children}==`,
    internalLink: ({children, value}) => `[${children}](/docs/${value.slug})`,
  },

  // Custom list item renderer — receives {value, children, listIndex}
  listItem: ({children}) => children ?? '',

  // Control spacing between blocks — function, not string
  // Delegate unhandled cases to DefaultBlockSpacingRenderer: returning
  // undefined gives a plain '\n\n', which merges consecutive blockquotes
  blockSpacing: (options) => {
    if (options.current._type === 'divider') return '\n\n\n'
    return DefaultBlockSpacingRenderer(options)
  },

  // Handle unknown types gracefully
  unknownType: ({value}) => `<!-- Unknown type: ${value._type} -->`,
  unknownMark: ({children}) => children,
})
```

## Use Cases

| Use Case | Why Markdown |
|----------|-------------|
| AI/LLM context | Models work well with Markdown input |
| Static site generators | Hugo, Jekyll, Eleventy consume Markdown |
| README generation | Generate docs from Sanity content |
| Email (with converter) | Markdown → HTML for email templates |
| Export/backup | Human-readable content export |
| Documentation pipelines | Sanity as docs CMS, output as Markdown |

## Bidirectional: Also Converts Markdown → PT

The same package also provides `markdownToPortableText()` for the reverse direction. See the `portable-text-conversion` skill for details.

## Reference

- [@portabletext/markdown](https://github.com/portabletext/markdown)
