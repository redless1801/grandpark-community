"""Store the shared planner snapshot through Supabase PostgREST."""
import hmac
import json
import os
import re
import urllib.request

MAX_BOARD_BYTES = 12_000_000
BOARD_FIELDS = ("revision", "snapshot", "updated_at")


class SharedBoard:
    def __init__(self, url, api_key, access_code):
        self.url = url.rstrip("/") + "/rest/v1/grandpark_board"
        self.history_url = url.rstrip("/") + "/rest/v1/grandpark_board_history"
        self.headers = {"apikey": api_key, "Content-Type": "application/json"}
        if api_key.startswith("eyJ"):
            self.headers["Authorization"] = "Bearer " + api_key
        self.access_code = access_code

    @classmethod
    def from_env(cls):
        values = [os.getenv(key, "").strip() for key in
                  ("SUPABASE_URL", "SUPABASE_SECRET_KEY", "BOARD_ACCESS_CODE")]
        if not any(values):
            return None
        url, api_key, access_code = values
        if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co/?", url):
            raise ValueError("SUPABASE_URL must be the HTTPS Supabase project URL.")
        if not (api_key.startswith("sb_secret_") or api_key.startswith("eyJ")):
            raise ValueError("SUPABASE_SECRET_KEY must be a server-side key.")
        if not re.fullmatch(r"[A-Za-z0-9_-]{14,128}", access_code):
            raise ValueError("BOARD_ACCESS_CODE must have 14 to 128 URL-safe characters.")
        return cls(url, api_key, access_code)

    def allows(self, authorization):
        return hmac.compare_digest(authorization.encode(), ("Bearer " + self.access_code).encode())

    def request(self, query, *, method="GET", change=None):
        request = urllib.request.Request(
            self.url + "?id=eq.1&" + query,
            data=json.dumps(change, ensure_ascii=False, separators=(",", ":")).encode() if change is not None else None,
            headers={**self.headers, "Prefer": "return=representation"}, method=method,
        )
        with urllib.request.urlopen(request, timeout=25) as response:
            rows = json.load(response)
        if not isinstance(rows, list):
            raise ValueError("Invalid database response")
        return rows

    def read(self, *, include_snapshot=True):
        fields = BOARD_FIELDS if include_snapshot else ("revision", "updated_at")
        rows = self.request("select=" + ",".join(fields))
        if len(rows) != 1:
            raise ValueError("The shared board row has not been created")
        return rows[0]

    def write(self, revision, snapshot):
        rows = self.request(
            f"revision=eq.{revision}&select=revision,updated_at", method="PATCH",
            change={"revision": revision + 1, "snapshot": snapshot},
        )
        return rows[0] if rows else None

    def history(self, revision=None):
        query = (f"revision=eq.{revision}&select=revision,snapshot,author,updated_at" if revision is not None
                 else "select=revision,author,updated_at&order=revision.desc")
        req = urllib.request.Request(self.history_url + "?" + query, headers=self.headers)
        with urllib.request.urlopen(req, timeout=25) as response:
            rows = json.load(response)
        if not isinstance(rows, list):
            raise ValueError("Invalid history response")
        return rows
