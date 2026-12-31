# The library's look

Every component should look like it came from the same product. The Dataset
table and the Data table set the style, and the others follow them. Compare
a new component with their pages before showing it.

Components can't import shared code, because each one is exported on its own. So
these values are written into every component's tokens and CSS.

## Frame and text

| What | Value |
| --- | --- |
| Frame | white, 1px `#e6e6e8` line, radius 12, no shadow |
| Padding | 18 (14 small, 22 large), the same from the frame to the heading, the rows and the panels |
| Text | `#17181c`, 13px (12 small, 14 to 14.5 large) |
| Quiet text | `#696b73`: headings of columns, dates, units |
| Names and buttons | weight 500 |
| Heading | 1.46em or larger, weight 550, letter spacing -0.015em. A quiet line under it only when it adds something |

The heading says what it comes down to, in words: "10,412 of 12,480 clips kept",
"2 of 9 datasets ready to use".

## How a component is built

From top to bottom, each part reaching the frame on both sides with a 1px line between them, so nothing hangs loose:

1. **Heading bar.** White, at least 58px high. The heading on the left, the one primary button at the far right, a link or a search before it.
2. **Band.** Grey, 3% of the text colour, only for headings: those of columns (30 to 36px) or the times over a timeline.
3. **Rows**, a bar or a timeline, on white.

What is open or picked sits on 8% of the primary colour, never on the grey, so an open first row doesn't run together with the headings above it. In it are white panels: a 1px line, radius 7, and headings in a tinted 34px strip. A link that belongs to a panel sits at the right of that strip. Pictures beside them have radius 7 and no line. Footage that is worked on, as in Video annotation, runs to the frame.

A choice is a row in a panel with an outlined button at its right. Once it is made the buttons go and the rows stay as a record, at the same height.

## Buttons and fields

Three kinds, so the eye finds the next step first. All are 30px high, weight 500.

| Kind | Looks like | For |
| --- | --- | --- |
| Primary | filled `#2a4bd7`, white text, radius 7 | the one thing to do next: New dataset, Settle this clip, Check for changes |
| Outlined | 1px inset line in the border colour, radius 7, hover fills 6% of the text colour | everything else you can do: Start labelling, Review, Choose, Try again |
| Link | `#2a4bd7` text, no box, underlined on hover | looking further or taking something with you: Open dataset, Download labels, Download record, Show more, Undo |

- Actions of the same weight look the same. A button repeated down a list, one per line, is outlined on every line, such as Start labelling and Review.
- An action keeps its kind wherever it shows up. Download labels is a link in every row.
- One primary button in a component, such as New dataset at the top. More than one and none of them stands out.
- No solid black buttons.
- In the code: `data-kind="primary"` or `data-kind="link"` on the button. Outlined needs nothing.
- Settle this clip and Settle next sit in the heading bar, like New dataset, not beside what they act on.
- Links that take you or something away have a 14px icon: an arrow after Open dataset, a tray before Download.
- In a chat the primary button is Send, inside the field it sends. New chat is outlined.
- Try again is outlined beside a row, and primary when it is the only thing on the page.
- Icon buttons have no line: 28 to 30px, radius 6.
- Menus: white, radius 9, 4px padding, options 30px high, `0 0 0 1px rgb(0 0 0 / 0.08), 0 10px 28px rgb(0 0 0 / 0.16)`.

## Rows

- One line per row, 44 to 48px. Facts under a heading have a hairline between them.
- Nothing in a table hangs loose. The table runs to the frame on every side, with a hairline under every row. Its headings sit in a 36px band, 3% of the text colour, with a line above and below. The heading, search and the primary button sit in the white bar above it.
- A sheet of raw data also has lines between its columns.
- Hover is 3.5% of the text colour, picked is 8% of the primary colour. In a table they fill the row from edge to edge; elsewhere they have radius 7.
- In a table, every column edge and row edge can be dragged, and a double-click puts it back. A column never gets narrower than the first four letters of its heading.
- An open row and what it holds are one block in the picked tint, with no line between them. What it holds sits in white panels: a 1px line, radius 7, the panel’s own headings in a tinted 34px strip. The panels line up with the row’s left and right edges.
- Faces are 20 to 22px and round, with the first name beside them.

## Colour

Colour always means the same thing. Blue is for what you can do or have picked; the rest is for data.

| Colour | Means |
| --- | --- |
| `#2a4bd7` | the primary button, links, Play, what is picked or open, the focus ring |
| `#a5d8b0` | agreed, done |
| `#f6a273` | not agreed |
| `#c8321f` | something went wrong |
| `#ee4023` | the playhead |
| `#bce3f8` `#fae08a` `#c1e7bb` `#d8cbfb` `#fbc8b6` `#fab9d3` `#e4e5e9` | labels, with dark text on them |

Amounts over time are one light blue, `#bce3f8`, and the part that belongs to the open row is the primary colour. Don't stack the label colours in a chart: colour-blind people can't tell several of them apart.

Amounts are flat blocks and radius 2 to 5, never thin round
bars. The same label keeps its colour in every component, as a block with its name on it. Next to a name in a list it is a 4px stroke.

## Words

As few words as will do. Plain sentences and first names. No status badges, no marks that need decoding,
and no colour squares beside choices, because they look like checkboxes.

## Filters, switches and changes

- A heading that filters has a small arrow and opens a menu. Once set, it shows the choice in the primary colour instead of its own name.
- A rule that is on or off has a switch, 34 by 20px, radius 6, filled with the primary colour when on. It is never on a button.
- Something that changes what people get, such as moving traffic or a sign-in rule, waits until it is applied or saved, and says what it will do first. Cancel puts it back.
- A question that needs a yes is the heading. If someone changes a fact in it, the heading changes too, and what was asked for stays beside the field.
- A problem is said in words, in `#c8321f`. Something to look at is `#a94a14`.
- On a narrow frame, columns fold away in order of use, and the lists inside an open row turn into lines with the facts under the name.
