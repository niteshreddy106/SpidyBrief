from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Dict, List, Optional

from dotenv import load_dotenv

load_dotenv()

DATA_DIR = Path(__file__).parent / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
FALLBACK_FILE = DATA_DIR / "spidybrief_store.json"


class StorageBackend:
    """
    MongoDB storage with collections: briefs, dna_versions, audit_log.
    Automatically falls back to persistent local JSON storage if MongoDB
    is not configured or unreachable, so the app works out-of-the-box.
    """

    def __init__(self) -> None:
        self.mode: str = "local_fallback"
        self._client = None
        self._db = None
        self._briefs: Dict[str, dict] = {}
        self._dna: List[dict] = []
        self._audit: List[dict] = []

        mongo_uri = os.getenv("MONGODB_URI", "").strip()
        db_name = os.getenv("MONGODB_DB_NAME", "spidybrief").strip() or "spidybrief"

        if mongo_uri:
            try:
                from pymongo import MongoClient

                client = MongoClient(mongo_uri, serverSelectionTimeoutMS=2000)
                client.admin.command("ping")
                self._client = client
                self._db = client[db_name]
                self.mode = "mongodb"
            except Exception:
                self.mode = "local_fallback"

        if self.mode == "local_fallback":
            self._load_local()

    def _load_local(self) -> None:
        if FALLBACK_FILE.exists():
            try:
                payload = json.loads(FALLBACK_FILE.read_text(encoding="utf-8"))
                self._briefs = payload.get("briefs", {})
                self._dna = payload.get("dna_versions", [])
                self._audit = payload.get("audit_log", [])
            except Exception:
                self._briefs = {}
                self._dna = []
                self._audit = []

    def _save_local(self) -> None:
        payload = {
            "briefs": self._briefs,
            "dna_versions": self._dna,
            "audit_log": self._audit,
        }
        FALLBACK_FILE.write_text(
            json.dumps(payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )

    # ---- Briefs ----
    def save_brief(self, brief_dict: dict) -> None:
        if self.mode == "mongodb":
            self._db.briefs.replace_one(
                {"id": brief_dict["id"]},
                brief_dict,
                upsert=True,
            )
        else:
            self._briefs[brief_dict["id"]] = brief_dict
            self._save_local()

    def get_brief(self, brief_id: str) -> Optional[dict]:
        if self.mode == "mongodb":
            doc = self._db.briefs.find_one({"id": brief_id}, {"_id": 0})
            return doc
        return self._briefs.get(brief_id)

    def list_briefs(self) -> List[dict]:
        if self.mode == "mongodb":
            return list(
                self._db.briefs.find({}, {"_id": 0}).sort("updated_at", -1).limit(50)
            )
        return sorted(
            self._briefs.values(),
            key=lambda b: b.get("updated_at", ""),
            reverse=True,
        )

    # ---- DNA Versions ----
    def append_dna(self, entry: dict) -> None:
        if self.mode == "mongodb":
            self._db.dna_versions.insert_one(dict(entry))
        else:
            self._dna.append(entry)
            self._save_local()

    def get_dna(self, brief_id: str, req_id: Optional[str] = None) -> List[dict]:
        if self.mode == "mongodb":
            query = {"brief_id": brief_id}
            if req_id:
                query["req_id"] = req_id
            return list(
                self._db.dna_versions.find(query, {"_id": 0}).sort("timestamp", 1)
            )
        items = [d for d in self._dna if d.get("brief_id") == brief_id]
        if req_id:
            items = [d for d in items if d.get("req_id") == req_id]
        return sorted(items, key=lambda d: d.get("timestamp", ""))

    # ---- Audit Log (Append-Only) ----
    def append_audit(self, entry: dict) -> None:
        if self.mode == "mongodb":
            self._db.audit_log.insert_one(dict(entry))
        else:
            self._audit.append(entry)
            self._save_local()

    def get_audit(self, brief_id: str, search: Optional[str] = None) -> List[dict]:
        if self.mode == "mongodb":
            query = {"brief_id": brief_id}
            items = list(
                self._db.audit_log.find(query, {"_id": 0}).sort("timestamp", -1)
            )
        else:
            items = [a for a in self._audit if a.get("brief_id") == brief_id]
            items = sorted(items, key=lambda a: a.get("timestamp", ""), reverse=True)

        if search:
            q = search.lower().strip()
            items = [
                a
                for a in items
                if q in a.get("message", "").lower()
                or q in a.get("event_type", "").lower()
                or q in (a.get("req_id") or "").lower()
                or q in a.get("actor", "").lower()
            ]
        return items


store = StorageBackend()
