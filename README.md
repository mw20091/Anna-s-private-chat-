# Anna’s Fan Page

A responsive fan-page website with:

- A polished media gallery
- An admin upload dialog
- Image and video support
- A direct link to Anna’s Signal account

## Local preview

Open `index.html` in a browser, or serve the folder with:

```bash
python3 -m http.server 8080
```

## Storage limitation

The initial build stores uploads in browser `localStorage`. Media uploaded in one browser is not shared with or visible to other users. Permanent cross-device storage requires a backend and object storage (for example, Supabase Storage or an authenticated server with S3-compatible storage).
