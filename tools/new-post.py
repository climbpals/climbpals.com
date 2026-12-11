#!/usr/bin/env python3
"""Start a new blog post.

    python3 tools/new-post.py "Post title" "One-sentence summary"

Creates blog/<slug>/index.html from tools/post-template.html and adds a card for it
at the top of blog/index.html. Then open the new file and write the post.
"""
import datetime
import html
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
MARKER = '<!-- posts: new-post.py adds new posts here, newest first -->'


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    title, summary = sys.argv[1].strip(), sys.argv[2].strip()
    slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')
    folder = ROOT / 'blog' / slug
    if folder.exists():
        sys.exit(f'blog/{slug}/ already exists')

    today = datetime.date.today()
    long_date = f'{today:%B} {today.day}, {today.year}'
    t, s = html.escape(title), html.escape(summary)

    post = (ROOT / 'tools' / 'post-template.html').read_text()
    for key, value in {'TITLE': t, 'SUMMARY': s, 'DATE': today.isoformat(), 'DATE_LONG': long_date}.items():
        post = post.replace('{{' + key + '}}', value)
    folder.mkdir(parents=True)
    (folder / 'index.html').write_text(post)

    index_path = ROOT / 'blog' / 'index.html'
    index = index_path.read_text()
    card = (f'{MARKER}\n      <li><a href="/blog/{slug}/"><time datetime="{today.isoformat()}">{long_date}</time>'
            f'<h2>{t}</h2><p>{s}</p></a></li>')
    index_path.write_text(index.replace(MARKER, card, 1))
    print(f'Created blog/{slug}/index.html')


if __name__ == '__main__':
    main()
