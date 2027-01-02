---
id: fork-differences
---

# What this fork adds

These features come on top of the [inherited features](../introduction.md) and may not be available [upstream](https://smp46.github.io/pingvin-share-x/).

## API and automation

See [API tokens and curl](../usage/api-and-curl.md).

- Personal API tokens with `upload`, `read` and `manage` scopes and optional expiry
- Admin switch and per-user token limit
- Multipart and PUT uploads with curl, including through reverse share links
- Direct file URLs and ready-made ShareX configuration

## Pastes

See [Pastes](pastes.md).

- Text, code and log pastes with syntax highlighting and a raw view
- Custom paste URLs
- My Pastes, plus admin moderation of all pastes

## Sharing and previews

- [Custom link preview](link-previews.md) title, description and image
- Link previews for Discord, Slack and similar apps, with per-share and instance switches
- One-time downloads
- Resized image links (`?size=`), with size choices when copying a link
- View a share's contents from My Shares, with per-file links

## Integrations

See [Integrations](../setup/integrations.md#webhooks).

- Webhooks for created and downloaded shares, with signing and a test button
- Prometheus metrics protected by a token

## Administration

See [Management](management.md).

- Instance-wide file list with rename and delete
- Instance-wide paste list
- Copy share links and raw file URLs

## Large uploads and security

- 100 GB default share limit and 90 MB chunks ([details](../setup/configuration.md#large-uploads-and-cloudflare-tunnel))
- Configurable upload part limit
- Hardening of TOTP login, S3 upload setup, LDAP, webhooks and other sign-in edge cases

## Container images

Images are published to GitHub Container Registry, with commit tags for pinning:

```yaml
image: ghcr.io/krak8/pingvin-share-x-ai:latest
```

## Switching from upstream

Back up your data directory, then change the image in `docker-compose.yml` to the one above. This fork adds database fields and tables, and switching back has not been documented as supported.

Existing installations keep their current `maxSize` and `chunkSize` settings. New settings are listed in [`config.example.yaml`](https://github.com/Krak8/pingvin-share-x-AI/blob/main/config.example.yaml).
