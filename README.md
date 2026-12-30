# lecture-webpages

A Quarto extension for a course's web pages: how they look, and how material
written as reveal.js slides reads on them. It is the web-page counterpart of
[lecture-slides](https://github.com/Pat-Laub/lecture-slides), which does the slides.

```yaml
format:
  html:
    theme:
      light: _extensions/Pat-Laub/lecture-webpages/lecture-webpages.scss
      dark:
        - _extensions/Pat-Laub/lecture-webpages/lecture-webpages.scss
        - _extensions/Pat-Laub/lecture-webpages/lecture-webpages-dark.scss
    respect-user-color-scheme: true
    filters:
      - lecture-webpages
```

Leave out `dark` for a page that is always light. It works in Quarto 1 and
Quarto 2, though Quarto 2 still lists repeated titles in the table of contents.

## What it does

A deck rendered to `html` as well keeps the sizes and page breaks chosen for the
slides, which rarely suit a web page. So here:

- Columns keep the slide's proportions while their content fits, go underneath
  each other when it doesn't, and always stack on a phone.
- A picture beside text is centred against it, and so is a column that starts
  with a space (a `<br>`, or an empty `div` with a `height`). Other spaces added
  by hand are dropped, as the page has its own.
- Pictures, videos and embeds shrink to the page and keep their shape.
- A picture loads when it is scrolled near, with its space kept until then. WebP
  pictures load with the page, as does an SVG with only a `viewBox` that isn't given a
  width, and every picture in Quarto 2.
- KaTeX formulas far down the page are drawn just after the first screen, which then
  appears sooner. A link to a section draws them all first, to land in the right place.
- Resting the pointer on a link to another page of the site starts fetching that page.
- ⌘P or Ctrl+P loads every picture, then prints. Printed from the menu instead, Safari
  and Firefox leave out the pictures not yet scrolled to.
- A wide formula, table or line of code scrolls by itself, not the whole page.
- A title that is blank, repeated or "(continued)" is dropped.
- With a dark theme, the light/dark button floats at the top right rather than
  sitting in the sidebar, which a phone hides.
- Hidden answers open from the keyboard, and anything that scrolls can be
  scrolled from it.
- A picture or embed with no description is named after its caption or section, so
  a screen reader says something better than a file name. A `fig-alt` that says what the
  picture shows is better still.

It also has styles for a course's home page: put a `.course-overview` box at the
top, then `.module-card`s in a `.lecture-grid`, each titled with a
`.module-label`, with `.pdf-link` for the small links. `lecture.qmd` has one of each.

## Changing the colours

Every setting is a `!default`, so a theme listed after `lecture-webpages.scss` can
change it:

```scss
/*-- scss:defaults --*/
$link-color: #b93a25 !default;
$web-accent: #fedc00 !default;      // rules, bars and the active page
$web-on-accent: #383D3D !default;   // words and icons on the accent
```

List `lecture-webpages-dark.scss` last, so that its colours win on a dark page. Quarto
lays the dark page's rules over the light one's, so a rule that sets a colour of
its own needs both: `if($web-dark, #9bbbd7, #0055cc)`.

## Testing

```sh
npm install         # first time
npx playwright install chromium firefox webkit
npm run render      # quarto render, into docs/
npm test            # chromium, firefox, webkit
npm run render:q2   # the same page from Quarto 2, into build/q2/
npm run test:q2
```

## Releasing

Raise the version in `_extension.yml` and commit it, then run `release-extension`,
which tags the extension's folder on its own as `vX.Y.Z`. Projects pick the release up
with `update-extensions`.
