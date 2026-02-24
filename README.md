# 주간 모임일정 투표

6인(국승현, 김유민, 오예지, 정다솜, 정승호, 최윤석)이 매주 가능한 요일을 투표하는 웹 앱.

## 실행

```bash
cd app
pip install -r requirements.txt
uvicorn main:app --reload
```

## 배포 (Railway)

- Root Directory: `app`
- Procfile 기반 자동 배포
- SQLite 임시 스토리지 사용
