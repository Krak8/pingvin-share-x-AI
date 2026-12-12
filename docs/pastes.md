# Paste sharing

Pingvin Share X includes a lightweight Pastebin-style text sharing feature.

- Web UI: `/paste`
- Rendered paste: `/paste/<paste-id>`
- Raw text: `/api/pastes/<paste-id>/raw`
- Maximum paste size: 2 MiB
- Default expiry: 30 days

## Upload with curl

Send the file as `text/plain` so the backend treats it as a text paste:

```bash
curl -sS -X POST 'https://YOUR-DOMAIN/api/pastes?title=system-log&language=log' \
  -H 'Content-Type: text/plain; charset=utf-8' \
  --data-binary @/var/log/syslog
```

The response contains `id`, `url`, and `rawUrl`. The paths are relative to your instance domain. For example:

```bash
curl -sS 'https://YOUR-DOMAIN/api/pastes/PASTE_ID/raw'
```

Or create a paste from command output:

```bash
journalctl -b --no-pager | curl -sS -X POST 'https://YOUR-DOMAIN/api/pastes?title=boot-log&language=log' \
  -H 'Content-Type: text/plain' --data-binary @-
```

Pastes are publicly readable by anyone with the link until they expire. Do not upload passwords, access tokens, private keys, or other secrets.
