"""Local, dependency-free charts and accessible Markdown for matched and separate samples."""
import base64
from html import escape
import json
from pathlib import Path
import re
import textwrap

from take import digest, require


def value(number):
    return f"{number:,.7g}" if number else "0"


def amount(summary):
    if summary["method"] == "paired":
        delta = summary["median_difference"]
        return (f"Paired Δ {delta:+.6g} · lower in {summary['lower']} of {summary['n']}"
                if delta else f"Paired Δ 0 · lower in {summary['lower']} of {summary['n']}")
    if summary["method"] == "count":
        return "Single observation per side"
    return "Separate samples · no paired estimate"


def scale(s):
    low, high = min(0, s["base_span"][0], s["change_span"][0]), max(0, s["base_span"][1], s["change_span"][1])
    span = high-low
    require(span < float("inf"), "display range too large")
    return low, span or 1


def clean_label(value):
    require(isinstance(value, str) and value.strip() and len(value) <= 120 and value.isprintable(),
            "use a short, single-line case or unit without control characters")
    return value.strip()


def markdown(summary):
    """Use only GitHub's basic Markdown. No file URLs, embedded HTML charts or plug-ins."""
    guide="Each row has its own scale. Bars start at zero."
    designs={s["method"] for s in summary}
    if designs=={"count"}:
        guide+=" Each value is one observation. These counts give no estimate of variability."
    else:
        guide+=" Repeated observations show the median and the observed range."
    if "paired" in designs:
        guide+=" Paired Δ is the median of candidate minus baseline within pairs."
    lines = ["## Comparison", "", guide,
             "", "| Case | Unit | Each side | Baseline | Candidate | Comparison |",
             "|---|---|---|---:|---:|---|"]
    plot = []
    def cell(s):
        return escape(clean_label(s)).replace("|", "&#124;").replace("`", "&#96;").replace("[", "&#91;")
    for s in summary:
        method = s["method"]
        def display(side):
            lo, hi = s[side+"_span"]
            return value(s[side]) + (f" [{value(lo)}, {value(hi)}]" if method != "count" else "")
        lines.append(f'| {cell(s["case"])} | {cell(s["unit"])} | {s["n"]} {method} | '
                     f'{display("base")} | {display("change")} | {amount(s)} |')
        lo, span = scale(s)
        def pos(x):
            return round(22 * ((x-lo)/span))
        plot.append((s["case"]+"  ·  "+s["unit"]).replace("`","'").replace("~","-"))
        for side, name in [("base","Baseline "),("change","Candidate")]:
            a,b = sorted((pos(0),pos(s[side])))
            bar = "".join(("█" if a<=j<b else " ") for j in range(22))
            plot.append(f'{name}  {bar[:pos(0)]}│{bar[pos(0):]}  {value(s[side])}')
        plot.append("")
    return "\n".join(lines+["","~~~text",*plot[:-1],"~~~",""])


def image(repo, revision, summary, status, archive=False):
    """Draw one zero-based comparison per unit with range markers and explicit paired counts."""
    ink, gray, rust, mint = "#122935", "#4c626b", "#ae3610", "#11644f"
    content = []
    def rect(x,y,w,h,color,r=0):
        content.append(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{r}" fill="{color}"/>')
    def label(x, y, s, size=19, color=ink, weight=500, align="start", limit=None):
        length = f' textLength="{limit}" lengthAdjust="spacingAndGlyphs"' if limit and len(s)*size*.59>limit else ""
        content.append(f'<text x="{x:g}" y="{y:g}" font-size="{size}" font-weight="{weight}" '
                       f'text-anchor="{align}" fill="{color}"{length}>{escape(s)}</text>')
    title = "Archived observations" if archive else "Contributor observations"
    note = "Exploratory · unverified host" if archive else (
        "Exploratory · host " + status if status not in ("idle observed","controlled load") else "Self-reported · " + status)
    if all(s["method"] == "count" for s in summary):
        note = "Counts only · no timing"
    rect(0,0,1120,117,ink)
    rect(42,25,7,66,"#ff8050")
    label(68,51,repo,30,"#ffffff",700,limit=630)
    label(68,86,title+"   /   "+revision[:12],19,"#e1efe9")
    label(1076,49,"SPEED TRIALS",17,"#ff996b",700,"end")
    label(1076,86,note,19,"#ffffff",600,"end")
    counts_only = all(s["method"]=="count" for s in summary)
    label(42,154,("Each case has its own scale. Bars start at zero and show one observation per build."
                  if counts_only else "Each case has its own scale. Bars show a count or median. The thin line spans the observed range."),18,gray)
    y = 179
    for i,s in enumerate(summary):
        case,unit = clean_label(s["case"]),clean_label(s["unit"])
        head = textwrap.wrap(f"{i+1:02}   {case}   /   {unit}",width=64)
        y += 38
        for part in head:
            label(45,y,part,24,ink,700,limit=1000)
            y += 30
        label(45,y,f'{s["n"]} per side   ·   {s["method"]}',17,gray)
        label(1075,y,amount(s),18,ink,600,"end")
        low,span = scale(s)
        def x(n):
            return 188+633*((n-low)/span)
        for side,name,color in [("base","Baseline",ink),("change","Candidate",mint)]:
            y += 45
            label(45,y+6,name,19,gray,600)
            rect(188,y-8,633,16,"#e2e9e5",3)
            rect(min(x(0),x(s[side])),y-8,abs(x(s[side])-x(0)),16,color,2)
            rect(x(0)-1,y-13,2,26,"#65757a")
            if s["n"] > 1:
                left,right = [x(v) for v in s[side+"_span"]]
                rect(left,y+13,right-left,2,rust)
                for a in (left,right):
                    rect(a-1,y+10,2,8,rust)
            label(1075,y+7,value(s[side]),22,color,700,"end",limit=230)
        y += 37
        rect(44,y,1032,1,"#c7d4d2")
    if any(s["method"]=="paired" for s in summary):
        label(44,y+32,"Paired Δ = median of candidate minus baseline within pairs. Lower means numerically smaller.",17,gray)
    else:
        label(44,y+32,"Compare within each case. Different units and workloads cannot be combined into a single gain.",17,gray)
    label(44,y+59,"Single observations give no variability estimate. The chart does not predict a production effect.",17,gray)
    height=y+88
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="{height}" viewBox="0 0 1120 {height}" '
            f'role="img" aria-labelledby="title description" font-family="Helvetica Neue,Arial,sans-serif">'
            f'<title id="title">{escape(repo)} · {title}</title><desc id="description">{escape(note)}. '
            'Read the supplied Markdown table for each sample range and comparison.</desc>'
            f'<rect width="1120" height="{height}" fill="#fafaf6"/>'+''.join(content)+'</svg>\n')


def write(folder, spec, revision, series, status, markdown_body, *, archive=False, extra=None, resume=""):
    """Write a verified standalone report, including a PNG exporter that works without a server."""
    svg = image(spec["repo"],revision,series,status,archive)
    stats = {"schema":"speed-trials/comparison-1","source":"archive" if archive else "contributor",
             "repo":spec["repo"],"revision":revision,"host_status":status,"summary":series,**(extra or {})}
    template = Path(__file__).with_name("chart.html").read_text(encoding="utf-8")
    links=("" if archive else '<a download href="candidate.patch">Proposed diff ↓</a>'
           '<a download href="evidence.json">Evidence ↓</a><a href="next.md">Next steps →</a>')
    continuation="" if not resume else f"""<section class="resume">
<h2>Continue with an agent</h2>
<p>Give your agent the original kit, workspace and this review. The prompt names the exact code to check and stops before sharing. It contains no local paths or samples.</p>
<div class="links"><button id="copy-resume">Copy follow-up prompt</button>
<a href="resume.md" download>Save prompt ↓</a></div>
<output role="status" id="resume-message"></output>
<details><summary>Read the prompt</summary><textarea readonly aria-label="Follow-up prompt" id="resumetext" spellcheck="false">{escape(resume)}</textarea></details>
</section>"""
    items = dict(title=escape(spec["repo"]+" · "+("Archived evidence" if archive else "Local draft")),links=links,continuation=continuation,
                 graphic=base64.b64encode(svg.encode()).decode(),body=escape(markdown_body),
                 file="archive.md" if archive else "draft.md")
    preview = re.sub(r"\[\[([a-z]+)\]\]",lambda m:items[m[1]],template)
    for name,body in [(items["file"],markdown_body),("chart.svg",svg),("preview.html",preview)]:
        (folder/name).write_text(body,encoding="utf-8")
    if resume:
        (folder/"resume.md").write_text(resume,encoding="utf-8")
        stats["preview_sha256"]=digest(folder/"preview.html")
    (folder/"stats.json").write_text(json.dumps(stats,ensure_ascii=False,allow_nan=False,indent=2)+"\n",encoding="utf-8")
