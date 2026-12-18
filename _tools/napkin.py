"""Draws the site's napkin sketches as pen strokes: the FPO vs LRR sums (mirror descent RL), the one-network idea (DEM),
the practice loop with its measured frontier (HSP; the numbers are in hsp-frontier.json), and learning in a dream (DRIFT).

Run from the repo root:  python3 _tools/napkin.py
Each sketch has a wide version and a stacked -phone version. No fonts: every letter is a few strokes, jittered a
little each time it is written, so repeated letters differ the way handwriting does.
"""
import json, math, random
from svg_dark import add_dark_target   # lets pages ask for NAME.svg#dark (Safari ignores dark mode in SVG images)

# glyph: (advance, strokes). Baseline 0, x-height 10, capitals 16, y up. "|" lifts the pen, "!" marks a sharp corner.
G = {
 "a": (11, "8,9 5,10.4 1.5,8 1,3 3.5,0 7,2 8,6|8.3,10 8,4 8.8,.5 10,.3"),
 "b": (10.5, "1,16.5 .8,8 1,0|1,6 4,10 8,8 8.2,3 5,-.2 1.2,1.5"),
 "c": (9.5, "8,8.5 5,10.2 1.3,7.5 1.2,2.5 4.5,-.2 8.2,1.8"),
 "d": (11, "8,8.5 5,10.3 1.3,7.5 1.2,2.5 4,-.1 7.5,2.5|8.3,16.5 8,8 8.2,1 9.3,.1"),
 "e": (9.8, "1.3,5 5,5.6 8,7.2 6.8,10 3.6,10 1.2,6.5 1.6,2 5,-.2 8.5,2"),
 "f": (7.5, "7.5,15 5.3,16.6 3.4,14 3.2,7 3.1,-.2|.5,9.2 3.5,9.6 7,9.9"),
 "g": (10.5, "8,8.8 4.5,10.2 1.2,7 1.8,2 5,.3 7.8,4|8.3,10 8.3,2 7.5,-4 4.5,-5.8 1.2,-3.8"),
 "h": (10, "1,16.5 .9,8 1,0|1,5.5 4,9.8 7,9 7.5,5 7.6,0"),
 "i": (4, "1.2,10 1.1,5 1.5,0|1.3,14.2 1.5,14.6"),
 "j": (5.5, "3,10 3,0 2.3,-4.5 -.5,-5.2|3.1,14.2 3.3,14.6"),
 "k": (9, "1,16.5 1,0|7.5,10 1.3,4.6! 7.8,0"),
 "l": (4.6, "1.2,16.5 1.1,6 1.5,.8 3.2,.2"),
 "m": (13, "1,10 1,0|1,6 3.5,10 5.5,8.5 5.7,0|5.7,6 8.3,10 10.3,8.5 10.5,0"),
 "n": (10, "1,10 1,0|1,5.5 4,10 7,8.8 7.5,0"),
 "o": (10, "5,10.2 1.5,8 1.1,3 4.5,-.2 8.2,2.5 8.2,7.5 4.6,10.3"),
 "p": (10, "1,10 1,0 .8,-6|1,6.5 4,10.2 8,8 8,3 5,0 1.1,2"),
 "r": (7.2, "1,10 1,0|1,5.5 3.5,9.5 6.5,9.6"),
 "s": (8.6, "7,8.6 4.3,10.2 1.6,8.2 4,5.5 6.9,3 4.6,-.1 1,1.3"),
 "t": (7.6, "3.3,14.5 3.1,4 3.8,.5 6.6,.7|.5,9.8 6.6,10.2"),
 "u": (10.3, "1,10 1,3.5 3.5,-.1 7,3|7.6,10 7.5,3 8.5,.2"),
 "v": (8.8, ".8,10 4,0! 7.6,10.3"),
 "w": (12, ".8,10 3,0! 5.5,7.5! 8,0! 10.6,10.3"),
 "y": (10, ".9,10 1.4,5 4,3.3 7.3,6|7.7,10 7.5,0 6,-5.2 2,-5"),
 "A": (12.5, ".5,0 6,16.5! 11.2,0|2.8,5.6 9,5.8"),
 "D": (12.5, "1.2,16.3 1,0|1.1,16 6,15.9 10.3,12 10.2,4.5 6,.5 1,.2"), "I": (4.5, "1.7,16.4 1.4,0"),
 "F": (10.5, "1.2,16.3 1,0|1.2,16 9,16.6|1.1,8.5 7.5,8.8"),
 "L": (10, "1.2,16.5 1,.4! 9,.2"),
 "M": (14.5, "1,0 1.8,16.5! 7,5! 12,16.5! 13,0"),
 "O": (14.3, "7,16.6 2,13.5 1,6.5 4,.3 9.5,.5 12.7,6.5 11.5,13.8 6.5,16.7"),
 "P": (11, "1.2,16.3 1,0|1.1,16 6,16.7 9.6,13.5 8,9 1.2,7.8"),
 "R": (11.5, "1.2,16.3 1,0|1.1,16 6,16.7 9.4,13.5 8,9.2 1.2,8|4,8 10,0"),
 "T": (10.5, "5.3,16.2 5.1,0|.5,16.2 10,16.6"), "V": (11.5, ".6,16.5 5.6,0! 10.8,16.7"),
 "z": (9.3, "1,9.8 7.8,10! 1,.3! 8.3,.5"), "'": (3.5, "1.8,16.8 1.4,13.4"),
 "0": (10.5, "5,16.3 1.5,13 1,6 3.5,.2 7,.9 9,7.5 8,14 4.8,16.4"),
 "1": (7, "1,13 4,16.4! 4,0"),
 "2": (10.3, "1.2,12.8 4,16.3 7.9,14 7.3,9.5 1,.3! 9,.4"),
 "3": (10.2, "1.2,14.6 5,16.4 8,13.5 6.5,9.6 3.8,8.7! 7.5,8 8.7,4 5.5,0 1,1.6"),
 "4": (10.5, "6.3,16.3 .8,5.5! 9.6,5.8|7,10 6.9,-.2"),
 "5": (10.2, "8.3,16.2 2,16! 1.5,9.5! 5,10.3 8.7,7 7.5,1.5 4,-.2 .9,1.6"),
 "6": (10, "7.5,16 3.3,12 1.2,5.5 3.3,.3 7,.6 8.7,4.5 6.3,8.6 2.6,7.5 1.5,5"),
 "7": (9.8, "1,16 8.8,16.2! 3.8,0"),
 "8": (10.2, "7.9,14 5,16.3 2,14 3,10.5 7.5,7.5 8.7,3.5 5,-.1 1.2,3 3,7.4 7.4,11 8,13.8"),
 ".": (4, "1,.1 1.4,.5"), ",": (5, "1.8,1 1.6,-1.5 .6,-3.3"),
 "(": (6, "4.5,19 1.3,13 1,4 4,-3.5"), ")": (6, "1,19 4.3,13 4.6,4 1.5,-3.5"),
 "=": (10.5, "1,8.6 8.6,8.9|1,4.4 8.7,4.7"), "+": (10, "5,10.5 5,2|1,6.2 9,6.4"), "-": (9, "1,6.3 7.6,6.5"),
 "~": (11, "1,8.6 3,10.1 6,8.1 9,9.4|1,4.6 3,6.1 6,4.1 9,5.4"),
 ">": (18, ".5,6.4 8,6.7 16,6.4|12,10 16.3,6.4! 12,3"),
 "x": (9.5, "1,9 7.5,1.8|7.6,9.2 1,1.6"),
 "|": (4.5, "2,18 2,-3"), "/": (9, "7.5,17 1,-1"), ":": (4.5, "1.6,8 1.9,8.4|1.5,2 1.8,2.4"),
 "?": (9.5, "1,13 4,16.3 7.5,13.5 4.3,8.5 4,5.5|4,.1 4.3,.5"),
 "E": (9, ".8,3 5,9.5 6.8,14.3 5.3,16.6 3,14 2.6,6 3.6,.4 6.3,1.3 7.5,3|2.4,19.6 5.4,22.6! 8.4,19.4"),   # l-hat
 "K": (8.8, "1,10 .9,0|7,10.2 1.3,5! 7.5,.2"),                                                         # kappa
}

class Sheet:
    def __init__(s, w, h, seed):
        s.w, s.h, s.r, s.p, s.dots = w, h, random.Random(seed), [], []
    def j(s, a): return s.r.uniform(-a, a)
    def curve(s, pts, color, width, corners=()):
        """Smooth pen stroke through pts (Catmull-Rom as Beziers); corners are indices where the pen turns sharply."""
        n, d = len(pts), "M%.1f %.1f" % pts[0]
        def tan(i):
            if i in corners or i in (0, n - 1): return None
            return ((pts[i+1][0] - pts[i-1][0]) / 6, (pts[i+1][1] - pts[i-1][1]) / 6)
        for i in range(n - 1):
            a, b = pts[i], pts[i+1]; ta, tb = tan(i), tan(i + 1); c = ((b[0]-a[0]) / 3, (b[1]-a[1]) / 3)
            ta, tb = ta or c, tb or c
            d += "C%.1f %.1f %.1f %.1f %.1f %.1f" % (a[0]+ta[0], a[1]+ta[1], b[0]-tb[0], b[1]-tb[1], *b)
        s.p.append((color, width, d))
    def write(s, x, y, text, size=1.0, color="ink", width=1.9):
        """text at baseline (x, y); ^{...} is a superscript. Returns the x where the pen ends."""
        i = 0
        while i < len(text):
            if text[i:i+2] == "^{":
                e = text.index("}", i); x = s.write(x - .5, y - 9 * size, text[i+2:e], size * .68, color, width * .88); i = e + 1; continue
            ch = text[i]; i += 1
            if ch == " ": x += 6.5 * size; continue
            adv, strokes = G[ch]; tilt, lift, k = s.j(.035), s.j(.45) * size, size * (1 + s.j(.035))
            for st in strokes.split("|"):
                pts, cor = [], []
                for q, tok in enumerate(st.split()):
                    if tok.endswith("!"): cor.append(q); tok = tok[:-1]
                    gx, gy = map(float, tok.split(",")); gx += s.j(.3); gy += s.j(.3)
                    pts.append((x + (gx + gy * (.05 + tilt)) * k, y + lift - gy * k))
                s.curve(pts, color, width, cor)
            x += (adv + s.j(.3)) * size
        return x
    def line(s, pts, color="ink", width=1.9, wob=.7, step=26):
        """A hand-drawn line through pts: resampled, then nudged."""
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            n = max(1, round(math.dist(a, b) / step))
            out += [(a[0] + (b[0]-a[0]) * t / n + s.j(wob), a[1] + (b[1]-a[1]) * t / n + s.j(wob)) for t in range(1, n + 1)]
        s.curve(out, color, width)
    def arrow(s, pts, color="ink", width=1.9, head=8):
        s.line(pts, color, width); (x0, y0), (x1, y1) = pts[-2], pts[-1]; a = math.atan2(y1 - y0, x1 - x0)
        tip = [(x1 - head * math.cos(a + q), y1 - head * math.sin(a + q)) for q in (.5, -.55)]
        s.curve([tip[0], (x1, y1), tip[1]], color, width, (1,))
    def ring(s, x0, y0, x1, y1, color, width=1.9):
        """Circle something, overshooting the start like a quick pen does."""
        cx, cy, rx, ry = (x0+x1)/2, (y0+y1)/2, (x1-x0)/2, (y1-y0)/2
        pts = [(cx + rx * (1 + .05 * t / 13) * math.cos(-2.2 + t * .52) + s.j(.8), cy + ry * (1 + .12 * t / 13) * math.sin(-2.2 + t * .52) + s.j(.8)) for t in range(14)]
        s.curve(pts, color, width)
    def blob(s, x, y, color, r=2.6):
        s.curve([(x - .6, y), (x + .7, y + .4), (x - .2, y - .5)], color, r * 2.6)
    def save(s, name, label, css=""):
        g, grid = {}, "".join("M%d %dh.01" % (x, y) for x in range(20, s.w, 40) for y in range(16, s.h, 40))
        for c, w, d in s.p: g.setdefault((c, round(w, 2)), []).append(d)
        body = "\n".join('<path class="%s" stroke-width="%s" d="%s"/>' % (c, w, "".join(d)) for (c, w), d in g.items())
        open(name, "w").write(add_dark_target(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}" role="img" aria-label="{label}">
<!-- drawn by _tools/napkin.py -->
<style>
path {{ fill: none; stroke-linecap: round; stroke-linejoin: round; }}
.ink {{ stroke: #141413; }} .soft {{ stroke: #5e5d5a; }} .fpo {{ stroke: #b83a3a; }} .lrr {{ stroke: #007759; }} .net {{ stroke: #1e5eea; }} .emb {{ stroke: #7c3aed; }} .pix {{ stroke: #aa4f09; }} .hatch {{ stroke: #007759; opacity: .38; }} .dots {{ stroke: #c3c8d2; }}
@media (prefers-color-scheme: dark) {{ .ink {{ stroke: #ececec; }} .soft {{ stroke: #a3a3a9; }} .fpo {{ stroke: #f97066; }} .lrr {{ stroke: #3fbf94; }} .net {{ stroke: #60a5fa; }} .emb {{ stroke: #a78bfa; }} .pix {{ stroke: #fbbf24; }} .hatch {{ stroke: #3fbf94; }} .dots {{ stroke: #34343b; }} }}{css}
</style>
<path class="dots" stroke-width="2" d="{grid}"/>
{body}
</svg>
'''))

def maths(s, x, y):
    """The sums. About 350 wide and 350 tall."""
    s.write(x, y, "bad action A = -1, noisy E = +6", 1.0)
    y += 50; e = s.write(x, y, "FPO", 1.25, "fpo", 2.5); s.line([(x - 1, y + 6), (e, y + 5)], "fpo", 2.1)
    y += 36; s.write(x + 8, y, "min( e^{E} A, clip(e^{E}, 0.8, 1.2) A )")
    y += 36; e = s.write(x + 8, y, "e^{6} ~ 403  >  min(-403, -1.2) = ")
    e += 9; e2 = s.write(e + 4, y, "-403", 1.0, "fpo", 2.1); s.ring(e - 5, y - 23, e2 + 7, y + 8, "fpo")
    y += 32; s.write(x + 8, y, "clip never fires :(   E = 15?  3.3M x", .86, "soft", 1.7)
    y += 58; e = s.write(x, y, "LRR", 1.25, "lrr", 2.5); s.line([(x - 1, y + 6), (e, y + 5)], "lrr", 2.1)
    y += 36; e = s.write(x + 8, y - 5, "1", .7); s.write(x + 13, y + 1, "/", .9); e = s.write(x + 20, y + 5, "2", .7)
    s.write(e + 4, y, "( E - KA )^{2}      KA = -1")
    y += 36; e = s.write(x + 8, y, "6 - (-1) = ")
    e += 10; e2 = s.write(e + 4, y, "7", 1.0, "lrr", 2.1); s.ring(e - 7, y - 23, e2 + 8, y + 8, "lrr")
    y += 32; s.write(x + 8, y, "stops at -1 :)   E = 15?  just 16x", .86, "soft", 1.7)

def plot(s, x0, y0, w, h):
    """|gradient| against l-hat; (x0, y0) is the origin corner (bottom left). LRR is |l+1|; FPO is e^l once the clip lets go."""
    ux, uy = w / 9.2, h / 11.2; X = lambda v: x0 + (v + 2.2) * ux; Y = lambda v: y0 - v * uy
    for i in range(1, 15):                                             # hatching under LRR
        v = -1 + i * .5
        if v <= 6: s.line([(X(v), Y(.12)), (X(min(v + .28, 6.05)), Y((v + 1) * .93))], "hatch", 1.5, .5, 60)
    s.arrow([(x0, y0 + 2), (x0, y0 - h)]); s.arrow([(x0 - 2, y0), (x0 + w, y0)])
    s.write(x0 + 10, y0 - h + 8, "|gradient|", .86); s.write(x0 + w - 2, y0 + 24, "E", .95)
    for v, t in ((-1, "-1"), (0, "0"), (6, "6")):
        s.line([(X(v), y0 - 4), (X(v), y0 + 4)], "ink", 1.7, .3); s.write(X(v) - (11 if v < 0 else 5), y0 + 24, t, .86)
    s.line([(X(-2.1), Y(1.1)), (X(-1), Y(0))], "lrr", 2.5, .5); s.line([(X(-1), Y(0)), (X(6), Y(7))], "lrr", 2.5, .8)
    s.line([(X(-2.1), Y(0) - 3), (X(-.25), Y(0) - 3)], "fpo", 2.5, .4)
    s.arrow([(X(-.22), Y(0) - 3), (X(-.2), Y(.8))] + [(X(v), Y(math.exp(v))) for v in (.3, .7, 1.05, 1.35, 1.6, 1.8, 1.97, 2.12, 2.25, 2.36)], "fpo", 2.5, 10)
    s.blob(X(6), Y(7), "lrr")
    s.write(X(2.36) + 12, Y(10.4), "FPO", 1, "fpo", 2.2); s.write(X(2.36) + 12, Y(10.4) + 22, "403x at 6", .86, "fpo", 1.8)
    s.write(X(6) - 46, Y(7) - 14, "LRR 7x", 1, "lrr", 2.2)

def box(s, x, y, w, h, color="ink", width=2):
    for a, b in (((x, y), (x + w, y)), ((x + w, y - 1), (x + w, y + h)), ((x + w + 1, y + h), (x - 1, y + h)), ((x, y + h + 1), (x, y - 2))):
        s.line([a, b], color, width, .8, 34)

def bird(s, x, y, k=1.0, color="ink"):
    """A framed picture of a bird on a branch, 70 by 62 at k = 1; (x, y) is the top left."""
    P = lambda t: [(x + float(a) * k, y + float(b) * k) for a, b in (q.split(",") for q in t.split())]
    box(s, x, y, 70 * k, 62 * k, color, 1.9)
    s.curve(P("14,33 24,31 29,24 31,16 38,11 46,14 48,21 47,32 40,41 30,43 21,38 14,33"), color, 1.8, (0,))   # body, tail to head
    s.curve(P("47,18 56,21 47,23"), color, 1.7, (1,)); s.curve(P("40,18.4 40.5,18.8"), color, 2.8)             # beak, eye
    s.curve(P("25,32 32,37 39,33 41,27"), color, 1.6)                                                        # wing
    s.curve(P("33,43 32,50"), color, 1.6); s.curve(P("39,42 39,50"), color, 1.6)                             # legs
    s.curve(P("8,51 24,50 44,51 62,49"), color, 1.9)                                                         # branch

def static(s, x, y, w, h):
    """A framed picture of noise: short random ticks."""
    box(s, x, y, w, h, "ink", 1.9)
    for r in range(6):
        for c in range(7):
            a, b = x + 7 + c * (w - 14) / 6 + s.j(2), y + 7 + r * (h - 14) / 5 + s.j(2); q = s.r.uniform(0, 3.14)
            s.curve([(a, b), (a + 4 * math.cos(q), b + 4 * math.sin(q))], "soft", 1.6)

def cells(s, x, y, n=5, c=17):
    """An embedding: a strip of n cells, some shaded."""
    box(s, x, y, n * c, c, "emb", 2)
    for i in range(1, n): s.line([(x + i * c, y), (x + i * c, y + c)], "emb", 1.6, .5)
    for i in (0, 2, 3):
        for t in range(2 + i % 2 * 2): s.line([(x + i * c + 3 + t * 4, y + c - 3), (x + i * c + 6 + t * 4, y + 3)], "emb", 1.4, .3)

def idea(s, wide):
    """One network read two ways: a view in, an embedding out; noise in with that embedding, an image out."""
    if wide:
        s.write(6, 26, "high-level semantics, low-level details", 1.1)
        bird(s, 14, 58); s.write(26, 141, "a view", .86, "soft", 1.7)
        static(s, 14, 186, 70, 62); s.write(26, 269, "noise", .86, "soft", 1.7)
        box(s, 190, 54, 130, 198, "net", 2.5); e = s.write(222, 148, "one", 1.15, "net", 2.3); s.write(224, 178, "ViT", 1.25, "net", 2.5)
        s.arrow([(96, 88), (182, 88)]); s.arrow([(96, 217), (182, 217)])
        s.arrow([(328, 88), (404, 88)], "emb", 2.3); cells(s, 418, 79); s.write(512, 96, "z", 1.15, "emb", 2.3)
        s.write(548, 84, "what is in it?", .95); s.write(548, 108, "representation", .95, "emb", 2)
        s.curve([(460, 104), (456, 136), (424, 158), (376, 164), (334, 166)], "emb", 2.1); s.curve([(343, 160), (332, 166), (343, 173)], "emb", 2.1, (1,))
        s.write(462, 160, "now draw that", .86, "soft", 1.7)
        s.arrow([(328, 217), (422, 217)], "pix", 2.3); bird(s, 436, 186, 1, "pix")
        s.write(548, 213, "what does it", .95); s.write(548, 232, "look like?", .95); s.write(548, 256, "generation", .95, "pix", 2)
        s.write(6, 306, "it's all just denoising :)", .95, "soft", 1.8)
    else:
        s.write(8, 26, "high-level semantics, low-level details", .96)
        bird(s, 48, 52); s.write(60, 135, "a view", .86, "soft", 1.7)
        static(s, 262, 52, 70, 62); s.write(274, 135, "noise", .86, "soft", 1.7)
        box(s, 40, 190, 300, 74, "net", 2.5); s.write(150, 234, "one ViT", 1.25, "net", 2.5)
        s.arrow([(83, 146), (83, 182)]); s.arrow([(297, 146), (297, 182)])
        s.arrow([(83, 272), (83, 318)], "emb", 2.3); cells(s, 40, 330); s.write(132, 347, "z", 1.15, "emb", 2.3)
        s.curve([(148, 336), (178, 322), (192, 298), (194, 274)], "emb", 2.1); s.curve([(187, 284), (194, 272), (201, 284)], "emb", 2.1, (1,))
        s.write(204, 300, "now draw", .8, "soft", 1.7); s.write(204, 318, "that", .8, "soft", 1.7)
        s.arrow([(297, 272), (297, 318)], "pix", 2.3); bird(s, 262, 330, 1, "pix")
        s.write(24, 382, "what is in it?", .92); s.write(24, 406, "representation", .92, "emb", 2)
        s.write(212, 420, "what does it", .92); s.write(212, 440, "look like?", .92); s.write(212, 464, "generation", .92, "pix", 2)
        s.write(8, 506, "it's all just denoising :)", .95, "soft", 1.8)

def robot(s, x, y):
    """The homepage robot, about 62 by 84; (x, y) is the top left."""
    box(s, x + 8, y + 10, 46, 30, "ink", 2.1)
    s.line([(x + 31, y + 9), (x + 32, y)], "ink", 1.8); s.blob(x + 32, y - 1, "net", 1.8)
    for q in (21, 42): s.blob(x + q, y + 22, "ink", 1.9)
    s.curve([(x + 25, y + 32), (x + 31, y + 34.5), (x + 38, y + 31.5)], "ink", 1.7)
    box(s, x + 16, y + 44, 30, 24, "ink", 2.1)
    s.curve([(x + 15, y + 48), (x + 4, y + 54), (x + 1, y + 63)], "ink", 2); s.curve([(x + 47, y + 48), (x + 58, y + 46), (x + 65, y + 38)], "ink", 2)
    for q in (23, 39): s.line([(x + q, y + 69), (x + q, y + 82), (x + q + (5 if q > 30 else -5), y + 82)], "ink", 2, .4)

def loop(s, x, y):
    """Pick a goal at the edge of ability, try it, keep the attempt. About 320 wide and 280 tall."""
    robot(s, x + 8, y)
    s.write(x + 104, y + 8, "my critics say", .86, "soft", 1.7)
    s.write(x + 124, y + 36, "too easy", .95, "soft", 1.8)
    e = s.write(x + 124, y + 70, "just right", 1.05, "net", 2.3); s.ring(x + 113, y + 47, e + 8, y + 81, "pix", 2.2)
    s.write(x + 124, y + 104, "too hard", .95, "soft", 1.8)
    s.arrow([(x + 80, y + 50), (x + 106, y + 62)])
    s.curve([(e + 14, y + 64), (e + 46, y + 78), (e + 54, y + 116), (e + 46, y + 162)], "ink", 1.9)
    s.curve([(e + 41, y + 151), (e + 45.5, y + 164), (e + 55, y + 154)], "ink", 1.9, (1,)); s.write(e + 2, y + 138, "try it", .95)
    bx, by, bw = x + 8, y + 172, e + 72 - x - 8
    box(s, bx, by, bw, 46, "net", 2.3); s.write(bx + 14, by + 30, "replay", 1.1, "net", 2.2)
    for i, ok in enumerate((0, 0, 1, 0, 1)):                            # attempts: crosses failed, ticks worked
        a, b = bx + 104 + i * 30, by + 23
        if ok: s.curve([(a - 7, b + 1), (a - 2, b + 8), (a + 9, b - 9)], "lrr", 2.3, (1,))
        else: s.line([(a - 6, b - 7), (a + 6, b + 7)], "fpo", 2.2, .5); s.line([(a + 6, b - 7), (a - 6, b + 7)], "fpo", 2.2, .5)
    s.arrow([(x + 36, by - 6), (x + 36, y + 94)]); s.write(x + 47, y + 138, "pick again", .86, "soft", 1.7)
    s.write(bx, by + 76, "keep everything, even the fails :)", .9, "soft", 1.7)

def dashes(s, pts, color, width, on, off):
    pos, n = 0, 0; seg = []
    for a, b in zip(pts, pts[1:]):
        L = math.dist(a, b); k = max(1, round(L))
        for t in range(k):
            if pos % (on + off) < on: seg.append((a[0] + (b[0]-a[0]) * t / k, a[1] + (b[1]-a[1]) * t / k))
            elif seg:
                if len(seg) > 1: s.curve([seg[0], seg[-1]], color, width)
                seg = []
            pos += L / k

def frontier(s, x0, y0, w, h):
    """The measured candidates and curves at their real positions; (x0, y0) is the origin corner."""
    D = json.load(open("_tools/hsp-frontier.json")); X = lambda v: x0 + v * w; Y = lambda v: y0 - v * h
    def at(c, v):
        for a, b in zip(c, c[1:]):
            if a[0] <= v <= b[0]: return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0])
    for v in [.27 + i * .03 for i in range(16)]: s.line([(X(v), Y(.015)), (X(v + .015), Y(at(D["score"], v + .015) - .03))], "wash", 1.5, .5, 60)
    for a, b in D["replay"]: s.blob(X(a), Y(b), "net", .9)
    for a, b in D["off"]:
        a, b = X(a), Y(b); s.curve([(a - 2, b - 2), (a + 2, b + 2)], "miss", 1.2); s.curve([(a + 2, b - 2), (a - 2, b + 2)], "miss", 1.2)
    for v in (.25, .75): dashes(s, [(X(v), Y(0)), (X(v), Y(1.2))], "soft", 1.4, 5, 5)
    dashes(s, [(X(a), Y(b)) for a, b in D["spread"]], "emb", 2, 3, 5)
    s.line([(X(a), Y(b)) for a, b in D["score"]], "net", 2.8, .25, 14)
    for a, b in D["score"]: s.blob(X(a), Y(b), "net", 1.9)
    s.arrow([(x0, y0 + 2), (x0, Y(1.24))]); s.arrow([(x0 - 2, y0), (X(1.06), y0)])
    s.write(x0 - 2, Y(1.24) - 10, "score", .86); s.write(X(0) - 3, y0 + 22, "0", .8); s.write(X(1) - 5, y0 + 22, "1", .8)
    s.write(X(.5) - 66, y0 + 22, "time to reach it", .86)
    s.write(X(.125) - 29, Y(1.12), "too easy", .7, "soft", 1.6); s.write(X(.5) - 42, Y(1.12), "just right", .95, "net", 2.1); s.write(X(.885) - 30, Y(1.12), "too hard", .7, "soft", 1.6)

def key(s, x, y):
    s.line([(x, y - 5), (x + 22, y - 5)], "net", 2.8, .3); e = s.write(x + 29, y, "score", .8, "net", 1.8)
    for q in range(3): s.line([(e + 16 + q * 8, y - 5), (e + 19 + q * 8, y - 5)], "emb", 2, .2)
    s.write(e + 44, y, "critics disagree", .8, "emb", 1.7); y += 22
    for a, b in ((2, -3), (9, -6), (15, -3)): s.blob(x + a, y + b, "net", 1.1)
    e = s.write(x + 29, y, "replay", .8, "net", 1.8)
    for q in (16, 27): s.curve([(e + q - 3, y - 8), (e + q + 3, y - 2)], "fpo", 1.5); s.curve([(e + q + 3, y - 8), (e + q - 3, y - 2)], "fpo", 1.5)
    s.write(e + 38, y, "off-manifold goals", .8, "fpo", 1.7)

def screen(s, x, y, ball, paddle, gone=(), w=72, h=62, color="ink"):
    """A small game screen: two rows of bricks, a ball and a paddle (fractions of the width and height)."""
    box(s, x, y, w, h, color, 1.9); c = (w - 12) / 5
    for r, pen in enumerate(("fpo", "pix")):
        for i in range(5):
            if (r, i) not in gone: s.line([(x + 8 + i * c, y + 12 + r * 8), (x + 4 + (i + 1) * c, y + 12 + r * 8)], pen, 3.4, .4)
    s.blob(x + ball[0] * w, y + ball[1] * h, color, 1.7)
    s.line([(x + (paddle - .12) * w, y + h - 8), (x + (paddle + .12) * w, y + h - 8)], color, 3.2, .3)

def cloud(s, x0, y0, x1, y1, n=13, color="net"):
    """A dream bubble: bumps around an ellipse."""
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2; pts = []
    for i in range(n):
        for t, k in ((0, .93), (.28, 1.05), (.5, 1.08), (.72, 1.05)):
            a = -2.4 + (i + t) * 2 * math.pi / n; pts.append((cx + rx * k * math.cos(a) + s.j(.6), cy + ry * k * math.sin(a) + s.j(.6)))
    s.curve(pts + [pts[0]], color, 2.1, tuple(range(0, 4 * n + 1, 4)))

def puff(s, x, y, r):
    s.curve([(x + r * math.cos(a), y + r * math.sin(a)) for a in [-1 + i * .9 for i in range(8)]], "net", 1.9)

DREAM = (((.40, .66), .42, ()), ((.62, .42), .56, ()), ((.50, .52), .50, ((1, 3),)))      # ball, paddle and missing bricks

def dream(s, wide):
    """Play a little, dream a lot with the same network, learn from the dream, play again."""
    if wide:
        s.write(6, 26, "learn to play in a dream", 1.1)
        screen(s, 22, 66, (.34, .5), .38, (), 84, 72); s.write(8, 164, "1. play a little", .95)
        s.arrow([(114, 102), (190, 102)]); s.write(117, 91, "real frames", .76, "soft", 1.6)
        box(s, 198, 54, 124, 104, "net", 2.5); s.write(228, 103, "DRIFT", 1.2, "net", 2.5); s.write(217, 132, "one network", .86, "net", 1.8)
        for x, y, r in ((335, 101, 3.5), (350, 99, 5.5), (369, 100, 7.5)): puff(s, x, y, r)
        cloud(s, 398, 34, 702, 190)
        for i, (b, q, g) in enumerate(DREAM):
            x = 437 + i * 80; screen(s, x, 78, b, q, g, 66, 56)
            if i < 2: s.arrow([(x + 54, 142), (x + 64, 151), (x + 80, 151), (x + 91, 141)], "pix", 2, 7); s.write(x + 58, 168, "move", .76, "pix", 1.6)
        s.write(498, 222, "2. dream a lot", .95); s.write(478, 244, "one denoising step each", .8, "soft", 1.6)
        s.curve([(462, 198), (430, 226), (376, 236), (320, 216), (284, 170)], "pix", 2.2); s.curve([(284, 183), (283, 168), (296, 176)], "pix", 2.2, (1,))
        s.write(290, 264, "3. learn what scores", .95, "pix", 2)
        s.curve([(230, 168), (212, 200), (168, 214), (112, 204), (76, 176)], "ink", 1.9); s.curve([(77, 189), (75, 175), (88, 179)], "ink", 1.9, (1,))
        s.write(78, 240, "play again, better", .86, "soft", 1.7)
        s.write(6, 306, "the dreamer and the player are one network :)", .95, "soft", 1.8)
    else:
        s.write(8, 26, "learn to play in a dream", 1.1)
        screen(s, 26, 64, (.34, .5), .38, (), 84, 72); s.write(10, 162, "1. play a little", .95)
        s.arrow([(120, 100), (220, 100)]); s.write(128, 89, "real frames", .8, "soft", 1.6)
        box(s, 230, 54, 128, 104, "net", 2.5); s.write(262, 103, "DRIFT", 1.2, "net", 2.5); s.write(251, 132, "one network", .86, "net", 1.8)
        for x, y, r in ((318, 176, 4), (312, 195, 6), (300, 218, 8.5)): puff(s, x, y, r)
        cloud(s, 25, 240, 355, 398, 14)
        for i, (b, q, g) in enumerate(DREAM):
            x = 73 + i * 84; screen(s, x, 284, b, q, g, 66, 56)
            if i < 2: s.arrow([(x + 54, 348), (x + 65, 357), (x + 82, 357), (x + 94, 347)], "pix", 2, 7); s.write(x + 58, 374, "move", .78, "pix", 1.6)
        s.write(128, 434, "2. dream a lot", .95); s.write(102, 456, "one denoising step each", .82, "soft", 1.6)
        s.curve([(182, 236), (200, 208), (232, 190), (256, 166)], "pix", 2.2); s.curve([(246, 170), (257, 165), (256, 178)], "pix", 2.2, (1,))
        s.write(20, 214, "3. learn what", .92, "pix", 2); s.write(44, 234, "scores", .92, "pix", 2)
        s.write(8, 494, "then play again, better", .9, "soft", 1.7)
        s.write(8, 520, "dreamer and player are one network :)", .9, "soft", 1.7)

def nudge(s, wide):
    """One LRR update on a two-mode policy, traced from the simulated data behind the original figure: paths and densities, then the fit."""
    D = json.load(open("_tools/lrr-update.json"))
    def place(x0, y0, kx, ky, ox): return lambda pts: [(x0 + (a - ox) * kx, y0 + (b - 32) * ky) for a, b in pts]
    def thin(p, n=3): return p[::n] + ([p[-1]] if (len(p) - 1) % n else [])
    def flow(x, y, kx, ky):
        F = place(x, y, kx, ky, 46); top, bot = y, y + 152 * ky
        for p in D["ref"][::2]: dashes(s, F(p), "soft", 1.3, 5, 5)
        for p in D["new"][::2]: s.curve(F(thin(p)), "lrr", 1.9)
        dashes(s, F(D["dref"]), "soft", 1.8, 4, 5); s.curve(F(thin(D["dnew"], 2)), "lrr", 2.7)
        s.line([(x, top - 4), (x, bot + 2)]); s.line([F([(353, 32)])[0], F([(353, 184)])[0]])
        s.write(x - 4, bot + 22, "noise", .9); s.arrow([(x + 56, bot + 16), F([(285, 184)])[0][:1] + (bot + 16,)]); s.write(F([(304, 0)])[0][0], bot + 22, "action", .9)
        a = F([(440, 66)])[0]; s.write(a[0], a[1] - 6, "good", 1, "lrr", 2.2); s.write(a[0], a[1] + 15, "more", .86, "lrr", 1.8)
        a = F([(412, 143)])[0]; s.write(a[0], a[1], "bad", 1, "fpo", 2.2); s.write(a[0], a[1] + 21, "less", .86, "fpo", 1.8)
    def fit(x, y, kx, ky):
        F = place(x, y, kx, ky, 554); bot = y + 152 * ky
        for q in F(D["fit"]): s.blob(*q, "pts", 1)
        s.arrow([(x, bot + 2), (x, y - 12)]); s.arrow([(x - 2, bot), (x + 188 * kx + 10, bot)])
        dashes(s, F([(556, 108), (742, 108)]), "soft", 1.8, 6, 5); s.write(x + 9, F([(0, 108)])[0][1] - 8, "before", .8, "soft", 1.7)
        s.line(F([(556, 182.4), (742, 32)]), "ink", 1.9); s.write(F([(657, 0)])[0][0], y + 7, "target", .86)
        s.write(x - 4, y - 22, "how much it moves", .86); s.write(x + 24, bot + 22, "how good it was", .86)
    def legend(x, y):
        dashes(s, [(x, y - 5), (x + 26, y - 5)], "soft", 1.8, 6, 5); e = s.write(x + 33, y, "before", .84, "soft", 1.7)
        s.line([(e + 18, y - 5), (e + 42, y - 5)], "lrr", 2.7, .3); s.write(e + 49, y, "after one update", .84, "lrr", 1.8)
    if wide:
        s.write(6, 26, "more of the good, less of the bad", 1.1)
        flow(14, 66, .93, 1.22); legend(14, 308); fit(512, 66, .98, 1.22); s.write(512, 308, "no clipping, just a fit :)", .84, "soft", 1.7)
    else:
        s.write(8, 26, "more of the good, less of the bad", 1.02)
        flow(12, 62, .77, 1.15); legend(12, 294); fit(62, 360, 1.3, 1.1); s.write(84, 582, "no clipping, just a fit :)", .9, "soft", 1.7)

ALT = "Napkin math for one bad action, A = -1 with a noisy estimate of +6. FPO pushes 403 times, LRR pushes 7 times."
s = Sheet(720, 350, 4); maths(s, 6, 26); plot(s, 420, 302, 272, 262); s.save("mirror-descent-rl-flow-policies/fpo-vs-lrr.svg", ALT)
s = Sheet(400, 660, 4); maths(s, 8, 26); plot(s, 36, 622, 320, 240); s.save("mirror-descent-rl-flow-policies/fpo-vs-lrr-phone.svg", ALT)

ALT = "Sketch of the DEM network. Given a view, it finds the embedding, which says what is in the image. Given noise and that embedding, it draws the image."
s = Sheet(720, 322, 7); idea(s, True); s.save("dem-denoising-embeddings/idea.svg", ALT)
s = Sheet(380, 520, 7); idea(s, False); s.save("dem-denoising-embeddings/idea-phone.svg", ALT)

CSS = """
.wash { stroke: #1e5eea; opacity: .28; } .miss { stroke: #b83a3a; opacity: .5; }
@media (prefers-color-scheme: dark) { .wash { stroke: #60a5fa; } .miss { stroke: #f97066; } }"""
ALT = "Sketch of the practice loop. The robot's critics sort goals into too easy, just right and too hard. It tries a just-right one and keeps the attempt, even a failed one. Next to it, the measured score over 400 candidate goals peaks in the middle."
s = Sheet(720, 346, 11); s.write(6, 26, "practice at the edge", 1.1); loop(s, 2, 62); frontier(s, 396, 270, 292, 178); key(s, 440, 316); s.save("hindsight-selfplay/loop.svg", ALT, CSS)
s = Sheet(380, 668, 11); s.write(8, 26, "practice at the edge", 1.1); loop(s, 4, 62); frontier(s, 28, 586, 310, 186); key(s, 70, 634); s.save("hindsight-selfplay/loop-phone.svg", ALT, CSS)

ALT = "Sketch of DRIFT learning in a dream. It plays the real game a little, and those frames train one network. The network dreams new frames, one denoising step each, picking a move after every frame. It learns from the dream what scores, then plays again, better."
s = Sheet(720, 322, 5); dream(s, True); s.save("drift-world-model/dream.svg", ALT)
s = Sheet(380, 534, 5); dream(s, False); s.save("drift-world-model/dream-phone.svg", ALT)

CSS = """
.pts { stroke: #007759; opacity: .6; }
@media (prefers-color-scheme: dark) { .pts { stroke: #3fbf94; } }"""
ALT = "Sketch of one LRR update. Noise flows to a good action and a bad one. After the update more of it flows to the good action and less to the bad one. How much each action moves is fitted to how good it was, with no clipping."
s = Sheet(720, 322, 9); nudge(s, True); s.save("mirror-descent-rl-flow-policies/update.svg", ALT, CSS)
s = Sheet(380, 596, 9); nudge(s, False); s.save("mirror-descent-rl-flow-policies/update-phone.svg", ALT, CSS)

# ---- blog posts ----

def arc(s, a, b, lift, color, width, dashed=False):
    """A hop from a to b, lifted by `lift` (negative hangs below), with an arrowhead at b."""
    pts = [(a[0] + (b[0] - a[0]) * t / 10, a[1] + (b[1] - a[1]) * t / 10 - lift * 4 * (t / 10) * (1 - t / 10)) for t in range(11)]
    if dashed: dashes(s, pts, color, width, 7, 6)
    else: s.curve(pts, color, width)
    q = math.atan2(b[1] - pts[-2][1], b[0] - pts[-2][0])
    s.curve([(b[0] - 9 * math.cos(q + d), b[1] - 9 * math.sin(q + d)) for d in (.5,)] + [b] + [(b[0] - 9 * math.cos(q - .55), b[1] - 9 * math.sin(q - .55))], color, width, (1,))

def view(s, x, y, k, ticks):
    """The framed bird with some noise over it: `ticks` pen ticks."""
    bird(s, x, y, k)
    for _ in range(ticks):
        a, b, q = x + s.r.uniform(6, 64) * k, y + s.r.uniform(6, 56) * k, s.r.uniform(0, 3.14)
        s.curve([(a, b), (a + 5 * k * math.cos(q), b + 5 * k * math.sin(q))], "pix", 1.5)

def layers(s, x, y, w, hot, fill):
    """Six network layers, first one on top; layer `hot` is the one in use."""
    for i in range(6):
        c = "net" if i == hot else "soft"; box(s, x, y + i * 13, w, 8, c, 2.2 if i == hot else 1.4)
        if i == hot and fill:
            for t in range(int(w / 5) - 1): s.line([(x + 3 + t * 5, y + i * 13 + 7), (x + 6 + t * 5, y + i * 13 + 1)], c, 1.5, .3)

def lunch(s, wide):
    """iFeCo: one long jump lands where two short ones do, and the pass at the halfway point doubles as the feature teacher."""
    s.write(6 if wide else 8, 26, "the free lunch", 1.1)
    if wide: y, k, nx, sx, mx, ex, bx = 126, 1, 8, 190, 340, 490, 640
    else: y, k, nx, sx, mx, ex, bx = 126, .72, 6, 106, 190, 274, 322
    ph = 31 * k; static(s, nx, y - ph, 70 * k, 62 * k); bird(s, bx, y - ph, k)
    s.write(nx + 8 * k, y + ph + 20, "noise", .86, "soft", 1.7); s.write(bx + 4 * k, y + ph + 20, "image", .86, "soft", 1.7)
    s.line([(nx + 70 * k + 6, y), (bx - 6, y)], "soft", 1.5)
    arc(s, (sx, y - 6), (ex - 3, y - 8), 56, "ink", 2.5)
    arc(s, (sx + 4, y - 4), (mx - 8, y - 9), 22, "soft", 1.8, True); arc(s, (mx + 8, y - 9), (ex - 8, y - 4), 22, "soft", 1.8, True)
    s.write((sx + ex) / 2 - 54, y - 70, "one long jump", .95)
    s.write(*((ex + 8, y + 24) if wide else (ex - 34, y + 78)), "two short" if not wide else "two short jumps", .8, "soft", 1.7)
    if not wide: s.write(ex - 34, y + 97, "jumps land", .8, "soft", 1.7); s.write(ex - 34, y + 116, "there too", .8, "soft", 1.7)
    else: s.write(ex + 8, y + 45, "land there too", .8, "soft", 1.7)
    s.blob(sx, y, "ink", 4); s.ring(mx - 7, y - 7, mx + 7, y + 7, "net", 2.3); s.blob(ex, y, "ink", 2.6)
    vk = .9 if wide else .8; vw = 70 * vk; vy = y + 34
    for x, n in ((sx, 46), (mx, 11)):
        s.line([(x, y + 11), (x, vy - 5)], "soft", 1.4); view(s, x - vw / 2, vy, vk, n)
    ly = vy + 62 * vk + (12 if wide else 34)
    if wide: s.write(sx - vw / 2 - 66, vy + 34, "noisier", .86, "soft", 1.7); s.write(mx + vw / 2 + 10, vy + 34, "cleaner", .86, "soft", 1.7)
    else: s.write(sx - 27, ly - 12, "noisier", .86, "soft", 1.7); s.write(mx - 27, ly - 12, "cleaner", .86, "soft", 1.7)
    layers(s, sx - vw / 2, ly, vw, 1, True); layers(s, mx - vw / 2, ly, vw, 4, False)
    a, b = (sx + vw / 2 + 5, ly + 17), (mx - vw / 2 - 5, ly + 56)
    s.arrow([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), b], "net", 2.4)
    s.write(sx - 31, ly + 98, "student", .92); s.write(mx - 31, ly + 98, "teacher", .92, "net", 2)
    tx, ty = (mx + vw / 2 + 30, ly + 6) if wide else (30, ly + 136)
    s.write(tx, ty + 10, "an early layer predicts a", .92); s.write(tx, ty + 34, "deep one on a cleaner view", .92)
    s.write(tx, ty + 66, "that pass was already paid for :)", .86, "lrr", 1.8)

def shortcut(s, wide):
    """Shortcut models: the EMA copy's two half steps set the target for the student's one full step."""
    s.write(6 if wide else 8, 26, "two small steps teach one big one", 1.1 if wide else 1)
    a, m, b, y = (70, 356, 642, 152) if wide else (34, 190, 346, 176)
    s.line([(a - 30, y), (b + 30, y)], "soft", 1.3)
    arc(s, (a + 5, y - 8), (m - 8, y - 9), 46, "pix", 2.4); arc(s, (m + 8, y - 9), (b - 6, y - 8), 46, "pix", 2.4)
    arc(s, (a + 5, y + 8), (b - 6, y + 9), -86 if wide else -94, "net", 2.6)
    s.blob(a, y, "ink", 4); s.ring(m - 6, y - 6, m + 6, y + 6, "ink", 2); s.blob(b, y, "ink", 4)
    if wide: s.write((a + m) / 2 - 62, y - 64, "first half step", .92, "pix", 1.9); s.write((m + b) / 2 - 70, y - 64, "second half step", .92, "pix", 1.9)
    else: s.write((a + m) / 2 - 42, y - 64, "half step", .92, "pix", 1.9); s.write((m + b) / 2 - 42, y - 64, "half step", .92, "pix", 1.9)
    def z(x, sub, note, dx):
        e = s.write(x, y + 27, "z", 1.05); s.write(e, y + 33, sub, .66, "ink", 1.6); s.write(x + dx, y + 50, note, .8, "soft", 1.6)
    z(a - 22, "t", "start", -10) if wide else z(a - 20, "t", "start", -6)
    z(m - 18, "t-d/2", "halfway", -14); z(b - 4, "t-d", "lands here", -36) if wide else z(b - 10, "t-d", "lands", -8)
    tx, ty = (a + 130, y + 126) if wide else (46, y + 136)
    if wide: s.write(tx, ty, "the student learns to do it in one step of size d", .92, "net", 1.9)
    else: s.write(tx, ty, "the student learns to do", .92, "net", 1.9); s.write(tx, ty + 23, "it in one step of size d", .92, "net", 1.9)
    s.write(*((a + 178, 62) if wide else (76, 72)), "the EMA copy already can".replace("EMA", "slow"), .86, "soft", 1.7)

def flow(s, wide):
    """Snapshots of the exact probability flow from a Gaussian to three tight clusters: every dot follows the true marginal velocity."""
    modes, sd = [(-1.5, -1.0), (1.5, -1.15), (.1, 1.5)], .14; col = ("net", "pix", "lrr")
    r = random.Random(3); pts = [(r.gauss(0, 1), r.gauss(0, 1)) for _ in range(34)]; N = 400; snap = {1.0: pts}
    for i in range(N):
        t = 1 - i / N; var = ((1 - t) * sd) ** 2 + t * t; new = []
        for p in pts:
            w = [math.exp(-((p[0] - (1-t) * m[0]) ** 2 + (p[1] - (1-t) * m[1]) ** 2) / (2 * var)) for m in modes]; W = sum(w) or 1
            g = ((1 - t) * sd * sd - t) / var                             # E[x0 - x1 | z] = m + g (z - (1-t) m) for one cluster
            v = [sum(a * (m[d] + g * (p[d] - (1-t) * m[d])) for a, m in zip(w, modes)) / W for d in (0, 1)]
            new.append((p[0] + v[0] / N, p[1] + v[1] / N))
        pts = new; snap[round(1 - (i + 1) / N, 4)] = pts
    home = [min(range(3), key=lambda k: math.dist(p, modes[k])) for p in pts]
    times = (1.0, .75, .5, .25, 0.0) if wide else (1.0, .5, 0.0)
    k, gap, x0, y = (25, 146, 68, 132) if wide else (24, 130, 60, 136)
    s.write(6 if wide else 8, 26, "from noise to data", 1.1)
    for i, t in enumerate(times):
        cx = x0 + i * gap
        for (a, b), h in zip(snap[t], home): s.blob(cx + max(-2.5, min(2.5, a)) * k, y + max(-2.6, min(2.6, b)) * k, col[h], 1.9)
        lab = "t = " + ("%g" % t); s.write(cx - 5 * len(lab) + 2, y + 92, lab, .9)
        if i: s.arrow([(cx - gap / 2 - 11, y), (cx - gap / 2 + 11, y)], "soft", 1.8)
    cx = x0 + (len(times) - 1) * gap
    s.write(cx - 58, y - 44, "dogs", .8, "net", 1.7); s.write(cx + 18, y - 48, "cats", .8, "pix", 1.7); s.write(cx - 14, y + 64, "cars", .8, "lrr", 1.7)
    arc(s, (x0 + 4, y + 104), (cx - 4, y + 104), -40 if wide else -34, "ink", 2.4)
    if wide: s.write(x0 + 176, y + 170, "can we jump there in one step?", .95)
    else: s.write(54, y + 164, "can we jump there in one step?", .86)

ALT = "Sketch of iFeCo. One long jump from a noisier view lands where two short jumps do. The teacher's pass at the cleaner halfway view is already computed, so an early student layer learns to predict a deep teacher layer there."
s = Sheet(720, 350, 13); lunch(s, True); s.save("img/ifeco/lunch.svg", ALT)
s = Sheet(380, 470, 13); lunch(s, False); s.save("img/ifeco/lunch-phone.svg", ALT)
ALT = "Sketch of shortcut training. From the start, a slow copy of the network takes two half steps of size d/2. The student learns to land in the same place with one step of size d."
s = Sheet(720, 300, 15); shortcut(s, True); s.save("img/one-step/shortcut.svg", ALT)
s = Sheet(380, 350, 15); shortcut(s, False); s.save("img/one-step/shortcut-phone.svg", ALT)
ALT = "Sketch of a noise cloud at t = 1 splitting into three clusters, dogs, cats and cars, by t = 0. One long arrow asks whether a single step could jump the whole way."
s = Sheet(720, 320, 17); flow(s, True); s.save("img/one-step/flow.svg", ALT)
s = Sheet(380, 318, 17); flow(s, False); s.save("img/one-step/flow-phone.svg", ALT)
