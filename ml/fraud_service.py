"""
UPI Fraud Shield — Fraud Scoring SERVICE  (separate process, :8002)
===================================================================
In real UPI the fraud engine is NOT part of the app's payment server — it is a
separate service (the PSP's or NPCI's), reached over the network. This runs the
engine as exactly that: its own process, its own model in memory, its own mule
graph, exposed over HTTP. The payment backend (server/app.py) calls it on every
transaction and never imports the model itself.

Endpoints
  POST /score    {feats}  -> {score,label,reasons,ring,components,fraud_probability,latency_ms}
  POST /observe  {feats}  -> records the committed edge in the mule graph
  GET  /health

Run:  .venv/bin/python -m uvicorn ml.fraud_service:app --host 127.0.0.1 --port 8002
"""
from __future__ import annotations
import asyncio
import json
import os
import time
import urllib.request
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .score import FraudEngine

app = FastAPI(title="UPI Fraud Scoring Service", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

engine: FraudEngine | None = None

# --- continuous post-payment monitoring ---
# The engine does not only score a payment and forget it. On a timer it asks the
# backend to re-scan every account that recently received money, so a fresh
# account that turns into a mule HOURS later (after every real-time window) is
# still caught. Watch-only by default (MONITOR_ESCALATE=1 to also auto-file with
# the bank). The ML never stops watching.
BACKEND_URL = os.getenv("BACKEND_URL", "http://127.0.0.1:8001")
MONITOR_INTERVAL = int(os.getenv("MONITOR_INTERVAL", "45"))       # seconds between sweeps
MONITOR_ESCALATE = os.getenv("MONITOR_ESCALATE", "0") == "1"      # off by default (safe on shared DB)


async def _monitor_loop():
    path, method = ("/monitor/sweep", "POST") if MONITOR_ESCALATE else ("/monitor/watchlist", "GET")
    while True:
        try:
            req = urllib.request.Request(
                BACKEND_URL + path, method=method,
                data=b"{}" if method == "POST" else None,
                headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=20) as r:
                d = json.loads(r.read().decode())
            print(f"[monitor] watching {d.get('watched_count')} accounts · "
                  f"{d.get('mule_like_count')} mule-like"
                  + (f" · escalated {d.get('escalated_count')}" if MONITOR_ESCALATE else ""),
                  flush=True)
        except Exception as e:
            print(f"[monitor] sweep skipped ({e.__class__.__name__}: {e})", flush=True)
        await asyncio.sleep(MONITOR_INTERVAL)


@app.on_event("startup")
async def _load():
    global engine
    engine = FraudEngine()          # loads the XGBoost model + SHAP explainer once
    asyncio.create_task(_monitor_loop())   # never-stopping post-payment monitoring
    print(f"Fraud scoring service up on :8002 — model + graph loaded · "
          f"monitoring every {MONITOR_INTERVAL}s (escalate={MONITOR_ESCALATE})")


class Feats(BaseModel):
    # The payment backend builds the full feature dict from the DB and sends it
    # verbatim; the service is deliberately dumb about accounts — it only scores.
    feats: dict[str, Any]


@app.get("/health")
def health():
    return {"ok": True, "model_loaded": engine is not None}


@app.post("/score")
def score(req: Feats):
    t0 = time.perf_counter()
    # observe=False: the service must not record an edge for money that may be
    # blocked. The backend calls /observe only after the transfer actually commits.
    out = engine.score(req.feats, observe=False)
    out["latency_ms"] = round((time.perf_counter() - t0) * 1000, 2)
    return out


@app.post("/observe")
def observe(req: Feats):
    engine.observe(req.feats)
    return {"observed": True}
