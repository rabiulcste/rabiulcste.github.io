"""Draws the napkin-math figure on the mirror descent RL page (FPO vs LRR on one bad action) as pen strokes.

Run from the repo root:  python3 _tools/napkin.py
Writes fpo-vs-lrr.svg (wide) and fpo-vs-lrr-phone.svg (stacked). No fonts: every letter is a few strokes, jittered a
little each time it is written, so repeated letters differ the way handwriting does.
"""
import math, random

OUT = "mirror-descent-rl-flow-policies/"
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
 "F": (10.5, "1.2,16.3 1,0|1.2,16 9,16.6|1.1,8.5 7.5,8.8"),
 "L": (10, "1.2,16.5 1,.4! 9,.2"),
 "M": (14.5, "1,0 1.8,16.5! 7,5! 12,16.5! 13,0"),
 "O": (14.3, "7,16.6 2,13.5 1,6.5 4,.3 9.5,.5 12.7,6.5 11.5,13.8 6.5,16.7"),
 "P": (11, "1.2,16.3 1,0|1.1,16 6,16.7 9.6,13.5 8,9 1.2,7.8"),
 "R": (11.5, "1.2,16.3 1,0|1.1,16 6,16.7 9.4,13.5 8,9.2 1.2,8|4,8 10,0"),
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
    def save(s, name, label):
        g, grid = {}, "".join("M%d %dh.01" % (x, y) for x in range(20, s.w, 40) for y in range(16, s.h, 40))
        for c, w, d in s.p: g.setdefault((c, round(w, 2)), []).append(d)
        body = "\n".join('<path class="%s" stroke-width="%s" d="%s"/>' % (c, w, "".join(d)) for (c, w), d in g.items())
        open(OUT + name, "w").write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}" role="img" aria-label="{label}">
<!-- drawn by _tools/napkin.py -->
<style>
path {{ fill: none; stroke-linecap: round; stroke-linejoin: round; }}
.ink {{ stroke: #141413; }} .soft {{ stroke: #5e5d5a; }} .fpo {{ stroke: #b83a3a; }} .lrr {{ stroke: #007759; }} .hatch {{ stroke: #007759; opacity: .38; }} .dots {{ stroke: #c3c8d2; }}
@media (prefers-color-scheme: dark) {{ .ink {{ stroke: #ececec; }} .soft {{ stroke: #a3a3a9; }} .fpo {{ stroke: #f97066; }} .lrr {{ stroke: #3fbf94; }} .hatch {{ stroke: #3fbf94; }} .dots {{ stroke: #34343b; }} }}
</style>
<path class="dots" stroke-width="2" d="{grid}"/>
{body}
</svg>
''')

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

ALT = "Napkin math for one bad action, A = -1 with a noisy estimate of +6. FPO pushes 403 times, LRR pushes 7 times."
s = Sheet(720, 350, 4); maths(s, 6, 26); plot(s, 420, 302, 272, 262); s.save("fpo-vs-lrr.svg", ALT)
s = Sheet(400, 660, 4); maths(s, 8, 26); plot(s, 36, 622, 320, 240); s.save("fpo-vs-lrr-phone.svg", ALT)
