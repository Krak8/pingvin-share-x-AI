<div align="center">
  <h1>Pingvin Share X — Krak8 fork</h1>
  <p>A self-hosted file sharing platform with paste sharing, administration tools, API access and automation features.</p>
  <p>
    <a href="https://github.com/Krak8/pingvin-share-x-AI">GitHub repository</a> ·
    <a href="https://github.com/Krak8/pingvin-share-x-AI/releases">Releases</a> ·
    <a href="https://github.com/Krak8/pingvin-share-x-AI/issues">Issues</a>
  </p>
</div>

Pingvin Share X is a community fork of [Pingvin Share](https://github.com/stonith404/pingvin-share), a self-hosted file sharing platform and an alternative to WeTransfer. This fork builds on the upstream project and adds independently maintained features and fixes.

## Features

### File sharing
- Share files using links, with expiration dates, passwords and visitor limits.
- Reverse shares, recipient restrictions and email notifications.
- Local storage and S3-compatible storage providers.
- OIDC and LDAP authentication, with optional ClamAV scanning.
- Media previews, ZIP downloads and direct file URLs.
- API tokens with scoped permissions, curl uploads/downloads and webhooks.
- One-time downloads, embed controls and Prometheus metrics.

### Paste sharing
- Create text, log, code and configuration pastes in the browser or upload text using `curl`.
- Syntax-aware paste viewer with line numbers and a dedicated raw-text URL.
- Personal paste management: list, search, edit, copy links and delete your pastes.
- Configurable expiry within the supported retention limit.
- Administrator-wide paste inventory and moderation controls.

### Administration
- Manage users and shares from the administrator interface.
- Instance-wide paste management, including editing and deletion.
- Instance-wide file inventory and administrator file deletion across local and S3 storage.

## Quick start with Docker

1. Download `docker-compose.yml` from this repository and review its environment settings.
2. Set persistent storage paths and a strong secret key before exposing the service.
3. Start the stack:

```bash
docker compose up -d
```

The default web interface listens on `http://localhost:3000`.

### Container images

This fork publishes its images to GitHub Container Registry:

```yaml
image: ghcr.io/krak8/pingvin-share-x-ai:latest
```

Use a versioned release tag for reproducible deployments. Check the [Packages page](https://github.com/Krak8/pingvin-share-x-AI/pkgs/container/pingvin-share-x-ai) for published tags.

## Paste API examples

Create a paste from a text file using an API token with the `upload` scope:

```bash
curl -X POST 'https://your-domain.example/api/pastes?title=server.log&language=log' \
  -H 'Authorization: Bearer pvx_YOUR_UPLOAD_TOKEN' \
  -H 'Content-Type: text/plain' \
  --data-binary @server.log
```

The response includes a rendered paste URL and a raw-text URL. Paste size and expiration limits are enforced by the server. Do not expose API credentials in shell history or shared logs.

## Documentation and support

- [Releases](https://github.com/Krak8/pingvin-share-x-AI/releases)
- [Issue tracker](https://github.com/Krak8/pingvin-share-x-AI/issues)
- [Security policy](SECURITY.md)

For upstream Pingvin Share background, see the [original project](https://github.com/stonith404/pingvin-share).

## AI-generated code disclosure

**This fork contains AI-generated code.** AI tools, including ChatGPT, have been used to assist with implementation, debugging, refactoring, documentation and tests in parts of this repository. AI-generated contributions may be substantially or entirely machine-generated; they are not represented as exclusively human-written.

The maintainer remains responsible for reviewing, integrating and maintaining changes. AI assistance does not guarantee correctness, security, completeness or compatibility. Review the source, test changes in a staging environment, back up persistent data before upgrading, and report suspected defects through the [issue tracker](https://github.com/Krak8/pingvin-share-x-AI/issues). Security-sensitive changes should receive additional human review before production deployment.

This disclosure applies to the fork as a whole; individual files or commits may have different levels of AI assistance.

## Contributing

Contributions, bug reports and feature suggestions are welcome. Please include reproduction steps, relevant logs with secrets removed, and the exact image/release tag. If AI tools helped prepare a contribution, disclose that assistance in the pull request.

## License

This project retains the license and applicable notices from the upstream project. See [LICENSE](LICENSE).
