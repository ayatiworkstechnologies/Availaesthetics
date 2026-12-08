# Blog article content format

`BlogPostContent.article_content` is a constrained Tiptap-compatible JSON document. Raw HTML is not accepted.

```json
{
  "type": "doc",
  "content": [
    {
      "type": "quickSummary",
      "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Summary"}]}]
    },
    {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Heading"}]},
    {"type": "paragraph", "content": [{"type": "text", "text": "Article text", "marks": [{"type": "bold"}]}]}
  ]
}
```

Supported blocks are `paragraph`, H2/H3 `heading`, `bulletList`, `orderedList`, `blockquote`, `table`, `image`, `quickSummary`, `keyTakeaways`, and `faq`. Tables use `tableRow`, `tableHeader`, and `tableCell`. FAQ groups contain `faqItem` nodes whose `attrs.question` is the question and whose content holds the answer. Inline nodes are `text` and `hardBreak`; text marks are `bold`, `italic`, and `link`.

Links accept only `http`, `https`, `mailto`, and `tel`. Images require non-empty alt text and a source under `/avail/...` or `/api/media/{positive-id}`. The backend rejects unknown fields/nodes, raw HTML, unsafe URLs, malformed nesting, documents over 250 KB, more than 2,000 nodes, and nesting deeper than 12 levels.
