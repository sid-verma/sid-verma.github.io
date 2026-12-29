# Kramdown preserves TeX during Markdown conversion. Use LaTeX vectors for the
# visible equations and KaTeX to supply MathML and local preview fallbacks.
require "cgi"
require "digest"
require "json"
require "open3"

module ArticleMath
  PACKAGE = "node_modules/katex".freeze
  FRAGMENTS = %r{<pre\b[^>]*>.*?</pre>|<code\b[^>]*>.*?</code>|\\\[(.*?)\\\]|\\\((.*?)\\\)}m

  class Asset < Jekyll::StaticFile
    def url
      file = relative_path.delete_prefix("#{PACKAGE}/").delete_prefix("dist/")
      "/assets/vendor/katex/#{file}"
    end
  end

  def self.render(post)
    slug = File.basename(post.url.chomp("/"))
    sprite_path = "assets/math/#{slug}.svg"
    asset = post.site.in_source_dir(sprite_path)
    vectors = File.file?(asset) ? post.site.data.fetch("article_math_vectors", {}).fetch(slug, {}) : {}
    expressions = post.content.scan(FRAGMENTS).filter_map do |display, inline|
      next unless display || inline

      tex = CGI.unescapeHTML(display || inline).strip
      mode = display ? "display" : "inline"
      key = "m-#{Digest::SHA256.hexdigest("#{mode}:#{tex}")[0, 16]}"
      { tex: tex, display: !display.nil?, key: key, vector: vectors[key] }
    end
    post.data["needs_katex_styles"] = expressions.any? { |expression| !expression[:vector] }
    return if expressions.empty?

    renderer = post.site.in_source_dir("script/render-post-math.cjs")
    output, errors, status = Open3.capture3("node", renderer, stdin_data: JSON.generate(expressions))
    unless status.success?
      raise Jekyll::Errors::FatalException, "Math in #{post.relative_path}: #{errors.strip}"
    end
    rendered = expressions.zip(JSON.parse(output)).each
    unless vectors.empty?
      version = Digest::SHA256.file(asset).hexdigest[0, 12]
      sprite = CGI.escapeHTML("#{post.site.baseurl}/#{sprite_path}?v=#{version}")
    end
    post.content = post.content.gsub(FRAGMENTS) do |fragment|
      next fragment unless Regexp.last_match(1) || Regexp.last_match(2)

      expression, math = rendered.next
      expression[:vector] ? vector_markup(sprite, expression, math) : math
    end
    Jekyll.logger.debug "Article math:", "#{post.relative_path} (#{expressions.size} expressions)"
  rescue Errno::ENOENT
    raise Jekyll::Errors::FatalException, "Node.js is required to render article math. Install Node and run npm ci."
  end

  def self.vector_markup(sprite, expression, math)
    width, height, depth = expression.fetch(:vector)
    visual = <<~HTML.strip
      <svg class="article-math__vector" aria-hidden="true" focusable="false" style="inline-size:#{width}em;block-size:#{height}em;vertical-align:-#{depth}em" fill="currentColor"><use href="#{sprite}##{expression[:key]}" width="100%" height="100%"></use></svg>
    HTML
    accessible = %(<span class="visually-hidden">#{math}</span>)
    markup = %(<span class="article-math">#{accessible}#{visual}</span>)
    return markup unless expression[:display]

    %(<span class="article-math-display"><span class="article-math-display__line">#{markup}</span></span>)
  end

end

Jekyll::Hooks.register :posts, :post_convert do |post|
  ArticleMath.render(post)
end

Jekyll::Hooks.register :site, :pre_render do |site|
  package = ArticleMath::PACKAGE
  dist = site.in_source_dir(package, "dist")
  unless File.file?(File.join(dist, "katex.min.css"))
    raise Jekyll::Errors::FatalException, "KaTeX is required to build the site. Run npm ci before bundle exec jekyll build."
  end

  assets = ["dist/katex.min.css", "LICENSE"]
  assets.concat(Dir.glob("dist/fonts/*.{woff2,woff,ttf}", base: File.dirname(dist)).sort)
  assets.each do |asset|
    relative = File.join(package, asset)
    site.static_files << ArticleMath::Asset.new(site, site.source, File.dirname(relative), File.basename(relative))
  end
end
