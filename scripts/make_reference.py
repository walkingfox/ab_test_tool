"""Generate reference values for lib/stats tests with scipy.

Run: python3 scripts/make_reference.py > lib/stats/__tests__/reference.json
"""
import json
import math

from scipy.stats import chi2, chi2_contingency, chisquare, norm


def n_req(p1, p2, a, pw, sides):
    za = norm.ppf(1 - a / 2) if sides == "two" else norm.ppf(1 - a)
    pb = (p1 + p2) / 2
    num = za * math.sqrt(2 * pb * (1 - pb)) + norm.ppf(pw) * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))
    return math.ceil(num ** 2 / (p2 - p1) ** 2)


def power(p1, p2, n, a, sides):
    za = norm.ppf(1 - a / 2) if sides == "two" else norm.ppf(1 - a)
    pb = (p1 + p2) / 2
    return norm.cdf((abs(p2 - p1) * math.sqrt(n) - za * math.sqrt(2 * pb * (1 - pb)))
                    / math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)))


def min_alpha(p1, p2, n, pw, sides):
    pb = (p1 + p2) / 2
    z = (abs(p2 - p1) * math.sqrt(n) - norm.ppf(pw) * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) \
        / math.sqrt(2 * pb * (1 - pb))
    t = norm.sf(z)
    return 2 * t if sides == "two" else t


out = {
    "normalCdf": [[x, norm.cdf(x)] for x in (-8, -5, -3, -1.96, -1, -0.3, 0, 0.5, 1.2816, 2.5, 4, 6)],
    "normalInv": [[p, norm.ppf(p)] for p in (1e-10, 1e-5, 0.001, 0.025, 0.1, 0.3, 0.5, 0.8, 0.95, 0.975, 0.999, 1 - 1e-8)],
    "chiSquareSf": [[x, df, chi2.sf(x, df)] for x, df in
                    ((0.5, 1), (3.841, 1), (6.2642, 1), (30, 1), (2, 2), (5.99, 2), (7, 3), (15, 5), (60, 9), (1.2, 9))],
    "sampleSize": [],
    "power": [],
    "minAlpha": [],
    "chiSquareTest": [],
}

for p1, p2, a, pw, s in [
    (0.05, 0.055, 0.05, 0.8, "two"), (0.05, 0.055, 0.05, 0.8, "one"), (0.1, 0.12, 0.05, 0.9, "two"),
    (0.02, 0.025, 0.01, 0.8, "two"), (0.3, 0.33, 0.1, 0.8, "two"), (0.5, 0.45, 0.05, 0.95, "two"),
    (0.01, 0.0125, 0.05, 0.8, "one"), (0.2, 0.22, 0.05, 0.8, "two"), (0.08, 0.1, 0.05, 0.85, "two"),
    (0.6, 0.66, 0.05, 0.8, "one"), (0.15, 0.1725, 0.025, 0.9, "two"), (0.035, 0.042, 0.05, 0.8, "two"),
]:
    out["sampleSize"].append({"p1": p1, "p2": p2, "alpha": a, "power": pw, "sides": s, "n": n_req(p1, p2, a, pw, s)})

for p1, p2, n, a, s in [
    (0.05, 0.055, 20000, 0.01, "two"), (0.05, 0.055, 20000, 0.05, "two"), (0.05, 0.055, 20000, 0.1, "two"),
    (0.05, 0.055, 31234, 0.05, "two"), (0.1, 0.11, 5000, 0.05, "one"), (0.3, 0.35, 1000, 0.05, "two"),
]:
    out["power"].append({"p1": p1, "p2": p2, "n": n, "alpha": a, "sides": s, "power": power(p1, p2, n, a, s)})
    out["minAlpha"].append({"p1": p1, "p2": p2, "n": n, "power": 0.8, "sides": s, "alpha": min_alpha(p1, p2, n, 0.8, s)})

for rows, yates in [
    ([(10000, 500), (10000, 580)], False), ([(10000, 500), (10000, 580)], True),
    ([(5000, 250), (5100, 300), (4950, 240)], False), ([(120, 10), (130, 22)], False),
    ([(2000, 400), (2000, 380), (2000, 450), (2000, 420)], False),
]:
    table = [[c, v - c] for v, c in rows]
    stat, p, df, _ = chi2_contingency(table, correction=yates) if len(rows) == 2 else chi2_contingency(table)
    srm = chisquare([v for v, _ in rows])
    out["chiSquareTest"].append({
        "rows": [{"visitors": v, "conversions": c} for v, c in rows], "yates": yates,
        "statistic": stat, "pValue": p, "df": int(df), "srmStatistic": srm.statistic, "srmP": srm.pvalue,
    })

print(json.dumps(out, indent=1))
