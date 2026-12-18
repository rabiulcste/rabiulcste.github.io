"""Turns a themed matplotlib SVG (colours as var(--name), palette in its own <style>) into a figure a page can inline.

Run from the repo root:  python3 _tools/inline_svg.py SRC.svg... --out _includes/hsp --class hsp-plot
It drops the XML header, metadata, comments and the SVG's own <style> (the page's CSS sets the palette on the
--class selector, light and dark, so every browser themes the figure the same way), prefixes every id with the
file name's initials so several figures can share a page (ids nothing points to are dropped), and writes
OUT/NAME.svg. Pages inline it with {% include hsp/NAME.svg alt="..." %}; the alt becomes its aria-label.
Give it the plotting script's output, not a file it already wrote (that one is already converted).
"""
import argparse, os, re

ap = argparse.ArgumentParser()
ap.add_argument("src", nargs="+")
ap.add_argument("--out", required=True)
ap.add_argument("--class", dest="cls", required=True)
a = ap.parse_args()

for src in a.src:
    name = os.path.splitext(os.path.basename(src))[0]; pre = "".join(w[0] for w in name.split("_")) + "-"
    s = open(src).read()
    s = s[s.index("<svg"):]                                                   # XML declaration and DOCTYPE
    s = re.sub(r"\s*<metadata>.*?</metadata>", "", s, flags=re.S)
    s = re.sub(r"\s*<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"\s*<style[^>]*>.*?</style>", "", s, flags=re.S)
    s = re.sub(r"<defs>\s*</defs>", "", s)
    s = re.sub(r'\bd="([^"]*)"', lambda m: 'd="%s"' % " ".join(m.group(1).split()), s)   # path data on one line
    s = re.sub(r">\s+<", ">\n<", s)
    used = set(re.findall(r'href="#([^"]+)"', s)) | set(re.findall(r"url\(#([^)]+)\)", s))
    s = re.sub(r' id="([^"]+)"', lambda m: f' id="{pre}{m.group(1)}"' if m.group(1) in used else "", s)
    s = re.sub(r'(xlink:href|href)="#([^"]+)"', lambda m: f'{m.group(1)}="#{pre}{m.group(2)}"', s)
    s = re.sub(r"url\(#([^)]+)\)", lambda m: f"url(#{pre}{m.group(1)})", s)
    s = re.sub(r"<svg ", f'<svg class="{a.cls} fig-svg" role="img" aria-label="{{{{ include.alt }}}}" ', s, count=1)
    os.makedirs(a.out, exist_ok=True)
    open(os.path.join(a.out, name + ".svg"), "w").write(s.strip() + "\n")
    print(src, "->", os.path.join(a.out, name + ".svg"), len(s) // 1024, "KB")
