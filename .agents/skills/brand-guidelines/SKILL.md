# Brand Guidelines

School SI should feel like a well-kept school: calm, precise and quietly expensive.
The identity comes from two things every Indonesian middle school knows: the navy and
white SMP uniform, and the *roster* (breeze-block) wall in morning sun.

Design references in Figma:

- Landing page: https://www.figma.com/design/PNcYnnKPToR1f9kCd2qmFH
- App screens: https://www.figma.com/design/BWt2MwoQajoba3N7D4BTyL

## Rollout

The landing page, login, teacher area and student area use this brand now, through the
`data-brand="navy"` scope in `src/styles/tokens.css`. Every teacher page is redesigned, so
copy its patterns. The student area is done too.
In Admin the menu, overview, Classes, Users, Schedule, Attendance
and Announcements are done. Its other pages inherit the
colors and type until their turn.

Students mostly use phones. Design their pages at 390px first, keep the menu at the
bottom, and give a due date its own column so it is never cut off.

Wrap a whole area in `BrandScope`, not a plain attribute, so its dialogs match too. When the last screen has moved,
lift the scoped values into `:root` and delete the old accents.

Do not add new orange, blue or green accents, Poppins, or Lora to any screen.

## Principles

1. **One focus per screen.** Lead with the single thing the person came for, in large type.
2. **Lines and space, not boxes.** Separate rows with a hairline. Never put a card in a card.
3. **Colour carries meaning.** Navy is the brand. Red means late, absent or below KKM.
4. **Quiet by default.** Normal states stay plain so exceptions stand out.
5. **Be specific.** Write "From the first bell to the last grade", not "Empowering education".

## Colour

Always use the semantic token, never the hex value.

| Role | Token | Light | Dark |
|---|---|---|---|
| Page background | `--bg-canvas` | `#fbfcfd` | `#0b101b` |
| Raised surface | `--bg-surface` | `#ffffff` | `#101726` |
| Tinted band | `--bg-subtle` | `#eff2f6` | `#151c2b` |
| Hairline | `--border-default` | `#d9dee6` | `#263044` |
| Main text | `--ink-primary` | `#0f1524` | `#f2f5f9` |
| Supporting text | `--ink-secondary` | `#566074` | `#98a4b8` |
| Brand panel | `--brand-navy` | `#14233f` | `#1b2d50` |
| Text on navy | `--brand-on-navy` | `#ffffff` | `#ffffff` |
| Quiet text on navy | `--brand-haze` | `#b9c3d4` | `#b9c3d4` |
| Photo shade | `--brand-shade` | `#0b162b` | `#0b162b` |
| Problem | `--accent-danger` | `#a3322a` | `#f0958b` |

Gradients are only allowed as a navy shade over a photo, to keep text readable.

## Typography

One family everywhere: **Schibsted Grotesk**, in Regular (400) and Medium (500).
Build hierarchy with size and space, not with bold weights or a second typeface.

| Use | Primitive | Size | Tracking |
|---|---|---|---|
| Landing hero | `DisplayTitle` | 56 to 104px | -4.5% |
| Section statement | `Headline` | 32 to 48px | -3.2% |
| Section heading | `EditorialTitle` | 25 to 30px | -2.6% |
| Long quote or letter | `LeadText` | 20 to 26px | -1.4% |
| Reading text | `Copy` | 17px | -0.6% |
| Captions and rows | `Caption` | 15px | -0.3% |

- Use sentence case. No all-caps labels and no small heading above a heading.
- Use tabular numbers only in right-aligned number columns. In running text they leave
  gaps around full stops and commas.

## Layout

- Desktop uses a one third, two thirds split: heading on the left, content on the right.
- Page margin is 20px on mobile and 32px on desktop. Column gap is 24px.
- Landing sections are 104px apart on mobile and 200px on desktop.
- Corners are 4px. No shadows.

## Components

- **Buttons:** solid ink for the main action, outlined for the rest, white on photos.
  One solid button per view.
- **Badges:** only when something needs action. Otherwise use plain text.
- **Icons:** only where a word will not fit. Navigation uses words.
- **Mark:** one roster block. The school's uploaded logo replaces it.

## Photography

- Real places and materials at the school, in low morning or late afternoon sun.
- Navy, white, teak and concrete. Natural colour, straight lines, plenty of empty space.
- Do not publish recognisable students without written consent from their guardians.
- Landing photos live in `src/assets/landing/`. Replace a file with the same name to
  update the page. The three wall files are the permanent brand image: `wall.jpg`
  is the still, `wall-shade.jpg` and `leaf-shadows.jpg` feed the moving version. The
  others are AI-generated stand-ins to replace before launch.

## Landing page

The landing page introduces the School SI app, not a school. Every feature it mentions
must exist in the product. School details belong in the school profile.

## Motion

- Motion should feel like light and air: slow, soft and never bouncing.
- **Wall:** leaf shadows drift across it. The wall itself never moves.
- **Top bar:** clear over the hero, then a compact frosted bar after scrolling.
- **Reveals:** content arrives once from a 9px blur over 0.9 seconds, 110 to 140ms apart.
- **Previews:** one small change at a time, such as a status or the exam timer.
- Everything is still when the visitor asks for reduced motion.
- **Login:** the same wall fills a framed panel and carries the school name. The form
  sits on plain paper without a card, and enters once.
- App screens do not use reveals or looping motion. People there are working. The one
  exception is a home page, where the wall may carry the single most useful thing now.

## App screens

- Lead with what the person needs this minute, then lists, then news.
- Use `RowList` with hairlines for lists. Do not put a card around every item.
- State a status in words. Ink means it needs action, grey means it does not.
- Keep settings in the account menu, never in the top bar.
- Write choices as whole words with `ChoiceGroup`, never as coded letters. The normal
  answer stays quiet, an exception turns ink, and a problem turns red.
- Start from the usual case so people only record exceptions.
- Keep the main action and a live summary in a bar at the bottom of long forms.
- Say plainly when work is not saved, and never drop it when someone looks elsewhere.
- Use the `plain` tabs and tables on a page. The boxed ones remain for older screens.

## Avoid

Coloured card edges, rotating accents, rows of identical icon cards, pill badges for
normal states, decorative gradients, and generic school slogans.
