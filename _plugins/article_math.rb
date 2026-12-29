# Kramdown protects TeX during Markdown conversion. KaTeX renders its math
# fragments after conversion, while the post layout can still opt into its CSS.
require "cgi"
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
    expressions = []
    post.content.scan(FRAGMENTS) do |display, inline|
      if display || inline
        expressions << { tex: CGI.unescapeHTML(display || inline), display: !display.nil? }
      end
    end
    post.data["has_math"] = !expressions.empty?
    return if expressions.empty?

    renderer = post.site.in_source_dir("script/render-post-math.cjs")
    output, errors, status = Open3.capture3("node", renderer, stdin_data: JSON.generate(expressions))
    unless status.success?
      raise Jekyll::Errors::FatalException, "Math in #{post.relative_path}: #{errors.strip}"
    end
    rendered = JSON.parse(output).each
    post.content = post.content.gsub(FRAGMENTS) do |fragment|
      Regexp.last_match(1) || Regexp.last_match(2) ? rendered.next : fragment
    end
    Jekyll.logger.debug "Article math:", "#{post.relative_path} (#{expressions.size} expressions)"
  rescue Errno::ENOENT
    raise Jekyll::Errors::FatalException, "Node.js is required to render article math. Install Node and run npm ci."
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
