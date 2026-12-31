# Replace fenced Mermaid blocks with local, pre-rendered figures when available.
require "cgi"
require "digest"
require "rexml/document"

Jekyll::Hooks.register :posts, :post_convert do |post|
  post.content = post.content.gsub(%r{<pre><code class="language-mermaid">(.*?)</code></pre>}m) do |block|
    source = CGI.unescapeHTML(Regexp.last_match(1)).strip
    basename = Digest::SHA256.hexdigest(source)[0, 16]
    record = post.site.data.fetch("article_figures", {})["mermaid:#{basename}"]
    path = record ? record.fetch("path") : "/assets/diagrams/rendered/#{basename}.svg"
    asset = post.site.in_source_dir(path.delete_prefix("/"))
    unless File.file?(asset)
      Jekyll.logger.warn "Mermaid:", "No rendered diagram in #{post.relative_path}. Run script/render-article-diagrams.cjs."
      next block
    end

    svg = REXML::Document.new(File.read(asset)).root
    _, _, width, height = svg.attributes["viewBox"].split.map(&:to_f)
    url = CGI.escapeHTML("#{post.site.baseurl}#{path}")
    title = CGI.escapeHTML(record ? record.fetch("title") : source[/^\s*accTitle:\s*(.+)$/, 1] || "Mermaid diagram")
    alt = record ? CGI.escapeHTML(record.fetch("alt")) : title
    caption = record ? record.fetch("caption") : source[/^\s*accDescr:\s*(.+)$/, 1]
    caption = caption ? "<figcaption>#{CGI.escapeHTML(caption)}</figcaption>" : ""

    <<~HTML
      <figure class="article-figure">
        <div class="article-figure__canvas">
          <a href="#{url}" aria-label="Open full-size diagram: #{title}">
            <img src="#{url}" alt="#{alt}" width="#{width.ceil}" height="#{height.ceil}" loading="lazy" decoding="async">
          </a>
        </div>
        #{caption}
        <details class="article-figure__source">
          <summary>Diagram source</summary>
          <pre><code>#{CGI.escapeHTML(source)}</code></pre>
        </details>
      </figure>
    HTML
  end
end
