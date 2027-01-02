---
id: pastes
---

# Pastes

Share logs, code and plain text without creating a file share.

## In the web interface

Open `/paste` (beside the Upload action), then type, paste or load a text file. You can set a title, a syntax language and a custom URL. Leave the URL blank to generate one.

- A custom URL has 3–64 letters, numbers, hyphens or underscores. `manage` is reserved.
- Pastes are limited to 2 MiB and expire after 30 days by default.
- The paste page shows highlighted text with line numbers.

**My Pastes**, in the Shares menu, lets you search, edit, copy links and delete. When editing, you can set the expiry to between 1 and 365 days from now. Administrators can do the same for all pastes under **Manage pastes**.

## With curl

Creating a paste requires signing in. From a script, use an [API token](../usage/api-and-curl.md) with the `upload` permission.

```bash
curl -X POST 'https://share.example.com/api/pastes?title=server.log&language=log' \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: text/plain' \
  --data-binary @server.log
```

From command output:

```bash
journalctl -b --no-pager | curl -X POST 'https://share.example.com/api/pastes?title=boot&language=log' \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: text/plain' --data-binary @-
```

The response includes `id`, `url` and `rawUrl`. Use the query parameter `expiryDays` (1–365) to change the expiry. To choose the URL, send JSON:

```bash
curl -X POST 'https://share.example.com/api/pastes' \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"content":"hello","language":"text","id":"my-note","expiryDays":7}'
```

Creation is limited to 10 requests per minute.

## Reading a paste

```bash
curl 'https://share.example.com/api/pastes/PASTE_ID/raw'
```

:::warning
Anyone with the link can read a paste until it expires. Don't paste passwords, tokens or private keys.
:::
