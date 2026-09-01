"""Application configuration loaded from environment variables."""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
<<<<<<< HEAD
    """Central configuration for the Tubelight backend."""

    database_url: str = "sqlite:///./tubelight.db"
    groq_api_key: str = ""
    llm_model: str = "openai/gpt-oss-120b"
=======
    """Central configuration for the Peblo AI backend."""

    database_url: str = "sqlite:///./peblo.db"
    groq_api_key: str = ""
    llm_model: str = "llama-3.3-70b-versatile"
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093
    llm_temperature: float = 0.2
    # Chunking
    chunk_max_tokens: int = 700
    chunk_overlap_tokens: int = 50
    # Adaptive thresholds
    streak_to_upgrade: int = 3
    streak_to_downgrade: int = 2

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
