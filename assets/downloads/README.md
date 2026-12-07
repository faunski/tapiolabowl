# League Downloads Folder

Drop any custom PDFs or files you want to share on the **Rules → Downloads** page into this folder (for example, `house-rules.pdf` or `tapiola-cup-pack.pdf`).

Then add an entry to `CUSTOM_DOWNLOADS` at the top of `src/rules.js`, like this:

```js
{
  title: 'Tapiola League House Rules',
  desc: 'Local house rules and schedule notes for Season 1.',
  file: 'downloads/house-rules.pdf',
  tag: 'PDF'
}
```

When `python3 build.py` runs (and when Cloudflare publishes the site), every file in this folder is copied automatically into `site/downloads/`.
