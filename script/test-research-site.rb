#!/usr/bin/env ruby
# frozen_string_literal: true

require "json"
require "nokogiri"
require "pathname"
require "uri"

root = File.expand_path("..", __dir__)
destination = File.expand_path(ARGV.fetch(0, "_research/dist"), root)
snapshot = JSON.parse(File.read(File.join(root, "_research/.generated/content.json")))
errors = []
documents = {}
Dir.glob(File.join(destination, "**/*.html")).each do |file|
  documents[file] = Nokogiri::HTML5(File.read(file))
end

snapshot.fetch("routes").each do |route|
  file = File.join(destination, route.fetch("path"), "index.html")
  page = documents[file]
  if !page
    errors << "Missing route #{route['path']}"
    next
  end
  actual_ids = page.css("[id]").map { |node| node["id"] }
  missing = route.fetch("ids") - actual_ids
  errors << "#{route['path']} lost fragments #{missing.join(', ')}" unless missing.empty?
end

articles = snapshot.fetch("posts").reject { |post| post["layout"] == "deviations" }
articles.each do |post|
  file = File.join(destination, post.fetch("path"), "index.html")
  page = documents[file]
  next unless page

  body = page.at_css(".page__content")
  unless body
    errors << "#{post['path']} is missing its article body"
    next
  end
  actual = body.dup
  actual.css(".lw-sequence-nav, .article-question").remove
  actual.css(".markdown-table").each do |wrapper|
    table = wrapper.at_css("table")
    unless table && wrapper["role"] == "region" && wrapper["tabindex"] == "0" && !wrapper["aria-label"].to_s.empty?
      errors << "#{post['path']} has an invalid table scroll region"
      next
    end
    wrapper.replace(table)
  end
  expected = Nokogiri::HTML5.fragment(post.fetch("html"))
  normalize = ->(html) { html.gsub(/\s+/, " ").strip }
  # Bibliographies may move into details and figures may be redrawn. Every
  # other original content block must survive byte-for-byte after HTML parsing.
  actual_html = normalize.call(actual.inner_html)
  preserved = expected.element_children.reject do |child|
    child.name == "figure" ||
      (child.name.match?(/\Ah[23]\z/) && child.text.match?(/\AReferences\b/i)) ||
      (child.name == "p" && child.text.strip.match?(/\AFurther Reading:?\z/i))
  end
  preserved.group_by { |child| normalize.call(child.to_html) }.each do |block, originals|
    if actual_html.scan(Regexp.new(Regexp.escape(block))).length < originals.length
      errors << "#{post['path']} lost or changed article block: #{originals.first.text[0, 90]}"
    end
  end
end

documents.each do |file, document|
  document.css("[href], [src], [srcset]").each do |node|
    values = [node["href"], node["src"]].compact
    values.concat(node["srcset"].split(",").map { |entry| entry.strip.split.first }) if node["srcset"]
    values.each do |value|
      next if value.empty? || value.match?(/\A(?:[a-z][a-z0-9+.-]*:|\/\/)/i)
      path, fragment = value.split("#", 2)
      path = URI::DEFAULT_PARSER.unescape(path.split("?", 2).first.to_s)
      target = if path.empty?
        file
      elsif path.start_with?("/")
        File.join(destination, path)
      else
        File.expand_path(path, File.dirname(file))
      end
      target = File.join(target, "index.html") if File.directory?(target)
      unless File.file?(target)
        errors << "#{file.delete_prefix(destination)} missing local target #{value}"
        next
      end
      next unless fragment && !fragment.empty? && documents.key?(target)

      id = URI::DEFAULT_PARSER.unescape(fragment)
      unless documents[target].css("[id]").any? { |element| element["id"] == id }
        errors << "#{file.delete_prefix(destination)} missing fragment #{value}"
      end
    end
  end
end

if errors.any?
  warn errors.uniq.join("\n")
  abort "Research site parity failed with #{errors.uniq.length} errors."
end
puts "Verified original prose, code, tables and equations in #{articles.length} articles, #{snapshot['routes'].length} reference routes/fragments, and local URLs in #{documents.length} HTML pages."
