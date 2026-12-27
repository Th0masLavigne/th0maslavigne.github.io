"""Check the expected answers of the TDs ([]{.rep v=...}).

1. FR and EN files must carry the same values, tolerances and units, in the same order.
2. Each value is recomputed from the data of the statement (formulas below, one list per TD,
   in the order of appearance). The stored value must lie within a quarter of its tolerance.

Run from teaching/mecencli:  python3 tools/check_reps.py
When a statement changes, the matching formula must be updated here.
"""
import math, re, os, sys

pat = re.compile(r'\[\]\{\.rep([^}]*)\}')

def reps(f):
    out = []
    for i, l in enumerate(open(f, encoding="utf-8"), 1):
        for m in pat.finditer(l):
            out.append((i, dict(re.findall(r'(\w+)="([^"]*)"', m.group(1)))))
    return out

def td1():
    F, S = 4000, 70; s = F / S
    sxx, syy, sxy = 30, 10, 10
    c, R = (sxx + syy) / 2, math.hypot((sxx - syy) / 2, sxy)
    s1, s2 = c + R, c - R
    return [s, s/2, s/2, s, 100/s, s1, s2, math.degrees(math.atan2(2*sxy, sxx-syy))/2,
            math.sqrt(s1**2 - s1*s2 + s2**2), (s1 - 0)/2]

def td2():
    A, B, C = (0, 0), (10, 0), (0, 10); a, b, c = (2, 1), (13, 2), (3.5, 10.5)
    Fxx, Fyx = (b[0]-a[0])/10, (b[1]-a[1])/10
    Fxy, Fyy = (c[0]-a[0])/10, (c[1]-a[1])/10
    Cxx, Cyy, Cxy = Fxx**2+Fyx**2, Fxy**2+Fyy**2, Fxx*Fxy+Fyx*Fyy
    m, r = (Cxx+Cyy)/2, math.hypot((Cxx-Cyy)/2, Cxy)
    return [math.hypot(*a), Fxx, Fxy, Fyx, Fyy, Cxx, Cyy, Cxy, math.sqrt(Cxx), math.sqrt(Cyy),
            math.degrees(math.asin(Cxy/math.sqrt(Cxx*Cyy))), Fxx*Fyy-Fxy*Fyx,
            (Cxx-1)/2, (Cyy-1)/2, Cxy/2, math.sqrt(m+r), math.sqrt(m-r)]

def td3():
    eps = -0.36/360; lam = 1 + eps; al = math.radians(30); l0 = 11/7
    return [eps, (lam**2-1)/2, math.cos(al)-1, 0.0, 150*0.04, 0.3/2, 11/10, l0, l0-1, (l0**2-1)/2]

def td4():
    mm = 0.13332
    p, ri, h = 120*mm, 12, 2; re_ = ri + h; d = re_**2 - ri**2
    p2 = 160*mm
    return [p, p*ri/h, p*(re_**2+ri**2)/d, 2*p*ri**2/d, -p, p2, p2*ri/h, p2*ri/(p*ri/h),
            p*25/1.5]

def td5():
    L0, S0 = 50, 10
    dL = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5]; F = [0, 20, 70, 180, 300, 420, 540, 660]
    sig = [f/S0 for f in F]; eps = [d/L0 for d in dL]
    lam = 1.2; c1 = 6/(2*(lam - 1/lam**2))
    Einf = 18/0.1; E1 = 30/0.1 - Einf; tau = -20/math.log((22.4-18)/(0.1*E1))
    return [eps[5], sig[5], (sig[6]-sig[4])/(eps[6]-eps[4]), (1+eps[7])*sig[7], c1, 6*c1,
            Einf, E1, tau]

def td6():
    s, a = 20, 2; r = 2*a
    st = s/2*(1+a**2/r**2) + s/2*(1+3*a**4/r**4)
    return [3*s, -s, st, 100/s, 100/(3*s), 17*300/(17*300+110*50)*100]

TDS = {"td1-contraintes": td1, "td2-deformations": td2, "td3-petites-grandes": td3,
       "td4-artere": td4, "td5-identification": td5, "td6-concentration": td6}

def tol_abs(v, tol):
    return abs(v)*float(tol[:-1])/100 if tol.endswith("%") else float(tol)

bad = 0
for name, fn in TDS.items():
    fr, en = reps(f"entrainement/{name}.qmd"), reps(f"en/entrainement/{name}.qmd")
    exp = fn()
    if not (len(fr) == len(en) == len(exp)):
        print(f"{name}: {len(fr)} FR, {len(en)} EN, {len(exp)} formulas"); bad += 1; continue
    for (i, a), (j, b), x in zip(fr, en, exp):
        if (a.get("v"), a.get("tol"), a.get("u")) != (b.get("v"), b.get("tol"), b.get("u")):
            print(f"{name} FR l.{i} / EN l.{j}: {a} != {b}"); bad += 1
        v = float(a["v"]); t = tol_abs(v, a.get("tol", "1%")) or 1e-9
        if abs(v - x) > max(t/4, 1e-12):
            print(f"{name} l.{i}: stored {v}, recomputed {x:.6g} (tol {a.get('tol')})"); bad += 1
    print(f"{name}: {len(fr)} answers checked")
print("OK" if not bad else f"{bad} problem(s)")
sys.exit(1 if bad else 0)
