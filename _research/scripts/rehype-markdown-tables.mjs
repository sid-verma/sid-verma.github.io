// Native Astro Markdown and MDX use the same scroll region as exported essays.
export default function markdownTables() {
  function wrapTables(node) {
    if (!node.children) return;
    node.children = node.children.map(child => {
      if (child.tagName === 'table') {
        const hasHeader = child.children.some(section => section.tagName === 'thead');
        if (!hasHeader || child.properties?.role) return child;

        return {
          type: 'element',
          tagName: 'div',
          properties: {
            className: ['markdown-table'],
            role: 'region',
            tabIndex: 0,
            ariaLabel: 'Data table',
          },
          children: [child],
        };
      }

      wrapTables(child);
      return child;
    });
  }

  return wrapTables;
}
