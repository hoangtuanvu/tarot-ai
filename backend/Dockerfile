FROM python:3.11-alpine

WORKDIR /app

# Install PostgreSQL development libraries
RUN apk add --no-cache postgresql-client postgresql-dev gcc musl-dev

# Copy requirements
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy app code
COPY . .

# Expose container port used by Uvicorn (host mapping is handled by compose)
ENV PYTHONPATH=.
EXPOSE 8080

# Start the app
CMD ["python", "app/main.py"]