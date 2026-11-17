from fastapi import FastAPI

app = FastAPI(
    title="VéloSF API",
    description="Backend API",
    version="1.0.0"
)

@app.get("/")
async def root():
    return {"message": "Welcome to VéloSF API"}
