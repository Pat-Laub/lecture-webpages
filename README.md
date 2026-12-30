# lecture-webpages

Turn lecture slides into web pages that are pleasant to read.

![A slide, the same slide on a web page, and the page on a phone in dark mode](images/demo.png)

Quarto can publish one `.qmd` file as both slides and a web page, but the page keeps sizes
and breaks that were chosen for the slides. This extension tidies that up. It is the
partner of [lecture-slides](https://github.com/Pat-Laub/lecture-slides), which does the
slides.

## Getting started

In your project's folder, run

```sh
quarto add Pat-Laub/lecture-webpages
```

then add this to `_quarto.yml`, or to the top of a `.qmd` file:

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

Leave out `dark` for a page that is always light.

## What you get

- **Columns that adapt.** They sit side by side while they fit, and stack on a phone.
- **Pictures and videos that fit** the page and keep their shape.
- **Wide formulas, tables and code** that scroll by themselves, not with the whole page.
- **Fewer headings.** A title that is blank, repeated or "(continued)" is dropped.
- **Faster pages.** Most pictures load as you scroll to them, and formulas far down the
  page wait until the top is showing.
- **Easier access.** Hidden answers and scrolling areas work from the keyboard, and
  pictures without a description borrow one from their caption or section. Your own
  `fig-alt` is better still.

To print, press <kbd>⌘P</kbd> or <kbd>Ctrl+P</kbd>. From the menu, Safari and Firefox leave
out pictures you haven't scrolled to. [DEVELOPING.md](DEVELOPING.md) has the full list of
what changes.

## Changing the colours

List a theme of your own after `lecture-webpages.scss`:

```scss
/*-- scss:defaults --*/
$link-color: #b93a25 !default;
$web-accent: #fedc00 !default;      // rules, bars and the active page
$web-on-accent: #383D3D !default;   // words and icons on the accent
```

List `lecture-webpages-dark.scss` last, so that its colours win on a dark page. A rule that
sets a colour of its own needs one for each: `if($web-dark, #9bbbd7, #0055cc)`.

## A home page for the course

There are styles for one: a `.course-overview` box at the top, then `.module-card`s in a
`.lecture-grid`. Title each card with a `.module-label`, and use `.pdf-link` for small links.

```markdown
::: {.course-overview}
About the course.
:::

::: {.lecture-grid}
::: {.module-card}
#### [Week 1]{.module-label} Getting started
- [Introduction](week-1.qmd) [(pdf)](week-1.pdf){.pdf-link}
:::
:::
```

Working on lecture-webpages itself? See [DEVELOPING.md](DEVELOPING.md).
