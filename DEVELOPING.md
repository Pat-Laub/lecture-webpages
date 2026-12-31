# Developing lecture-webpages

Notes for working on the extension itself. To use it, start with the [README](README.md).

## Everything it changes

A deck rendered to `html` as well keeps the sizes and page breaks chosen for the
slides, which rarely suit a web page. So here:

- Columns keep the slide's proportions while their content fits, go underneath
  each other when it doesn't, and always stack on a phone.
- A picture beside text is centred against it, and so is a column that starts
  with a space (a `<br>`, or an empty `div` with a `height`). Other spaces added
  by hand are dropped, as the page has its own.
- Pictures, videos and embeds shrink to the page and keep their shape.
- Pictures far down load one at a time once the page has, or sooner if scrolled near,
  with their space kept until then. WebP
  pictures load with the page, as does an SVG with only a `viewBox` that isn't given a
  width, and every picture in Quarto 2.
- KaTeX formulas far down the page are drawn just after the first screen, which then
  appears sooner. A link to a section draws them all first, to land in the right place.
- Resting the pointer on a link to another page of the site starts fetching that page.
- ⌘P or Ctrl+P loads every picture, then prints. Printed from the menu instead, Safari
  and Firefox leave out the pictures not yet loaded.
- A wide formula, table or line of code scrolls by itself, not the whole page.
- A title that is blank, repeated or "(continued)" is dropped.
- With a dark theme, the light/dark button floats at the top right rather than
  sitting in the sidebar, which a phone hides.
- Hidden answers open from the keyboard, and anything that scrolls can be
  scrolled from it.
- A picture or embed with no description is named after its caption or section, so
  a screen reader says something better than a file name. A `fig-alt` that says what the
  picture shows is better still.

## Quarto 2

It works in Quarto 1 and Quarto 2, though Quarto 2 still lists repeated titles in the table of contents.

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
