<div align="center">
  <img src="https://github.com/user-attachments/assets/b5bc0c1e-5641-4106-b322-a1b0f5448b0f" width="60"/>

  <h1>Pingvin Share X</h1>

  <h2>Krak8 fork — additional features and changes</h2>

  <p>
    This fork keeps the original Pingvin Share X experience and adds API automation,
    paste sharing, expanded share administration, and configurable link previews.
    The features below are maintained in this repository and are not necessarily
    available in the upstream <a href="https://github.com/smp46/pingvin-share-x">smp46 repository</a>.
  </p>

  <h3>What's added in this fork?</h3>
</div>

### API tokens and command-line workflows
- Create and revoke personal API tokens from your account. Tokens support `upload`, `read`, and `manage` scopes, optional expiry, and are shown in full only once.
- Use bearer tokens with the API for scripted uploads and authorized read/manage operations.
- Upload text or files with `curl`, and use direct file URLs for integrations and automation.
- API tokens can be disabled and the per-user token limit configured by an administrator.

Example: create a paste from a local text file (requires a token with the `upload` scope):

```bash
curl -X POST 'https://your-domain.example/api/pastes?title=server.log&language=log' \
  -H 'Authorization: Bearer pvx_YOUR_UPLOAD_TOKEN' \
  -H 'Content-Type: text/plain' \
  --data-binary @server.log
```

The response includes the rendered paste URL and a raw-text URL. Keep tokens private; the full token cannot be retrieved after creation.

Example: upload a ZIP archive as a normal file share (requires a token with the `upload` scope):

```bash
curl -H 'Authorization: Bearer pvx_YOUR_UPLOAD_TOKEN' \
  -F 'file=@backup.zip' \
  'https://your-domain.example/api/upload'
```

The upload endpoint creates a share and returns JSON containing the share URL and a direct file URL. To print only the share link, add `?format=text`; for a single-file share's direct download URL, use `?format=direct`:

```bash
curl -H 'Authorization: Bearer pvx_YOUR_UPLOAD_TOKEN' \
  -F 'file=@backup.zip' \
  'https://your-domain.example/api/upload?format=text'
```

You can also upload a file as a raw request body with PUT:

```bash
curl -H 'Authorization: Bearer pvx_YOUR_UPLOAD_TOKEN' \
  -T backup.zip \
  'https://your-domain.example/api/upload/backup.zip?format=text'
```

### Paste sharing
- Create text, code, log, and configuration pastes from the web interface or by sending text to the API.
- Optionally choose a custom paste slug; leave it blank to have one generated automatically. Reserved and duplicate slugs are rejected.
- View syntax-highlighted pastes with line numbers and open a raw-text version directly.
- Find and manage your own pastes: list, search, edit, copy links, and delete.
- Paste creation is available beside the Upload action; **My Pastes** is grouped under the Shares menu.
- Administrators can view and moderate pastes across the instance.

### Share previews and download controls
- Customize a share's link preview with a title, description, and image. Empty fields fall back to generated metadata.
- Preview metadata is used by supported chat and social clients, including Discord; image previews take priority when a custom image is set.
- Disable embeds for an individual share when you do not want a rich preview.
- Enable one-time downloads for shares that should be consumed after a successful download.

To use custom preview details, open the share's management actions and edit its embed settings. These controls are separate from the normal share details.

### Webhooks and monitoring
- Send webhook notifications when shares are created and, optionally, downloaded.
- Configure a webhook URL and optional signing secret. Signed requests include an `X-Pingvin-Signature` HMAC-SHA256 header.
- Use the administrator configuration page to send a test notification and verify the saved webhook settings.
- Enable the Prometheus metrics endpoint and protect it with its configured token.

### Expanded share and administrator management
- Use **My Shares** to manage your shares and inspect their contents.
- Administrators get a dedicated navigation menu for configuration, users, shares, and available updates.
- From share contents, administrators can copy share links and raw file URLs, rename displayed file names, and delete individual files.
- Administrators can browse instance-wide files and remove files from local or S3-backed storage.
- ZIP downloads include file-size information where available. Download notifications are sent after a completed transfer rather than merely when a download is started.

### Other fork maintenance
- Updated and expanded translations, including Portuguese.
- Backend system-test assertions tolerate additive response fields instead of relying on a fixed response property count.
- GitHub Actions workflows publish and maintain this fork's container packages and automate release-label handling.

---

<div align="center">

  <p align="center">

[![GitHub Release](https://img.shields.io/github/v/release/Krak8/pingvin-share-x-AI)](https://github.com/Krak8/pingvin-share-x-AI/releases) [![Build and publish container](https://img.shields.io/github/actions/workflow/status/Krak8/pingvin-share-x-AI/docker-build-push.yml?branch=main)](https://github.com/Krak8/pingvin-share-x-AI/actions) [![GHCR](https://img.shields.io/badge/container-GHCR-2496ED?logo=docker&logoColor=white)](https://github.com/Krak8/pingvin-share-x-AI/pkgs/container/pingvin-share-x-ai) [![Crowdin](https://badges.crowdin.net/pingvin-share-x/localized.svg)](https://crowdin.com/project/pingvin-share-x) [![Upstream Sponsors](https://img.shields.io/badge/Sponsor-upstream%20project-ea4aaa?logo=githubsponsors&logoColor=white)](https://github.com/sponsors/smp46)

  </p>
</div>

Pingvin Share X is a fork of [Pingvin Share](https://github.com/stonith404/pingvin-share), a self-hosted file sharing platform and an alternative for WeTransfer.

## Features

- Share files using a link
- Unlimited file size (restricted only by disk space)
- Set an expiration date for shares
- Secure shares with visitor limits and passwords
- Email recipients
- Reverse shares
- OIDC and LDAP authentication
- Integration with ClamAV for security scans
- Different file providers: local storage and S3

## Setup

### Installation with Docker (recommended)

1. Download the `docker-compose.yml` file from this repository.
2. Review the environment settings, configure persistent storage, and set a strong secret key.
3. Run:

```bash
docker compose up -d
```

The website is now listening on `http://localhost:3000`.

### Container image

This fork publishes its container image to GitHub Container Registry (GHCR):

```yaml
image: ghcr.io/krak8/pingvin-share-x-ai:latest
```

For reproducible deployments, use a versioned tag. See the [GitHub Packages page](https://github.com/Krak8/pingvin-share-x-AI/pkgs/container/pingvin-share-x-ai) for available tags.

> [!TIP]
> Check out [stonith404/Pocket ID](https://github.com/stonith404/pocket-id), a user-friendly OIDC provider that lets you easily log in to services like Pingvin Share X using Passkeys. Made by the original creator of Pingvin Share.

### Beta Channel (Testing)

If a beta image tag is published for this fork, it will be listed on the [GHCR Packages page](https://github.com/Krak8/pingvin-share-x-AI/pkgs/container/pingvin-share-x-ai). To use it, replace the image tag in your `docker-compose.yml` with the available beta tag, then run:

```bash
docker compose pull
docker compose up -d
```

If you encounter bugs or regressions, please [open a GitHub Issue](https://github.com/Krak8/pingvin-share-x-AI/issues) and include the exact image tag.

### Alternative Deployments

Pingvin Share X can also be deployed through other platforms. For more information, see the [upstream documentation](https://smp46.github.io/pingvin-share-x/setup/installation#alternative-deployments) and adapt the image reference to the GHCR image above.

## Documentation

For upstream installation guidance and advanced configuration, refer to the [Pingvin Share X documentation](https://smp46.github.io/pingvin-share-x/).

## Sponsors

The original Pingvin Share X project is supported by its sponsors. If you find the upstream project useful, consider supporting its ongoing development and maintenance.

### Upstream sponsors

| <a href="https://github.com/sponsors/smp46"><img src="https://github.com/images/modules/logos_page/GitHub-Mark.png" width="60px;" alt=""/><br /><sub><b>Support the upstream project</b></sub></a> |
| :---: |

💖 Support the original project via [GitHub Sponsors](https://github.com/sponsors/smp46).

## Contributing

All contributions are welcome, including issues, feature suggestions, pull requests and *translations*.

### Translations

The upstream project supports 34 languages and uses [Crowdin](https://crowdin.com/project/pingvin-share-x) for translation contributions. You can help correct existing translations or add more there.

### AI Usage Policy

This fork contains AI-assisted code. Anyone contributing should review the code they submit, understand the changes, and describe AI assistance where applicable. Please also read the upstream project's [AI Usage Policy](https://github.com/smp46/pingvin-share-x/blob/main/AI_USAGE_POLICY.md); its policy applies to contributions submitted upstream.

### Getting started

If you have found a bug, have a suggestion, or have something else to report, please open an issue in this repository.

### Submit a Pull Request

Before you submit a pull request for review, please ensure that:

- The pull request naming follows the [Conventional Commits specification](https://www.conventionalcommits.org):

  `<type>[optional scope]: <description>`

  Example:

  ```
  feat(share): add password protection
  ```

  Common types include:
  - **feat** - a new feature
  - **fix** - a bug fix
  - **docs** - documentation-only changes
  - **refactor** - code changes that neither fix a bug nor add a feature
  - **test** - test changes
  - **ci** - CI/build workflow changes

- Your pull request has a detailed description written by you.
- You run `npm run format` to format the code.

### Setup project

#### Backend

1. Open the `backend` folder.
2. Install the dependencies with `npm install`.
3. Push the database schema to the database by running `npx prisma db push`.
4. Seed the database with `npx prisma db seed`.
5. Start the backend with `npm run dev`.

#### Frontend

1. Start the backend first.
2. Open the `frontend` folder.
3. Install the dependencies with `npm install`.
4. Start the frontend with `npm run dev`.

You're all set!

#### Testing

At the moment, the project has backend system tests. To run these tests, run `npm run test:system` in the backend folder.
