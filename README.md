# CCTV RTMP Recording System

A cloud-based CCTV recording pipeline that streams video from 4G cameras to AWS, records it into segmented MP4 files, stores recordings in Google Drive, and automatically manages retention.

## Architecture

```text
CCTV Camera
     │
     │ RTMP
     ▼
Nginx RTMP + Auth
     │
     ▼
   FFmpeg
     │
     │ 5-min MP4 segments
     ▼
 Local Storage
     │
     ▼
Google Drive
     │
     ▼
10-day Retention Cleanup
```

## Key Components

* **Nginx RTMP** — RTMP ingestion and stream authentication
* **FFmpeg** — 5-minute video segmentation
* **Node.js services** — Google Drive upload and cleanup
* **systemd** — Service management and scheduled cleanup
* **AWS EC2** — Streaming and recording infrastructure
* **Google Drive** — Long-term CCTV storage

## Reliability

* RTMP publishers are authenticated before streaming.
* Recordings are uploaded only after files become stable.
* Local files are deleted only after successful uploads.
* Failed uploads remain available for retry.
* Recordings older than 10 days are automatically removed.

## High-Level Flow

**4G Camera → RTMP → Nginx/Auth → FFmpeg → MP4 → Google Drive → Retention Cleanup**

> Detailed architecture, failure handling, systemd configuration, and operational decisions are documented separately on the project website.
