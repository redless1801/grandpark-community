"""Serve the quote planner and import public product metadata."""
import argparse
import ipaddress
import json
import os
import re
import socket
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from shared_board import MAX_BOARD_BYTES, SharedBoard

APP_DIR = Path(__file__).resolve().parent
MAX_PAGE = 4_000_000
PRODUCT_PATH = re.compile(r"/(?:vp/products|products?|goods|ip|p|shopdetail\.html|DetailView\.aspx)(?:/|$)", re.I)
RETAIL_HOSTS = frozenset({
    "gaggum.co.kr", "www.gaggum.co.kr", "link.coupang.com", "www.coupang.com",
    "www.ikea.com", "store.ohou.se", "yogibo.kr", "www.yogibo.kr",
    "www.alzipmat.com", "www.izip.kr", "www.plafarmmall.com", "bestuhlshop.com",
    "soriana.co.kr", "www.soriana.co.kr",
})


def public_url(url, catalogue_only=False):
    if len(url) > 2048 or re.search(r"[\x00-\x20\\]", url):
        raise ValueError("상품 페이지의 올바른 링크를 입력해 주세요.")
    parsed = urllib.parse.urlsplit(url)
    host = parsed.hostname
    if (parsed.scheme not in ("http", "https") or not host or "." not in host
            or parsed.username is not None or parsed.password is not None
            or parsed.port not in (None, 80 if parsed.scheme == "http" else 443)
            or not re.fullmatch(r"[a-z0-9.-]+", host)):
        raise ValueError("공개 상품 페이지의 링크를 입력해 주세요.")
    if host not in RETAIL_HOSTS:
        if catalogue_only:
            raise ValueError("이 판매처는 자동 조회를 지원하지 않습니다. 상품 정보를 직접 입력해 주세요.")
        addresses = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80))
        if any(not ipaddress.ip_address(address[4][0]).is_global for address in addresses):
            raise ValueError("공개 상품 페이지의 링크를 입력해 주세요.")
    return urllib.parse.urlunsplit((
        parsed.scheme, host,
        urllib.parse.quote(parsed.path or "/", safe="/%:@!$&'()*+,;=-._~"),
        urllib.parse.quote(parsed.query, safe="/%?:@!$&'()*+,;=-._~"),
        ""
    ))


class PublicRedirects(urllib.request.HTTPRedirectHandler):
    max_redirections = 4

    def __init__(self, catalogue_only=False):
        self.catalogue_only = catalogue_only

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return super().redirect_request(req, fp, code, msg, headers, public_url(newurl, self.catalogue_only))


class ProductHTML(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.schemas = []
        self.capture = None
        self.buffer = []
        self.title = ""
        self.detail_image = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "img" and "detail_image" in (attrs.get("class") or "").split():
            self.detail_image = self.detail_image or attrs.get("src") or ""
        if tag == "meta":
            key = attrs.get("property") or attrs.get("name") or attrs.get("itemprop")
            content = attrs.get("content")
            if key and content:
                self.meta[key.lower()] = content.strip()
        if tag == "title" or (tag == "script" and attrs.get("type") == "application/ld+json"):
            self.capture = tag
            self.buffer = []

    def handle_data(self, data):
        if self.capture:
            self.buffer.append(data)

    def handle_endtag(self, tag):
        if tag != self.capture:
            return
        data = "".join(self.buffer).strip()
        if tag == "title":
            self.title = data
        else:
            try:
                self.schemas.append(json.loads(data))
            except (ValueError, RecursionError):
                pass
        self.capture = None


def find_product(value):
    if isinstance(value, list):
        for item in value:
            result = find_product(item)
            if result:
                return result
    if isinstance(value, dict):
        kind = value.get("@type", [])
        kinds = [kind] if isinstance(kind, str) else kind
        if isinstance(kinds, list) and any(isinstance(k, str) and k.rsplit("/", 1)[-1].lower() in ("product", "productgroup") for k in kinds):
            return value
        for key in ("@graph", "mainEntity", "itemListElement"):
            result = find_product(value.get(key))
            if result:
                return result
    return {}


def won(value):
    if value is None:
        return None
    digits = re.fullmatch(r"[₩￦]?\s*([0-9][0-9,]*)(?:\.0+)?\s*(?:원|KRW)?", str(value).strip(), re.I)
    if not digits:
        return None
    amount = int(digits[1].replace(",", ""))
    return amount if 0 < amount <= 1_000_000_000 else None


def image_from(value):
    if isinstance(value, list):
        return image_from(value[0]) if value else ""
    if isinstance(value, dict):
        return image_from(value.get("url") or value.get("contentUrl"))
    return value if isinstance(value, str) else ""


def read_product(source, url):
    page = ProductHTML()
    page.feed(source)
    meta = page.meta
    product = find_product(page.schemas)
    offers = product.get("offers")
    individual_offer = isinstance(offers, list) and len(offers) > 1
    if isinstance(offers, list):
        offers = next((offer for offer in offers if isinstance(offer, dict)), {})
    if not isinstance(offers, dict):
        offers = {}
    currency = meta.get("product:sale_price:currency") or meta.get("product:price:currency") or offers.get("priceCurrency") or meta.get("pricecurrency")
    raw_price = (meta.get("product:sale_price:amount") or meta.get("product:price:amount") or
                 offers.get("price") or offers.get("lowPrice") or meta.get("price"))
    auction = (urllib.parse.urlsplit(url).hostname or "").endswith(".auction.co.kr")
    if auction:
        raw_price = raw_price or meta.get("og:description")
    price = won(raw_price) if not currency or str(currency).upper() == "KRW" else None
    product_page = bool(product or str(meta.get("og:type", "")).lower().startswith("product")
                        or (PRODUCT_PATH.search(urllib.parse.urlsplit(url).path) and price is not None))
    title = product.get("name") or meta.get("og:title") or page.title
    if (not product_page or not isinstance(title, str) or not title.strip()
            or re.search(r"access denied|just a moment|verify you are human|접근이 제한", title, re.I)):
        return None
    brand = product.get("brand")
    if isinstance(brand, dict):
        brand = brand.get("name")
    image = page.detail_image or meta.get("og:image:secure_url") or meta.get("og:image") or image_from(product.get("image")) or meta.get("twitter:image")
    image = urllib.parse.urljoin(url, image) if image else ""
    if not image.startswith(("https://", "http://")):
        image = ""
    return {
        "name": " ".join(title.split())[:180],
        "store": str(meta.get("og:site_name") or brand or urllib.parse.urlsplit(url).hostname)[:65],
        "price": price,
        "image": image,
        "note": "표시가 기준 · 옵션별 판매가 확인" if individual_offer or offers.get("lowPrice") is not None else "",
    }


def fetch_product(url, catalogue_only=False):
    request = urllib.request.Request(public_url(url, catalogue_only), headers={
        "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.5"
    })
    opener = urllib.request.build_opener(PublicRedirects(catalogue_only))
    with opener.open(request, timeout=12) as response:
        if response.headers.get_content_type() not in ("text/html", "application/xhtml+xml"):
            return None
        data = response.read(MAX_PAGE)
        charset = response.headers.get_content_charset() or "utf-8"
        return read_product(data.decode(charset, errors="replace"), response.geturl())


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(APP_DIR), **kwargs)

    def send_head(self):
        path = urllib.parse.urlsplit(self.path).path
        if path == "/assets/guide-tour.mp4":
            return self.serve_guide_video()
        if path == "/download/grandparc-layout-local.zip" and self.server.local_package:
            try:
                archive = self.server.local_package.open("rb")
            except OSError:
                self.send_error(404)
                return None
            try:
                self.send_response(200)
                self.send_header("Content-Type", "application/zip")
                self.send_header("Content-Disposition", 'attachment; filename="grandparc-layout-local.zip"')
                self.send_header("Content-Length", str(os.fstat(archive.fileno()).st_size))
                self.end_headers()
                return archive
            except OSError:
                archive.close()
                raise
        # Serve application resources only.
        if path in ("/", "/index.html", "/app.js", "/shared.js", "/quote-export.js", "/catalogue-specs.js",
                    "/recommendations.js", "/style.css", "/seed.json", "/floorplan.js", "/planner.js",
                    "/planner.css", "/room3d.css", "/room3d.js", "/room-models.js", "/guide.js", "/guide.css", "/vendor/three.module.min.js",
                    "/vendor/three.core.min.js", "/vendor/LICENSE", "/vendor/jspdf.umd.min.js", "/vendor/exceljs.min.js",
                    "/vendor/fflate.min.js", "/vendor/NanumGothic-Regular.ttf") or re.fullmatch(r"/assets/[a-z0-9-]+\.(?:webp|woff2)", path):
            return super().send_head()
        self.send_error(404)
        return None

    def serve_guide_video(self):
        try:
            video = (APP_DIR / "assets" / "guide-tour.mp4").open("rb")
        except OSError:
            self.send_error(404)
            return None

        with video:
            size = os.fstat(video.fileno()).st_size
            start, end = 0, size - 1
            requested_range = self.headers.get("Range")
            if requested_range is not None:
                match = re.fullmatch(r"bytes=([0-9]{0,18})-([0-9]{0,18})", requested_range.strip())
                if match:
                    first, last = match.groups()
                    if first:
                        start = int(first)
                        if last:
                            end = min(end, int(last))
                    elif last:
                        start = max(0, size - int(last))
                    else:
                        match = None
                if not match or start > end:
                    self.send_response(416)
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return None

            remaining = end - start + 1
            self.send_response(206 if requested_range is not None else 200)
            self.send_header("Content-Type", "video/mp4")
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(remaining))
            if requested_range is not None:
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.end_headers()

            if self.command == "GET":
                video.seek(start)
                try:
                    while remaining and (chunk := video.read(min(remaining, 64 * 1024))):
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
                except (BrokenPipeError, ConnectionResetError):
                    pass  # The player may cancel a request when it seeks or closes.
            return None

    def json_response(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/healthz":
            return self.json_response(200, {"status": "ok"})
        if self.path == "/api/shared/config":
            return self.json_response(200, {"enabled": self.server.shared_board is not None})
        if self.path in ("/api/shared/board", "/api/shared/status", "/api/shared/versions") or re.fullmatch(r"/api/shared/versions/\d+", self.path):
            return self.handle_shared_board()
        return super().do_GET()

    def do_PUT(self):
        if self.path != "/api/shared/board":
            return self.json_response(404, {"message": "요청한 기능을 찾을 수 없습니다."})
        return self.handle_shared_board()

    def handle_shared_board(self):
        board = self.server.shared_board
        if board is None:
            return self.json_response(404, {"message": "이 서버에는 공동 저장소가 설정되지 않았습니다."})
        if self.headers.get("Sec-Fetch-Site") == "cross-site" or not board.allows(self.headers.get("Authorization", "")):
            return self.json_response(401, {"message": "공동 작업 접속 코드를 확인해 주세요."})
        if self.command == "PUT":
            try:
                length = int(self.headers.get("Content-Length", 0))
            except ValueError:
                length = 0
            if not 0 < length <= MAX_BOARD_BYTES:
                return self.json_response(413, {"message": "공동 작업 저장 용량(12MB)을 초과했거나 저장할 내용이 없습니다."})
            try:
                payload = json.loads(self.rfile.read(length))
                revision, snapshot = payload["revision"], payload["snapshot"]
                if (type(revision) is not int or not 0 <= revision < 2_147_483_647
                        or not isinstance(snapshot, dict) or snapshot.get("version") != 1
                        or not isinstance(snapshot.get("products"), list) or len(snapshot["products"]) > 1000
                        or any(not isinstance(product, dict) or not isinstance(product.get("id"), str)
                               or not product["id"] or not isinstance(product.get("url"), str)
                               for product in snapshot["products"])
                        or not isinstance(snapshot.get("quoteLines"), list)
                        or not isinstance(snapshot.get("planner"), dict)):
                    raise ValueError("Invalid board")
            except (ValueError, KeyError, TypeError, RecursionError):
                return self.json_response(400, {"message": "저장할 견적 또는 배치 데이터 형식이 올바르지 않습니다."})
        try:
            if self.command == "GET":
                if self.path == "/api/shared/versions":
                    latest = board.read()
                    rows = board.history()
                    if latest["snapshot"] is not None:
                        rows.insert(0, {"revision": latest["revision"],
                                        "author": latest["snapshot"].get("_board_author", ""),
                                        "updated_at": latest["updated_at"]})
                    return self.json_response(200, {"versions": rows})
                if self.path.startswith("/api/shared/versions/"):
                    revision = int(self.path.rsplit("/", 1)[1])
                    latest = board.read()
                    if latest["revision"] == revision and latest["snapshot"] is not None:
                        return self.json_response(200, latest)
                    rows = board.history(revision)
                    if not rows:
                        return self.json_response(404, {"message": "해당 버전을 찾을 수 없습니다."})
                    return self.json_response(200, rows[0])
                return self.json_response(200, board.read(include_snapshot=self.path == "/api/shared/board"))
            updated = board.write(revision, snapshot)
            if updated is None:
                return self.json_response(409, {"message": "다른 사용자가 먼저 저장했습니다. 최신 서버 내용을 확인해 주세요."})
            return self.json_response(200, updated)
        except (OSError, ValueError, RecursionError):
            self.log_error("Shared board storage request failed")
            return self.json_response(503, {"message": "공동 저장소에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요."})

    def do_POST(self):
        if self.path != "/api/product":
            self.send_error(404)
            return
        if self.headers.get("Sec-Fetch-Site") == "cross-site":
            self.send_error(403)
            return
        board = self.server.shared_board
        hosted = board is not None or os.getenv("RENDER") == "true"
        if hosted and (not board or not board.allows(self.headers.get("Authorization", ""))):
            return self.json_response(401, {"product": None, "message": "상품 자동 조회를 사용하려면 공동 작업에 연결해 주세요."})
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= 4500:
                raise ValueError("상품 링크를 입력해 주세요.")
            payload = json.loads(self.rfile.read(length))
            url = payload.get("url") if isinstance(payload, dict) else None
            if not isinstance(url, str):
                raise ValueError("상품 링크를 입력해 주세요.")
            result = fetch_product(url.strip(), catalogue_only=hosted)
            status = 200
            error = "페이지에 공개된 상품 정보를 찾지 못했어요. 아는 정보를 직접 입력하거나 링크를 저장하세요."
        except ValueError as exc:
            status, result, error = 400, None, str(exc)
        except urllib.error.HTTPError as exc:
            status, result = 200, None
            error = f"판매처에서 자동 조회를 허용하지 않았어요 (HTTP {exc.code}). 아는 정보를 직접 입력하거나 링크를 저장하세요."
        except (OSError, LookupError, RecursionError):
            status, result = 200, None
            error = "판매처 상품 정보를 불러오지 못했어요. 아는 정보를 직접 입력하거나 링크를 저장하세요."

        self.json_response(status, {"product": result, "message": "" if result else error})


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--local-package", type=Path)
    args = parser.parse_args()
    try:
        shared_board = SharedBoard.from_env()
    except ValueError as exc:
        parser.error(str(exc))
    if shared_board:
        try:
            shared_board.read(include_snapshot=False)
        except (OSError, ValueError):
            print("Shared storage check failed; check the project URL, server key, and Supabase schema.", flush=True)
        else:
            print("Supabase shared storage connected.", flush=True)
    with ThreadingHTTPServer((args.host, args.port), AppHandler) as server:
        server.local_package = args.local_package
        server.shared_board = shared_board
        server.serve_forever()
