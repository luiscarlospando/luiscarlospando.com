require "uri"

module Photos
  MONTHS = %w[
    enero febrero marzo abril mayo junio
    julio agosto septiembre octubre noviembre diciembre
  ].freeze
  DAYS = %w[domingo lunes martes miércoles jueves viernes sábado].freeze
  TITLE_LENGTH = 100
  FULL_WIDTH = 1400

  # One static page per pic, generated from _data/pics.json
  # (refreshed at build time by node-scripts/updatePics.js).
  class Page < Jekyll::PageWithoutAFile
    def initialize(site, photo, newer, older)
      super(site, site.source, File.join("photos", photo["id"]), "index.html")

      self.content = ""
      self.data.merge!(
        "layout" => "photo",
        "title" => photo["title"],
        "description" => photo["summary"],
        "image" => photo["full_url"],
        "tags" => photo["tags"],
        "photo" => photo,
        # Same direction as /status: Anterior = newer, Siguiente = older.
        "prev_id" => newer && newer["id"],
        "next_id" => older && older["id"]
      )
    end
  end

  class Generator < Jekyll::Generator
    safe true
    priority :normal

    def generate(site)
      photos = site.data["pics"]
      return if photos.nil? || photos.empty?

      migration = site.data["pics_migration"] || {}
      photos.each { |photo| decorate(photo, migration[photo["id"]], site.config["url"]) }

      photos.each_with_index do |photo, i|
        newer = i.zero? ? nil : photos[i - 1]
        site.pages << Page.new(site, photo, newer, photos[i + 1])
      end
    end

    private

    # Adds everything the templates need. Relies on Jekyll having set
    # ENV["TZ"] from site.timezone, so dates are America/Chihuahua local time.
    def decorate(photo, migrated, site_url)
      time = Time.at(photo["created"].to_i)
      month = MONTHS[time.month - 1]

      photo["year"] = time.year.to_s
      photo["created_iso"] = time.iso8601
      photo["created_rfc822"] = time.rfc2822
      photo["created_short"] = "#{time.strftime('%d')} #{month[0, 3]}, #{time.year}"
      photo["created_human"] = "#{time.day} #{month} #{time.year}"
      photo["created_full"] = "#{DAYS[time.wday]}, #{time.day} de #{month} de #{time.year} " \
                              "a la(s) #{time.strftime('%-l:%M %P')}"

      # some.pics has no title field: use the first line of the description
      # when it's short enough, otherwise an excerpt plus the whole text.
      description = photo["description"].to_s.strip
      first_line, rest = description.split("\n", 2)
      if description.empty?
        photo["title"] = "Foto del #{photo['created_human']}"
        photo["body"] = ""
      elsif first_line.length <= TITLE_LENGTH
        photo["title"] = first_line.strip
        photo["body"] = rest.to_s.strip
      else
        photo["title"] = "#{first_line[0, 70].sub(/\s+\S*\z/, '')}…"
        photo["body"] = description
      end

      photo["alt"] = photo["title"] if photo["alt"].to_s.empty?
      summary = description.empty? ? photo["title"] : description.gsub(/\s+/, " ")
      photo["summary"] = summary.length > 200 ? "#{summary[0, 199]}…" : summary

      add_image_urls(photo)
      add_social(photo, migrated, site_url)

      # Keep the WordPress GUID so feed readers don't show migrated photos as
      # new, and leave the rest of each migrated album out of the feed.
      photo["guid"] = migrated ? "https://blog.luiscarlospando.com/?p=#{migrated['wp_id']}" : photo["id"]
      photo["in_feed"] = migrated.nil? || migrated["cover"]
    end

    # Migrated photos also show the likes and replies their blog post received.
    def add_social(photo, migrated, site_url)
      old_post = migrated if migrated && migrated["cover"]
      photo["toot_url"] ||= old_post && old_post["toot_url"]
      photo["webmention_targets"] = [
        "#{site_url}/photos/#{photo['id']}/",
        old_post && old_post["wp_link"]
      ].compact
    end

    # The CDN resizes on the fly, except for animated GIFs (it makes them bigger).
    def add_image_urls(photo)
      if photo["mime"] == "image/gif"
        photo["thumb_url"] = photo["full_url"] = photo["url"]
        return
      end

      full_width = [photo["width"] || FULL_WIDTH, FULL_WIDTH].min
      photo["thumb_url"] = "#{photo['url']}?width=600"
      photo["full_url"] = "#{photo['url']}?width=#{full_width}"
    end
  end
end
