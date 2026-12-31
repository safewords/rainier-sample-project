# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
There are no tagged releases: the layout is copied, not depended on, and
its trunk is `main`. History before this file is in `git log`.

## [Unreleased]

### Fixed

- The Discord announcement links to the post. Its link was a 404.
- Links can be read: `#007a3d` on white is 5.4 to 1, where `#0b5` was 2.6. A
  long word in a post no longer makes a phone scroll sideways. Both are in
  `app.css` and in the layout's inline copy.
- `npm run dev` on an IPv6 address writes one a browser can open to
  `public/hot`: `http://[2001:db8::7]:5173`.
- `npm run build` no longer copies everything in `public/` into
  `public/build` a second time.
- The README no longer describes an asset controller that is gone; the
  framework serves `public/`.
- A post search finds what was typed. A `%` or `_` in `?search=` was a
  wildcard, so `50%` also matched "500"; both are now ordinary characters.
  The repository uses `col("title").contains(term)`, which escapes the term;
  `where_like` takes a pattern and escapes nothing.

### Changed

- Vite is at 8.4.6.
- Rainier is at `6da685d`, from `9a48cce`: a request still on its way when somebody signs in no longer puts the old session cookie back, which signed them out again at once. The session cookie is now sent when it changes, and otherwise only now and then to renew it, not on every answer. A connection to Valkey whose server disappears without closing it is also noticed within about half a minute, and opened again.
- Rainier is at `9a48cce`, from `ad7cdf2`: a cached read survives its cache being down, a shutdown waits for the requests still being answered, a database, cache or queue password is hidden in every connection error, and TLS runs on aws-lc-rs.
- Every crate is held to `clippy::pedantic`; the lints that do not apply are allowed in `Cargo.toml`, each with its reason. No change in behaviour.
- An OAuth signing key generated because `OAUTH_PRIVATE_KEY` is empty is 3072-bit RSA. Production's error names `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072`. Tokens stay RS256.
- Rainier is at `d093918`. The framework's TLS (HTTP client, SMTP, Kafka and
  database connections) uses rustls's aws-lc-rs provider instead of the
  deprecated ring one, and a race in Lookout's recording is fixed. No layout
  or code change.
- Rainier is at the latest `main`, and every other dependency is at its latest
  compatible version (Vite 8.4 among them). `Cargo.lock` no longer carries
  the yanked `pin-project-lite` 0.2.17 and `sha2` 0.11.1. No layout or code
  change.
- Rainier is at `8652142`, the latest `main`. The layout is otherwise
  unchanged: the framework's new MCP, event-bus, public-file streaming and
  database-guard work is additive.

### Added

- `npm test`: the frontend's tests, with Node's own runner and 100 % coverage.
  The pre-commit hook runs them and the build when a commit changes the
  frontend. The Rust gate is as it was.
- An unused dependency fails the build: `[lints.cargo] unused_dependencies = "deny"`
  in `Cargo.toml`. Cargo 1.100 only warns by default, and clippy's
  `-D warnings` does not see it.
- Every framework add-in, each behind its own Cargo feature of the same name
  (`accounts`, `two-factor`, `passkeys`, `sso`, `billing-stripe`,
  `oauth-server`, `telemetry`, `captcha`, `notify-discord`, `compat-php`);
  `add-ins` turns on all but `compat-php`. The default build is unchanged.
  The tables they use are created in every build, so turning one on is never
  a schema change.

### Changed

- The front end builds with Vite 8 (Rolldown); `vite.config.js` uses
  `build.rolldownOptions`, Vite 8's name for `build.rollupOptions`. CI builds
  the assets on Node 22, the same as the image. The manifest and the `@vite`
  entries are unchanged.
- The image is Alpine: `rust:1.100.0-alpine3.24` builds a static musl binary,
  `node:22-alpine3.24` builds the assets, and `alpine:3.24` runs it. `mimalloc`
  is the global allocator on musl, since musl's own serialises threads.
- Builds on Rust 1.99.1 and links with mold.
- Builds on Rust 1.100.0. `rust-version`, the Dockerfile's builder image
  (`rust:1.100.0-bookworm`) and every CI job's toolchain move together, and
  1.100 is now the minimum: the code uses `str::trim_prefix`, so an older
  toolchain no longer compiles it.
- On the latest framework, whose JWTs (jsonwebtoken 12) and RSA keys (rsa 0.10)
  hash with the same sha2 as the rest of it, and on the newest release of every
  dependency in the lockfile. The debug profile now optimises `crypto-bigint`
  and `crypto-primes`, rsa 0.10's arithmetic, so booting with `oauth-server`
  and no `OAUTH_PRIVATE_KEY` stays fast.

### Fixed

- The image build reads the framework revision from a `?rev=` lock source
  too. Every image build since the framework was pinned by revision had
  failed at `cargo install`.
