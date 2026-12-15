SCRIPTS := macos/bin/floppy macos/install.sh macos/vm/guest/guest-install.sh \
	macos/vm/guest/floppy-mount macos/vm/guest/floppy-disks macos/vm/guest/floppy-dfree macos/tests/engine.sh scripts/package.sh scripts/build-engine.sh scripts/build-app.sh \
	scripts/release-app.sh scripts/release-notes.sh scripts/setup-signing.sh packaging/homebrew/render.sh spike/setup.sh spike/bench.sh spike/data-bench.sh spike/meta-bench.sh spike/ovh-bench.sh spike/meta-access.sh spike/meta-tls.sh \
	spike/juicefs-replica/build.sh spike/juicefs-replica/test.sh \
	spike/drive/entrypoint.sh spike/drive/perdisk-entrypoint.sh app/scripts/render-marks.sh server/docker/db-init.sh server/docker/garage-setup.sh deploy/local/stack.sh deploy/s3/check-disk-bucket.sh

# The development secrets come from Infisical (project in .infisical.yaml, environment dev):
# `infisical login` once, then every target that needs them runs through here.
# A server/.env wins: whoever has no access to Infisical copies server/.env.example and goes
# on as before, and so does anyone when Infisical is down. CI has no Infisical and sets its own.
# Infisical overrides the variables already in the environment: to change one for a single
# run, set it after $(SECRETS) (`$(SECRETS) env NAME=value cmd`) or use a server/.env.
SECRETS := $(if $(or $(wildcard server/.env),$(CI)),,infisical run --silent --env=dev --)
# The example that lists the names of each Infisical environment (make secrets-check env=<env>).
SECRETS_EXAMPLE_dev := server/.env.example
SECRETS_EXAMPLE_prod := deploy/.env.example
# The control plane's Compose stack, interpolated from server/.env when there is one and from
# Infisical when there is not; its containers get the secrets from their environment blocks.
SERVER_COMPOSE := $(SECRETS) docker compose -f server/docker-compose.yml $(if $(wildcard server/.env),--env-file server/.env)
# `uv run` in server/ with the secrets: Infisical, or server/.env when there is one.
SERVER_RUN := $(SECRETS) uv run $(if $(wildcard server/.env),--env-file .env)

.DEFAULT_GOAL := help

help: ## Show the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-15s %s\n", $$1, $$2}'

lint: ## bash -n, shellcheck and the prose language check
	@for f in $(SCRIPTS); do bash -n "$$f" || exit 1; done
	shellcheck $(SCRIPTS)
	python3 scripts/check-prose.py

engine-test: ## The floppy command without a VM (fake limactl), and floppy-activity on a recorded audit log
	python3 macos/tests/activity_test.py && python3 macos/tests/notify_test.py && python3 macos/tests/uplink_test.py
	macos/tests/engine.sh

app-check: ## The menu bar app: typecheck and build, frontend and Rust tests, clippy
	cd app && pnpm install --frozen-lockfile && pnpm build && pnpm test
	cd app && cargo clippy --all-targets -- -D warnings && cargo test

app: ## Floppy.app with the engine inside and the cask's DMG, in dist/app (needs Docker)
	scripts/build-app.sh

web-check: ## The admin web: typecheck, lint and build
	cd web && pnpm install --frozen-lockfile && pnpm typecheck && pnpm lint && pnpm build

server-check: ## The control plane: format, lint, types and tests (needs `make server-test-up`)
	cd server && uv run ruff format --check . && uv run ruff check . && uv run mypy && $(SERVER_RUN) pytest

server-test: ## The control plane's tests alone (needs `make server-test-up`; args="-k name" to pick)
	cd server && $(SERVER_RUN) pytest $(args)

server-up: ## The control plane's full stack with its Garage: migrates, bootstraps, serves on :4507
	@# The dev organization's storage is managed by the local Garage (profile s3): the bootstrap
	@# creates a key through its admin API, so the node must have its layout before the server.
	server/docker/garage-setup.sh --node
	$(SERVER_COMPOSE) --profile s3 up -d --build --wait

server-test-up: ## The stores for the tests (meta-test-* are emptied by the fixtures, meta-test is the real meta service)
	$(SERVER_COMPOSE) --profile test up -d --build db meta-test-1 meta-test-2 meta-test-3 meta-test

server-compose: ## Any docker compose command on the control plane's stack, with the secrets (args="logs -f server")
	@test -n "$(args)" || { echo 'usage: make server-compose args="ps"'; exit 1; }
	$(SERVER_COMPOSE) $(args)

garage-setup: ## A local Garage (S3 and admin API) for the tests: keys into Infisical, or server/.env when there is one
	server/docker/garage-setup.sh

site-check: ## The site: Astro check and build
	cd site && pnpm install --frozen-lockfile && pnpm check && pnpm build

meta-check: ## The meta service: format, lint, types, and its tests in its image
	cd meta && uv run ruff format --check . && uv run ruff check . && uv run mypy
	docker build --target test -t floppy-meta-test meta/ && docker run --rm floppy-meta-test

secrets-check: SECRETS_ENV = $(or $(env),dev)
secrets-check: SECRETS_EXAMPLE = $(SECRETS_EXAMPLE_$(SECRETS_ENV))
secrets-check: ## Compare the example with the secrets in Infisical (env=dev by default)
	@# Required names are the uncommented ones in the example, optional ones are commented
	@# (`# NAME=default`): a required name must be in Infisical, any name there must be in the example.
	@test -n "$(SECRETS_EXAMPLE)" || { echo "secrets-check: no example for env=$(SECRETS_ENV), set SECRETS_EXAMPLE_$(SECRETS_ENV)"; exit 1; }
	@{ sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/required \1/p; s/^#[[:space:]]*\([A-Za-z_][A-Za-z0-9_]*\)=.*/optional \1/p' $(SECRETS_EXAMPLE); \
	   infisical export --silent --env=$(SECRETS_ENV) --format=dotenv | sed -n 's/^\([A-Za-z_][A-Za-z0-9_]*\)=.*/infisical \1/p'; } \
	| awk '{ seen[$$2] = seen[$$2] " " $$1 } \
	  END { bad = 0; for (k in seen) { \
	    if (seen[k] ~ /required/ && seen[k] !~ /infisical/) { print "missing in Infisical: " k; bad = 1 } \
	    else if (seen[k] ~ /infisical/ && seen[k] !~ /required|optional/) { print "not in $(SECRETS_EXAMPLE): " k; bad = 1 } }; \
	    exit bad }' \
	&& echo "secrets-check: $(SECRETS_EXAMPLE) and Infisical ($(SECRETS_ENV)) agree"

check: lint engine-test app-check web-check server-check meta-check site-check ## The full quality pass

.PHONY: help lint engine-test app-check app web-check server-check server-test server-up \
	server-test-up server-compose garage-setup meta-check site-check check secrets-check
