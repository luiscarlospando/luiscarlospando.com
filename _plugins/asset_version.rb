require "digest"

# {{ '/assets/css/styles.css' | asset_version }} => /assets/css/styles.css?v=1a2b3c4d
# Cloudflare tells browsers to cache JS/CSS for hours, so without this a deploy
# mixes new HTML with old assets. The hash only changes when the file does.
module AssetVersion
  def asset_version(path)
    file = File.join(@context.registers[:site].source, path)
    return path unless File.file?(file)

    "#{path}?v=#{Digest::MD5.file(file).hexdigest[0, 8]}"
  end
end

Liquid::Template.register_filter(AssetVersion)
