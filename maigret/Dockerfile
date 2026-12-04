# Maigret service (T15): reachable only by the site, on the internal network of compose.
FROM python:3.12.16-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Only what the service runs: the list builder and the tests stay out of the image.
COPY rules.py server.py sites.json ./

# Maigret looks for ~/.maigret: HOME points to the tmpfs, the image itself stays read-only.
ENV HOME=/tmp PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
USER 1000:1000

EXPOSE 8000
CMD ["python", "server.py"]
