# The library's look

Every component should look like it came from the same product. The first five
(Video annotation, Video and Call label timelines, Agreement meter,
Transformation trail) set the style. Compare a new component with their pages
before showing it.

Components can't import shared code, because each one is exported on its own. So
these values are written into every component's tokens and CSS.

## Frame and text

| What | Value |
| --- | --- |
| Frame | white, 1px `#e6e6e8` line, radius 12, no shadow |
| Padding | 18 (14 small, 22 large) |
| Text | `#17181c`, 13px (12 small, 14 to 14.5 large) |
| Quiet text | `#696b73`: headings of columns, dates, units |
| Names and buttons | weight 500 |
| Heading | 1.46em or larger, weight 550, letter spacing -0.015em. A quiet line under it only when it adds something |

The heading says what it comes down to, in words: "10,412 of 12,480 clips kept",
"2 of 9 datasets ready to use".

## Buttons and fields

- 30px high, radius 7, 1px inset line in the border colour, no fill. Hover fills 6% of the text colour.
- No solid black buttons. Only Save inside a small menu is dark.
- Icon buttons have no line: 28 to 30px, radius 6.
- Menus: white, radius 9, 4px padding, options 30px high, `0 0 0 1px rgb(0 0 0 / 0.08), 0 10px 28px rgb(0 0 0 / 0.16)`.

## Rows

- One line per row, 44 to 48px, with no lines between them. Facts under a heading have a hairline between them.
- Hover is 3.5% of the text colour, picked is 6%, radius 7, reaching 10px past the text so the text lines up with the heading.
- In a table, every column edge and row edge can be dragged, and a double-click puts it back. A column never gets narrower than the first four letters of its heading.
- An open row and what it holds are one card: a 1px line in 20% of the text colour, radius 7, all white. What it holds lines up under the row’s name, and 10px stays free before the next row.
- Faces are 20 to 22px and round, with the first name beside them.

## Colour

Colour is for data only, and always means the same thing.

| Colour | Means |
| --- | --- |
| `#a5d8b0` | agreed, done |
| `#f6a273` | not agreed |
| `#c8321f` | something went wrong |
| `#ee4023` | the playhead |
| `#bce3f8` `#fae08a` `#c1e7bb` `#d8cbfb` `#fbc8b6` `#fab9d3` `#e4e5e9` | labels, with dark text on them |

Amounts are flat blocks and radius 2 to 5, never thin round
bars. The same label keeps its colour in every component.

## Words

As few words as will do. Plain sentences and first names. No status badges, no marks that need decoding,
and no colour squares beside choices, because they look like checkboxes.
