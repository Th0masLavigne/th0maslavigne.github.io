--[[
  Display equations on their own (course pages, loaded by _metadata.yml).

  A display equation ($$ … $$) written inside a paragraph stays inside the
  same <p> in HTML. The pages are justified (text-align: justify): some
  browsers (Safari) then stretch the line just before the equation across
  the whole width (« Les      valeurs      propres      de … : »).
  This filter cuts the paragraph around each display equation, so that
  the line before it is the last line of its own paragraph (never
  stretched). Punctuation written right after the equation stays with it.
]]

local function is_space(el)
  return el and (el.t == "Space" or el.t == "SoftBreak")
end

local function split(content, make)
  local has = false
  for _, x in ipairs(content) do
    if x.t == "Math" and x.mathtype == "DisplayMath" then has = true; break end
  end
  if not has then return nil end
  local out, cur = {}, pandoc.List()
  local function flush()
    while #cur > 0 and is_space(cur[#cur]) do cur:remove() end
    while #cur > 0 and is_space(cur[1]) do cur:remove(1) end
    if #cur > 0 then table.insert(out, make(cur)) end
    cur = pandoc.List()
  end
  local i, n = 1, #content
  while i <= n do
    local x = content[i]
    if x.t == "Math" and x.mathtype == "DisplayMath" then
      flush()
      local eq = pandoc.List({ x })
      -- punctuation glued to the equation ($$…$$, or $$…$$.) stays with it
      local nx = content[i + 1]
      if nx and nx.t == "Str" and nx.text:match("^[%.,;:]") then eq:insert(nx); i = i + 1 end
      table.insert(out, make(eq))
    else
      cur:insert(x)
    end
    i = i + 1
  end
  flush()
  return out
end

function Para(el)  return split(el.content, pandoc.Para) end
function Plain(el) return split(el.content, pandoc.Plain) end
