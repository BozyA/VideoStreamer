# nginx with the RTMP module + ffmpeg for ingest -> HLS packaging.
FROM tiangolo/nginx-rtmp:latest

# Persisted segment directory referenced by nginx.conf (hls_path).
RUN mkdir -p /opt/data/hls

COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 1935 8080
