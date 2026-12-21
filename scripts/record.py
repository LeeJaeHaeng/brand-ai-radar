"""node 없이 실데이터 응답을 기록한다 (scripts/record.mjs 와 같은 요청·같은 파일 이름).

    GENRANK_API_KEY=grk_... python3 scripts/record.py 유디치과 [카테고리 키] [출력 폴더]

- lib/report.js 의 loadReport 가 보내는 요청 5종(overview·matrix·questions·citations·questions/results)을
  똑같은 쿼리 문자열로 보내고, lib/genrank.js 의 fixtureName(sha1 앞 16자리)으로 저장한다.
- 키는 환경변수로만 받고 파일·출력에 남기지 않는다. 표준 라이브러리만 쓴다.
- 기본 출력 폴더: 07-genrank/fixtures-private/ (비공개 저장소 전용 — 공개 저장소로 복사하지 않는다)
"""
import hashlib
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://www.genrank.com/api/v2"
MAX_Q = 20
KEY = os.environ.get("GENRANK_API_KEY", "")
if not KEY.startswith("grk_"):
    sys.exit("GENRANK_API_KEY 환경변수가 없거나 형식이 다릅니다.")


def enc_component(s):  # JS encodeURIComponent
    return urllib.parse.quote(s, safe="-_.!~*'()")


def enc_query(params):  # JS URLSearchParams.toString (공백 → +, * 는 그대로)
    return "&".join(
        urllib.parse.quote_plus(str(k), safe="*") + "=" + urllib.parse.quote_plus(str(v), safe="*").replace("~", "%7E")
        for k, v in params
    )


def build_path(p, params):
    clean = [(k, v) for k, v in params if v not in (None, "")]
    return f"{p}?{enc_query([('language', 'ko')] + clean)}"


def call(out, p, params=()):
    full = build_path(p, list(params))
    req = urllib.request.Request(BASE + full, headers={"Authorization": f"Bearer {KEY}"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            status, body = r.status, json.load(r)
            remain = r.headers.get("x-quota-remaining")
    except urllib.error.HTTPError as e:
        status, remain = e.code, e.headers.get("x-quota-remaining")
        try:
            body = json.load(e)
        except Exception:
            body = None
    name = hashlib.sha1(full.encode("utf-8")).hexdigest()[:16] + ".json"
    with open(os.path.join(out, name), "w", encoding="utf-8") as f:
        json.dump({"path": full, "status": status, "body": body}, f, ensure_ascii=False)
    print(f"{status} {full[:90]}  남은 하루 한도 {remain}")
    if status >= 400:
        sys.exit(f"중단: HTTP {status}")
    return body


def main():
    if len(sys.argv) < 2:
        sys.exit("사용법: python3 scripts/record.py <브랜드 slug 또는 id> [카테고리 키] [출력 폴더]")
    slug = sys.argv[1]
    wanted = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else None
    here = os.path.dirname(os.path.abspath(__file__))
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.normpath(os.path.join(here, "..", "..", "fixtures-private"))
    os.makedirs(out, exist_ok=True)

    ov = call(out, f"/entities/{enc_component(slug)}/overview")
    entity, cats = ov["entity"], ov.get("categories") or []
    cat = next((c for c in cats if c.get("key") == wanted), None) if wanted else None
    if not cat and cats:  # lib/analyze.js pickCategory 와 같은 기준
        cat = sorted(cats, key=lambda c: (-(c.get("level") or 0), -(c.get("mentions_4w") or 0), c.get("rank") or 1e9))[0]
    if not cat:
        print("측정된 업종 없음")
        return
    key = enc_component(cat["key"])
    call(out, f"/categories/{key}/matrix", [("pin", entity["id"]), ("limit", 15)])
    ql = call(out, f"/categories/{key}/questions", [("limit", 200)])
    call(out, f"/categories/{key}/citations", [("limit", 20)])
    qs = [q for q in (ql.get("questions") or []) if q.get("status") != "retired" and not q.get("region_id")][:MAX_Q]
    if qs:
        call(out, "/questions/results", [("slugs", ",".join(q["slug"] for q in qs))])
    print(f"끝: {entity['name']} · {cat.get('name_ko')} · 질문 {len(qs)}개 · 기록 위치 {out}")


main()
