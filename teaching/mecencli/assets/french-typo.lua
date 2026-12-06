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
  (word joiner U+2060). No <span class="text-nowrap"> is created: Safari
  stretches justified lines that contain nowrap boxes.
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
--    the line right after it: put a WORD JOINER (U+2060, invisible, forbids a
--    line break) between the formula and the punctuation that follows it
--    (…) , : …), instead of a nowrap <span>.
local WJ = "\u{2060}"
local function glue_math(inlines)
  local out = pandoc.Inlines({})
  for i, el in ipairs(inlines) do
    out:insert(el)
    local n = inlines[i + 1]
    if el.t == "Math" and el.mathtype == "InlineMath" and n then
      if (n.t == "Str" and starts_punct(n.text)) or is_glue(n) then
        out:insert(pandoc.Str(WJ))
      end
    end
  end
  return out
end

function Inlines(inlines)
  return glue_math(french_spaces(inlines))
end
