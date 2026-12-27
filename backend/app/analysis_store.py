"""Bounded per-process storage for demo handles. No video bytes are retained."""
from collections import OrderedDict
from threading import Lock
from typing import Optional

from .schemas import AnalysisMeta


class AnalysisStore:
    def __init__(self, capacity: int = 256):
        if capacity < 1:
            raise ValueError("capacity must be positive")
        self._capacity = capacity
        self._entries: OrderedDict[str, AnalysisMeta] = OrderedDict()
        self._lock = Lock()

    def put(self, meta: AnalysisMeta) -> None:
        with self._lock:
            self._entries[meta.analysis_id] = meta
            self._entries.move_to_end(meta.analysis_id)
            if len(self._entries) > self._capacity:
                self._entries.popitem(last=False)

    def get(self, analysis_id: str) -> Optional[AnalysisMeta]:
        with self._lock:
            meta = self._entries.get(analysis_id)
            if meta is not None:
                self._entries.move_to_end(analysis_id)
            return meta
