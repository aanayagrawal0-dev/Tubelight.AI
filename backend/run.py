<<<<<<< HEAD
"""Run the Tubelight backend server."""
=======
"""Run the Peblo AI backend server."""
>>>>>>> 73a4fb30d3e769c494da773a8a8699e0d4f74093

import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
    )
