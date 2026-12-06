--[[
  French typography for the course pages (loaded by _metadata.yml).

  In French a space comes before  :  ;  ?  !  »  and after  «.
  That space must be NON-BREAKING, otherwise the browser may start a
  new line with the punctuation mark. Write normal spaces in the .qmd
  files: this filter replaces them when the page is rendered.

    before  :  and  »   → no-break space         (U+00A0)
    before  ;  ?  !     → narrow no-break space  (U+202F)
    before  %  (after a number) → narrow no-break space
    after   «           → no-break space         (U+00A0)

  Maths ($…$) and code are not touched. The punctuation that follows a
  formula (…) , : etc.) is also kept on the same line as the formula.
]]

local NBSP  = "\u{00A0}"
local NNBSP = "\u{202F}"

local function is_space(el)
  return el and (el.t == "Space" or el.t == "SoftBreak")
end

local function is_glue(el)
  return el and el.t == "Str" and (el.text == NBSP or el.text == NNBSP)
end

-- punctuation that must never start a line: . , ; : ! ? ) ] » …
local function starts_punct(t)
  return t:match("^[%.,;:!%?%)%]]") ~= nil
      or t:sub(1, 2) == "»"
      or t:sub(1, 3) == "…"
end

-- 1) non-breaking spaces before : ; ? ! » (and % after a number), after «.
--    A no-break space alone is not enough in every browser (Safari may still
--    start a line with the punctuation), so the word before, the space and the
--    punctuation are also wrapped together in <span class="text-nowrap">.
--    Long elements (a whole bold phrase, a link…) are not wrapped, to avoid
--    overflowing narrow screens: they only get the no-break space.
local MAXLEN = 30

local function short(el)
  return pandoc.utils.stringify(el):len() <= MAXLEN
end

local function nowrap(list)
  return pandoc.Span(list, pandoc.Attr("", { "text-nowrap" }))
end

-- which no-break space goes before the Str `nx` (nil: none), given the element before
local function glue_before(before, nx)
  if not (nx and nx.t == "Str") then return nil end
  local t = nx.text
  if t:match("^:") or t:sub(1, 2) == "»" then return NBSP end
  if t:match("^[;%?!]") then return NNBSP end
  if t:match("^%%") and before and before.t == "Str" and before.text:match("%d$") then return NNBSP end
  return nil
end

local function french_spaces(inlines)
  local out = pandoc.Inlines({})
  local i, n = 1, #inlines
  while i <= n do
    local el = inlines[i]
    local last = out[#out]
    local nx = inlines[i + 1]
    local g = is_space(el) and last and not is_space(last) and glue_before(last, nx)
    if g then
      -- «word» SPACE «;»  →  [word NNBSP ;]
      if short(last) then
        out:remove(#out)
        out:insert(nowrap({ last, pandoc.Str(g), nx }))
      else
        out:insert(pandoc.Str(g)); out:insert(nx)
      end
      i = i + 2
    elseif is_space(el) and last and last.t == "Str" and last.text:sub(-2) == "«"
           and nx and not is_space(nx) then
      -- «  SPACE  word  →  [« NBSP word]
      if short(nx) then
        out:remove(#out)
        out:insert(nowrap({ last, pandoc.Str(NBSP), nx }))
      else
        out:insert(pandoc.Str(NBSP)); out:insert(nx)
      end
      i = i + 2
    else
      out:insert(el)
      i = i + 1
    end
  end
  return out
end

-- 2) a formula ($…$) is drawn as an unbreakable box, and browsers may break
--    the line right after it: keep the punctuation that follows it (…) , : …)
--    on the same line by wrapping both in <span class="text-nowrap">.
local function glue_math(inlines)
  local out = pandoc.Inlines({})
  local i = 1
  while i <= #inlines do
    local el = inlines[i]
    if el.t == "Math" and el.mathtype == "InlineMath" then
      local group = { el }
      local j = i + 1
      while j <= #inlines do
        local n = inlines[j]
        if n.t == "Str" and starts_punct(n.text) then
          table.insert(group, n); j = j + 1
        elseif n.t == "Span" and n.classes:includes("text-nowrap") and n.content[1]
               and n.content[1].t == "Str" and starts_punct(n.content[1].text) then
          -- punctuation already grouped by french_spaces (e.g. « ) : »)
          table.insert(group, n); j = j + 1
        elseif is_glue(n) and inlines[j + 1] and inlines[j + 1].t == "Str" and starts_punct(inlines[j + 1].text) then
          table.insert(group, n); table.insert(group, inlines[j + 1]); j = j + 2
        else
          break
        end
      end
      if #group > 1 then
        out:insert(pandoc.Span(group, pandoc.Attr("", { "text-nowrap" })))
      else
        out:insert(el)
      end
      i = j
    else
      out:insert(el)
      i = i + 1
    end
  end
  return out
end

function Inlines(inlines)
  return glue_math(french_spaces(inlines))
end
