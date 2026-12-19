# valleysprings.github.io

Personal academic homepage of Jiawei (David) Zhou, served as a plain static site on GitHub Pages (`.nojekyll`, no build step).

## Layout

```
index.html              Homepage (news list and publication data live inline)
assets/css/home.css     Homepage styles (light/dark theme)
assets/js/home.js       News toggle, publication rendering, theme switch
assets/css/blog.css     Blog post styles
blog/rsi-survey/        RSI survey blog post and its figures
files/                  CV and thesis PDFs
images/                 Profile photo
```

## Editing

- **News:** add a `<li>` at the top of `.news-list` in `index.html`; the first seven show by default.
- **Publications:** edit the JSON in `<script id="publications-data">` at the bottom of `index.html`.
- **Cache busting:** bump the `?v=` query on CSS/JS links after changing them.

## Preview locally

```sh
python3 -m http.server 8000
```
