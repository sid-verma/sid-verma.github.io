# Crawler policy and deployment boundaries

The root robots.txt disallows all paths for compliant crawlers, with one explicit exception requested for LinkedIn sharing: `LinkedInBot` may fetch `/posts/` and `/assets/images/social/` to render article link previews. All other paths and crawler identities remain disallowed, including search and AI crawlers. A preview crawler retrieves the public article HTML, not just its metadata. User-agent declarations are voluntary and can be spoofed; this is not access control. The HTML robots tags still request no indexing, link following, image indexing, or AI use where supported. `noai` and `noimageai` are voluntary hints, not general enforcement. Search engines cannot read page-level `noindex` if robots.txt prevents the fetch; previously indexed URLs may require separate removal or a deliberate de-indexing period. Do not broaden the preview exception silently.

The public build deliberately omits RSS, the sitemap, full-text search copies, internal notes, test scripts, QA captures, and old generated output. Search still uses post excerpts. The CI artifact check is an output check, not a scanner for personal information in essays or images. The limited HTML CSP restricts base URLs and plug-in objects; it is not a complete script allowlist or a substitute for host headers. `no-referrer` keeps Site URLs out of ordinary outbound referrers.

## Before implementing active enforcement

- Confirm which hostnames, CDN endpoints, public repositories and artifact links expose the same material. The current Pages workflow serves a public static artifact. Repository contents, history, forks and mirrors are outside the site's robots policy. Do not put restricted data in public source, assets, HTML, metadata or generated indexes; do not treat Base64 or client-side checks as protection.
- For a public blog, migrate to an origin that cannot be reached around the chosen CDN before treating bot controls as meaningful. At the edge, enable provider-managed bot filtering, add rate limits based on measured normal traffic, and monitor challenges and false positives. A user-agent list alone is not reliable enforcement. Configure TLS and reviewed response headers at the actual host. Validate booking, search, images and mobile views after any policy change.
- If anonymous retrieval is unacceptable, use an authenticated private deployment and block access to the origin and all asset URLs except via that authentication layer. Remove redundant public copies, including any old GitHub Pages endpoint and repository artifacts where applicable. Keep sensitive personal information unpublished even then. Changing the public site's access or hosting requires the owner's approval.
- Verify access boundaries without signing in: the public entry point, direct origin, alternate hostnames, representative HTML, images, scripts and data must all match the chosen policy. Under a private policy, none can return content to unauthenticated requests. Then verify authorized access and browser behavior. For previously disclosed sensitive material, review the public repo and deploy history, request delisting where appropriate, and rotate any exposed secrets; no setting can recall existing copies.

## References

- Robots Exclusion Protocol: https://www.rfc-editor.org/rfc/rfc9309.html
- Google Search Central, `noindex`: https://developers.google.com/search/docs/crawling-indexing/block-indexing
- GitHub Pages visibility: https://docs.github.com/enterprise-cloud@latest/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site
- Cloudflare AI Crawler and Agent access policies: https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/
- Cloudflare identity-gated edge design: https://developers.cloudflare.com/reference-architecture/design-guides/identity-gated-edge/
