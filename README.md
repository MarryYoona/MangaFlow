# MangaFlow

MangaFlow is a desktop application for manga browsing, acquisition workflow management, local library organization, image-based reading, and translation-assisted review. The project is built on Electron, Vue 3, and TypeScript, and is organized as a desktop shell with a strictly separated main-process runtime, preload bridge, and renderer application.

This repository represents the application layer of the project. It contains the desktop client, runtime services, renderer features, IPC contracts, and packaging configuration. External credentials, local environment files, and certain operational assets may be excluded from public distribution.

## Scope

MangaFlow is designed as a workflow-oriented desktop client rather than as a browser extension, a public scraping toolkit, or a generic cloud service. The current codebase covers the following concerns:

- account access through Supabase authentication
- news and forum features backed by Supabase tables and storage
- a search workspace that hosts controlled webview sessions and executes site adapters through a script runtime
- local library indexing based on a user-selected filesystem path
- chapter reading for folder-based image sets
- OCR and LLM-assisted translation tooling with configurable providers
- desktop packaging for Windows, macOS, and Linux

The repository does not claim to provide a universally reusable extraction framework, a hosted backend, or bundled production credentials.

## Architecture

The project follows a layered desktop architecture.

### Main process

The Electron main process owns application bootstrap, window lifecycle, protocol registration, IPC registration, runtime configuration persistence, local file access, search-session orchestration, translation execution, and packaging-facing desktop behavior.

Relevant directories:

```text
src/main/app
src/main/electron
src/main/infra
src/main/ipc
src/main/windows
```

### Preload bridge

The preload layer exposes a constrained API surface from the main process to the renderer. Contracts are defined in shared modules and implemented as explicit preload APIs rather than unrestricted renderer access.

Relevant directories:

```text
src/preload
src/shared/ipc
src/shared/types
```

### Renderer application

The renderer is a Vue 3 application structured by feature area. Route-level features currently include account, news, forum, search, library, reader, settings, and a dedicated translation workbench window.

Relevant directories:

```text
src/renderer/src/features
src/renderer/src/app
src/renderer/src/shared
src/renderer/src/shell
```

### Webview runtime

The search workspace uses a dedicated webview preload bridge for controlled communication between hosted pages and the desktop runtime. This bridge is used to capture runtime signals required by the search workflow while keeping that logic outside the renderer feature code.

Relevant directory:

```text
src/webview-preload
```

## Functional Modules

### Account

The account module integrates with Supabase authentication for sign-up, sign-in, sign-out, password updates, and profile retrieval.

### News

The news module reads and writes structured news records from Supabase tables and uses Supabase Storage for cover assets.

### Forum

The forum module reads sections, categories, threads, posts, and user block relationships, and invokes Supabase RPC endpoints for thread and reply creation.

### Search workspace

The search workspace opens site sessions inside a desktop webview, binds the active webContents instance to a managed session, loads a compatible runtime script, captures page context and request metadata, and executes extraction or download steps through the main-process search service.

This module is script-driven by design. If a public release does not include site-specific runtime scripts, the search workspace remains part of the application architecture but cannot execute site adapters until compatible scripts are imported locally.

### Library

The library module treats a user-selected filesystem directory as the root of the manga collection. It scans folders, infers chapter structure from subdirectories or direct image files, and derives cover previews from the first available page image.

### Reader

The reader module renders locally stored chapter images, supports persisted reading preferences, and uses a safe-file protocol rather than exposing unrestricted file URLs to the renderer.

### Translation workbench

The translation subsystem includes OCR provider selection, LLM provider selection, provider health evaluation, translation cache management, image preprocessing, and an independent translation workbench window. The current implementation includes support for:

- Youdao OCR as an online OCR provider
- local PaddleOCR execution through a helper script
- OpenAI-compatible Chat Completions endpoints for LLM translation providers

Provider configuration is runtime-driven. The repository does not embed production API keys or environment-specific secrets.

## Security and Runtime Boundaries

The current application structure includes several explicit runtime boundaries.

### Renderer isolation

The application uses Electron preload APIs and shared IPC contracts rather than direct renderer access to privileged Node.js operations.

### Controlled local file access

Reader images are served through a custom safe-file protocol, and file access is mediated by main-process services.

### Desktop CSP and request controls

The main process installs a Content Security Policy for local application pages and applies runtime CORS header patching based on persisted settings.

### Session-bound webview workflow

Search execution is tied to managed sessions, bound webContents instances, and imported runtime scripts rather than to arbitrary renderer code paths.

These measures do not imply a formally audited security posture. They describe the runtime controls that are present in the current codebase.

## Repository Layout

```text
build/
resources/
  icon.png
  scripts/
src/
  main/
  preload/
  renderer/
  shared/
  webview-preload/
.env.example
electron-builder.yml
electron.vite.config.ts
package.json
tsconfig.json
```

## Runtime Configuration

### Environment variables

The renderer expects Supabase configuration through Vite environment variables.

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

The sample structure is provided in `.env.example`. A local `.env.local` file is environment-specific and should be created locally rather than committed to a public repository.

### Persistent application configuration

User-level application settings are stored in the Electron user-data directory as `app-config.json`. This runtime configuration includes, among other items:

- library path
- reader preferences
- translation provider settings
- CORS allow-list entries
- imported script metadata

This file is generated and updated by the application at runtime and is not intended to be treated as a version-controlled project source file.

## Development

### Requirements

- Node.js LTS
- npm

### Install

```bash
npm install
```

### Start the desktop application in development mode

```bash
npm run dev
```

### Format the codebase

```bash
npm run format
```

### Run lint checks

```bash
npm run lint
```

### Run type checks

```bash
npm run typecheck
```

## Build

### Build the application bundle

```bash
npm run build
```

### Build unpacked output

```bash
npm run build:unpack
```

### Build platform packages

```bash
npm run build:win
npm run build:mac
npm run build:linux
```

The repository uses Electron Builder for packaging. The current build configuration defines desktop targets for Windows, macOS, and Linux and excludes local environment files from packaged output.

## Publication Boundary

A public-facing repository or thesis release may intentionally omit assets that are not appropriate for open publication, including but not limited to:

- local environment files such as `.env.local`
- real service credentials
- private deployment values
- site-specific runtime scripts or operational adapters that are not intended for redistribution

When such assets are omitted, the repository still documents the application architecture and preserves the core desktop implementation, but some workflows require local configuration before they can be executed end to end.

## Project Status

MangaFlow should be understood as a controlled application project rather than as a fully generalized public platform. The codebase is organized for maintainability, packaging, and academic/project delivery, with several runtime features depending on local configuration, external services, or non-public operational assets.

## License

This project is distributed under the terms defined in the repository `LICENSE` file.
