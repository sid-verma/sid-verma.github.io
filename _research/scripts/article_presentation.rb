# frozen_string_literal: true

# Presentation changes live outside the source essays. The original rendered
# body remains in the content snapshot for lossless-content checks.
module ArticlePresentation
  def self.wrap_tables(document)
    document.css("table:has(> thead)").each do |table|
      next if table.ancestors.any? { |node| node.name == "table" || node.name == "pre" || node.name == "code" }
      next if table["role"] || table["class"].to_s.split.include?("rouge-table")

      wrapper = Nokogiri::XML::Node.new("div", document)
      wrapper["class"] = "markdown-table"
      wrapper["role"] = "region"
      wrapper["tabindex"] = "0"
      caption = table.element_children.find { |child| child.name == "caption" }
      label = caption&.text.to_s.strip
      wrapper["aria-label"] = label.empty? ? "Data table" : label
      table.add_previous_sibling(wrapper)
      wrapper.add_child(table)
    end
    document
  end

  def self.prepare(html, slug, site)
    document = wrap_tables(Nokogiri::HTML5.fragment(html))
    figures = site.data.fetch("article_figures", {})
    document.css("figure.article-figure").each_with_index do |figure, index|
      image = figure.at_css("img")
      source_key = image && "mermaid:#{File.basename(image['src'], '.svg')}"
      record = figures[source_key] || figures.values.find { |item| image && item["path"] == image["src"] }
      if figure.at_css("iframe")
        record = figures.values.find { |item| item["kind"] == "drawio" && item["post"] == slug }
      end
      if record
        canvas = figure.at_css(".article-figure__canvas")
        canvas.inner_html = %(<a href="#{record.fetch('path')}" aria-label="Enlarge figure #{index + 1}: #{CGI.escapeHTML(record.fetch('title'))}"><img src="#{record.fetch('path')}" alt="#{CGI.escapeHTML(record.fetch('alt'))}" width="900" height="#{record.fetch('height')}" loading="lazy" decoding="async"></a>)
        caption = figure.at_css("figcaption") || Nokogiri::XML::Node.new("figcaption", document)
        caption.content = record.fetch("caption")
        figure.add_child(caption) unless caption.parent
      end
      next unless figure.at_css("img")

      figure["id"] ||= "figure-#{index + 1}"
      figure["data-article-figure"] = (index + 1).to_s
      figure.css(".article-figure__source").remove
      caption = figure.at_css("figcaption")
      if caption
        caption["id"] = "#{figure['id']}-caption"
        number = Nokogiri::XML::Node.new("strong", document)
        number["class"] = "figure-number"
        number.content = "Fig. #{index + 1} "
        caption.prepend_child(number)
        figure["aria-describedby"] = caption["id"]
      end
    end

    sections = []
    # Move the existing bibliography, retaining its heading ID and every node.
    reference = document.element_children.find do |node|
      node.name.match?(/\Ah[23]\z/) && node.text.match?(/\AReferences(?:\b|$)/i)
    end
    reference ||= document.element_children.find do |node|
      node.name == "p" && node.text.strip.match?(/\AFurther Reading:?\z/i)
    end
    if reference
      nodes = [reference]
      sibling = reference.next_sibling
      while sibling && !sibling.name.match?(/\Ah[12]\z/)
        nodes << sibling
        sibling = sibling.next_sibling
      end
      heading = reference.name.start_with?("h") ? reference : nil
      sections << {
        "kind" => "references", "title" => "References & further reading",
        "id" => heading ? heading["id"] : "article-references",
        "count" => nodes.sum { |node| node.css("li").length },
        "html" => nodes.reject { |node| node == reference }.map(&:to_html).join
      }
      nodes.each(&:remove)
    end

    supplements = site.data.fetch("article_supplements", {}).fetch(slug, {})
    converter = site.find_converter_instance(Jekyll::Converters::Markdown)
    extras = []
    %w[evidence questions references].each do |kind|
      items = supplements.fetch(kind, [])
      next if items.empty?

      extras << {
        "kind" => kind, "title" => { "evidence" => "Supporting evidence", "questions" => "Interesting questions", "references" => "References & further reading" }.fetch(kind),
        "id" => "article-#{kind}", "count" => items.length,
        "items" => items.map do |item|
          { "title" => item.fetch("title"), "html" => wrap_tables(Nokogiri::HTML5.fragment(converter.convert(item.fetch("body")))).to_html }
        end
      }
    end
    supplemental_references = extras.find { |section| section["kind"] == "references" }
    if supplemental_references && sections.any?
      section = sections.first
      section["items"] = supplemental_references["items"]
      section["count"] += supplemental_references["count"]
      extras.delete(supplemental_references)
    end
    # Keep the opening blocks intact, stopping at the first section heading.
    children = document.children.to_a
    first_heading = children.index { |node| node.name.match?(/\Ah[1-6]\z/) }
    opening, body = first_heading ? [children.take(first_heading), children.drop(first_heading)] : [[], children]
    { "opening" => opening.map(&:to_html).join.strip, "html" => body.map(&:to_html).join, "sections" => extras + sections }
  end
end
