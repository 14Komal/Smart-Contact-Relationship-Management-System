# Architecture

```mermaid
flowchart LR
  Browser[React SPA] -->|REST / JWT| API[Express API]
  API --> Mongo[(MongoDB)]
  API --> AI[Optional AI Provider]
```

The frontend is a Vite React application. The Express API owns validation, authentication, object authorization, relationship calculations, and database access. MongoDB stores isolated owner-scoped records.
