#!/usr/bin/env ruby
# frozen_string_literal: true

require "date"
require "digest"
require "fileutils"
require "json"
require "jekyll"
require "nokogiri"
require "cgi"
require_relative "../_research/scripts/article_presentation"

root = File.expand_path("..", __dir__)
Dir.chdir(root)
destination = File.expand_path(ARGV.fetch(0, "_research/.generated"), root)
ENV["JEKYLL_ENV"] = "production"
site = Jekyll::Site.new(Jekyll.configuration(
  "source" => root, "destination" => File.join(destination, "legacy"),
  "quiet" => true, "url" => "https://sid-verma.github.io"
))
site.process

def plain_text(html)
  Nokogiri::HTML5.fragment(html.to_s).text.gsub(/\s+/, " ").strip
end

def document_record(document)
  html = document.content
  fragment = Nokogiri::HTML5.fragment(html)
  excerpt = plain_text(document.data["excerpt"] || document.excerpt.to_s)
  {
    "id" => document.relative_path, "source" => document.relative_path,
    "path" => document.url, "slug" => document.data["slug"],
    "title" => document.data.fetch("title"), "date" => document.date.iso8601,
    "layout" => document.data["layout"], "hidden" => document.data["hidden"] == true,
    "tags" => Array(document.data["tags"]), "categories" => Array(document.data["categories"]),
    "excerpt" => excerpt, "description" => plain_text(document.data["description"] || excerpt), "html" => html,
    "article" => ArticlePresentation.prepare(html, document.data["slug"], document.site),
    "minutes" => [plain_text(html).split.size / 200, 1].max,
    "headings" => fragment.css("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]").map do |heading|
      { "id" => heading["id"], "text" => heading.text, "level" => heading.name[1].to_i }
    end
  }
end

posts = site.posts.docs.map { |document| document_record(document) }.sort_by { |post| post["date"] }.reverse
paths = posts.map { |post| post.fetch("path") }
raise "Duplicate post paths" unless paths.uniq == paths
slugs = posts.to_h { |post| [post.fetch("slug"), post] }
unknown_supplements = site.data.fetch("article_supplements", {}).keys - slugs.keys
raise "Unknown article supplements: #{unknown_supplements.join(', ')}" unless unknown_supplements.empty?
site.data.fetch("sequences").each do |sequence|
  missing = sequence.fetch("posts") - slugs.keys
  raise "Missing sequence posts in #{sequence['slug']}: #{missing.join(', ')}" unless missing.empty?
end

routes = Dir.glob(File.join(site.dest, "**/*.html")).sort.map do |file|
  relative = file.delete_prefix("#{site.dest}/")
  html = Nokogiri::HTML5(File.read(file))
  {
    "path" => "/#{relative.sub(/index\.html\z/, '')}",
    "ids" => html.css("[id]").map { |node| node["id"] }.uniq,
    "title" => html.at_css("title")&.text
  }
end
raise "Unexpected Liquid in article HTML" if posts.any? { |post| post["html"].match?(/\{%|\{\{\s*(?:site|page|include)\./) }
data_keys = %w[navigation sequences about_resume deviations sequence_tile_art pixels]
payload = {
  "version" => 1, "posts" => posts, "routes" => routes,
  "data" => site.data.slice(*data_keys),
  "site" => site.config.slice("title", "name", "description", "author", "words_per_minute")
}
FileUtils.mkdir_p(destination)
File.write(File.join(destination, "content.json"), JSON.pretty_generate(payload))
puts "Exported #{posts.length} article bodies and #{routes.length} route references to #{destination}."
