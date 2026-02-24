from fastapi import FastAPI, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from database import init_db, get_db
from schemas import MEMBERS, VoteRequest

app = FastAPI()
init_db()


# --- API ---

@app.get("/api/votes")
def get_votes(week: str = Query(...)):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT voter_name, date FROM votes WHERE week = ?", (week,)
        ).fetchall()
    return {"week": week, "votes": [dict(r) for r in rows], "members": MEMBERS}


@app.post("/api/votes")
def submit_votes(req: VoteRequest):
    if req.voter_name not in MEMBERS:
        raise HTTPException(400, "허용되지 않은 이름입니다.")
    with get_db() as conn:
        conn.execute(
            "DELETE FROM votes WHERE week = ? AND voter_name = ?",
            (req.week, req.voter_name),
        )
        for d in req.dates:
            conn.execute(
                "INSERT INTO votes (week, voter_name, date) VALUES (?, ?, ?)",
                (req.week, req.voter_name, d),
            )
    return {"ok": True}


@app.delete("/api/votes")
def delete_votes(week: str = Query(...), name: str = Query(...)):
    if name not in MEMBERS:
        raise HTTPException(400, "허용되지 않은 이름입니다.")
    with get_db() as conn:
        conn.execute(
            "DELETE FROM votes WHERE week = ? AND voter_name = ?", (week, name)
        )
    return {"ok": True}


# --- Static ---

app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def index():
    return FileResponse("static/index.html")
