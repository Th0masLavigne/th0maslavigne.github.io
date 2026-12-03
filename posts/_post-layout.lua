-- Layout of a news post (see posts/_metadata.yml). You normally never edit this file.
local function str(x) if x == nil then return nil end return pandoc.utils.stringify(x) end

function Pandoc(doc)
  local m = doc.meta
  local blocks = {}

  -- 1. picture banner from `image:`
  if m.image and str(m.banner) ~= "false" then
    local fit = str(m["banner-fit"]) or "cover"
    local img = pandoc.Image({}, str(m.image), "")
    table.insert(blocks, pandoc.Div({ pandoc.Para({ img }) }, pandoc.Attr("", { "post-banner", fit })))
  end

  -- 2. location line
  if m.location then
    table.insert(blocks, pandoc.Div({ pandoc.Plain({ pandoc.Str("📍 " .. str(m.location)) }) },
      pandoc.Attr("", { "post-meta" })))
  end

  -- 3. post text
  for _, b in ipairs(doc.blocks) do table.insert(blocks, b) end

  -- 4. optional picture gallery from `gallery:` (list of file names)
  if m.gallery then
    local imgs = {}
    for _, g in ipairs(m.gallery) do
      table.insert(imgs, pandoc.Para({ pandoc.Image({}, str(g), "") }))
    end
    table.insert(blocks, pandoc.Div(imgs, pandoc.Attr("", { "post-gallery" })))
  end

  -- 5. back to the news list
  local back = pandoc.Link({ pandoc.Str("← All news") }, "/news.qmd", "",
    pandoc.Attr("", { "btn", "btn-outline-primary", "btn-sm" }))
  table.insert(blocks, pandoc.Div({ pandoc.Para({ back }) }, pandoc.Attr("", { "post-back" })))

  doc.blocks = blocks
  return doc
end
