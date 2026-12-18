"""Lets a themed SVG switch to its dark colours when a page asks for NAME.svg#dark.

Safari ignores prefers-color-scheme inside an SVG shown with <img> or <picture>, so dark-mode ink stayed dark on a
dark page. Pages show these figures with {% include svg.html %}, which in dark mode loads NAME.svg#dark. For each
@media (prefers-color-scheme: dark) block, this adds the same rules under :root:target, and gives the <svg> the id
"dark" so that #dark targets it. Browsers that do read the media query see the same colours either way.

Run from the repo root after making or replotting a figure:  python3 _tools/svg_dark.py [FILE.svg ...]
With no files it updates every SVG in the site that has a dark-mode block. Running it twice changes nothing.
"""
import os, re, sys

MEDIA = re.compile(r"@media\s*\(\s*prefers-color-scheme:\s*dark\s*\)\s*\{")


def block_end(css, i):
    """Index just past the } that closes the { before position i."""
    depth = 1
    while depth:
        depth += {"{": 1, "}": -1}.get(css[i], 0)
        i += 1
    return i


def targeted(body):
    """The rules of one dark-mode block, rewritten to apply when the SVG is loaded as #dark."""
    out = []
    for sel, decls in re.findall(r"([^{}]+)\{([^{}]*)\}", body):
        sels = [s.strip() for s in sel.split(",")]
        sels = [":root:target" if s == ":root" else ":root:target " + s for s in sels]
        out.append("%s { %s }" % (", ".join(sels), " ".join(decls.split())))
    return "\n".join(out)


def add_dark_target(svg):
    """The SVG text with #dark support added; unchanged if it has no dark-mode block or already has it."""
    if ":root:target" in svg or not MEDIA.search(svg):
        return svg
    parts, i = [], 0
    for m in MEDIA.finditer(svg):
        end = block_end(svg, m.end())
        parts.append(svg[i:end] + "\n" + targeted(svg[m.end():end - 1]))
        i = end
    svg = "".join(parts) + svg[i:]
    return re.sub(r"<svg\b(?![^>]*\sid=)", '<svg id="dark"', svg, count=1)


if __name__ == "__main__":
    files = sys.argv[1:] or [os.path.join(d, f) for d, _, fs in os.walk(".") if not d.startswith(("./_site", "./.")) for f in fs if f.endswith(".svg")]
    for f in sorted(files):
        s = open(f).read()
        t = add_dark_target(s)
        if t != s:
            open(f, "w").write(t)
            print("updated", f)
