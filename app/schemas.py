from pydantic import BaseModel

MEMBERS = ["국승현", "김유민", "오예지", "정다솜", "정승호", "최윤석"]


class VoteRequest(BaseModel):
    week: str          # '2026-W09'
    voter_name: str
    dates: list[str]   # ['2026-02-23', '2026-02-24']


class VoteRecord(BaseModel):
    voter_name: str
    date: str
