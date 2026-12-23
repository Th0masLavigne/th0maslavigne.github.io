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
  formula (…) , : etc.) is also kept on the same line as the formula
  (inline-block span, see 2). No white-space: nowrap span is created:
  Safari over-stretches justified lines that contain nowrap boxes.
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
--    Only characters, no <span>: Safari mis-justifies lines that contain
--    white-space: nowrap boxes when hyphenation is on (stretched lines).
local function french_spaces(inlines)
  for i = #inlines, 2, -1 do
    local cur, prev = inlines[i], inlines[i - 1]
    if cur.t == "Str" and is_space(prev) then
      local t = cur.text
      local before = inlines[i - 2]
      if t:match("^:") or t:sub(1, 2) == "»" then
        inlines[i - 1] = pandoc.Str(NBSP)
      elseif t:match("^[;%?!]") then
        inlines[i - 1] = pandoc.Str(NNBSP)
      elseif t:match("^%%") and before and before.t == "Str" and before.text:match("%d$") then
        inlines[i - 1] = pandoc.Str(NNBSP)
      end
    end
    if is_space(cur) and prev.t == "Str" and prev.text:sub(-2) == "«" then
      inlines[i] = pandoc.Str(NBSP)
    end
  end
  return inlines
end

-- 2) a formula ($…$) is drawn as an unbreakable box, and browsers may break
--    the line right after it (Safari ignores a word joiner there). The
--    formula and the punctuation that follows it (…) , : …) are put together
--    in an inline-block <span class="math-punct">: a single box, never split,
--    like the formula itself. Not white-space: nowrap, which makes Safari
--    over-stretch justified lines.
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
        elseif is_glue(n) and inlines[j + 1] and inlines[j + 1].t == "Str" and starts_punct(inlines[j + 1].text) then
          table.insert(group, n); table.insert(group, inlines[j + 1]); j = j + 2
        else
          break
        end
      end
      if #group > 1 then
        out:insert(pandoc.Span(group, pandoc.Attr("", { "math-punct" }, { style = "display:inline-block;white-space:nowrap;text-indent:0" })))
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
