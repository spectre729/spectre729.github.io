"""Check portfolio page structure and local links without external dependencies."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.urls = []
        self.controls = []
        self.current = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag in ("a", "link", "script", "img"):
            url = attrs.get("href") or attrs.get("src")
            if url:
                self.urls.append(url)
        if "aria-controls" in attrs:
            self.controls.append(attrs["aria-controls"])
        if attrs.get("aria-current") == "page":
            self.current.append(attrs.get("href"))


def main():
    errors = []
    pages = {}
    for path in sorted(ROOT.glob("*.html")):
        parser = Page()
        parser.feed(path.read_text(encoding="utf-8"))
        pages[path.resolve()] = parser
        for element_id, count in Counter(parser.ids).items():
            if count > 1:
                errors.append(f"{path.name}: duplicate id {element_id}")
        for control in parser.controls:
            if control not in parser.ids:
                errors.append(f"{path.name}: missing controlled id {control}")
        expected = 0 if path.name == "gallery.html" else 1
        if len(parser.current) != expected:
            errors.append(f"{path.name}: unexpected aria-current count")

    for path, parser in pages.items():
        for value in parser.urls:
            url = urlsplit(value)
            if url.scheme or url.netloc:
                continue
            if url.path.startswith("/"):
                destination = (ROOT / unquote(url.path).lstrip("/")).resolve()
            else:
                destination = (path.parent / unquote(url.path)).resolve() if url.path else path
            if not destination.is_file():
                errors.append(f"{path.name}: missing local target {value}")
            elif url.fragment and destination in pages:
                if unquote(url.fragment) not in pages[destination].ids:
                    errors.append(f"{path.name}: missing anchor {value}")

    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Passed local link, unique ID, and navigation checks for {len(pages)} HTML pages.")


if __name__ == "__main__":
    main()
