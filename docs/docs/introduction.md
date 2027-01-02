---
id: introduction
---

# Introduction

Pingvin Share X is a self-hosted file sharing platform and an alternative for WeTransfer.

These docs cover the [Krak8 fork](https://github.com/Krak8/pingvin-share-x-AI). It builds on [smp46/pingvin-share-x](https://github.com/smp46/pingvin-share-x), which continues [Pingvin Share](https://github.com/stonith404/pingvin-share) by stonith404.

This page lists the features inherited from those projects. See [what this fork adds](features/fork-differences.md) for the rest.

## Uploading

- Chunked uploads with progress and time remaining
- Files and whole folders, by drag and drop, file picker or clipboard paste
- Built-in text editor for supported files
- Installable web app (PWA) that accepts files from the Android share sheet

## Shares

- Share by link or QR code, with custom share URLs, names and descriptions
- Expiration dates, including never, with configurable default and maximum
- Passwords (with a generator) and visitor limits
- Email recipients, reply-to the creator and download notifications
- Edit a share after creating it, including adding and deleting files
- My Shares and received shares

## Viewing and downloading

- File previews, gallery view and collapsible folder trees
- Direct file links, download all as ZIP and HTTP range requests
- Copy the contents of text files

## Reverse shares

- Let others upload to you through a link, reusable if you allow it
- Custom reverse share URLs, size limits and a simple mode

## Accounts and sign-in

- Registration, invitations, email verification and password reset
- TOTP two-factor authentication
- OAuth2 and OpenID Connect sign-in, including role-based access
- LDAP authentication
- Display names
- Optional uploads without an account

## Administration

- Setup wizard, configuration page or YAML file
- User management with per-user permissions, size limits and storage quotas
- Share management, with optional admin access to all shares
- Retention of expired or deleted shares
- Password policy and session duration
- Custom app name, logo, theme colors and CSS
- Legal notice and privacy policy pages
- New release notices

## Storage, security and deployment

- Local or S3 storage, with direct presigned S3 uploads and downloads
- ClamAV scanning
- Rate limiting
- Optional Redis cache
- SMTP with HTML or plain text email
- Docker, Portainer or stand-alone installation

## Languages

The interface is translated into many languages, with light, dark and system color schemes.

<img src="https://user-images.githubusercontent.com/58886915/225038319-b2ef742c-3a74-4eb6-9689-4207a36842a4.png" width="700" alt="Pingvin Share upload page"/>
