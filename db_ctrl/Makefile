export PYTHONPATH := $(PWD)
export DB_HOST := 127.0.0.1
export DB_PORT := 5432
export DB_USER := postgres
export DB_PASSWORD := postgres
export DB_NAME := hpc_test
PYTHON ?= python3
PYTEST ?= $(PYTHON) -m pytest



export PYTHONPATH := $(PWD)


# ---- FastAPI + Postgres test runner ----
SHELL := /bin/bash

POSTGRES_IMAGE ?= postgres:15-alpine
PG_NAME        ?= hpc-postgres-test
TEST_DB_PORT   ?= 5432

# App expects these envs (storage.get_connection reads them)
export DB_HOST      ?= 127.0.0.1
export DB_PORT      ?= $(TEST_DB_PORT)
export DB_USER      ?= postgres
export DB_PASSWORD  ?= postgres
export DB_NAME      ?= hpc_test

.PHONY: test test-up test-down test-unit test-int coverage \
        test-compose test-compose-up test-compose-down

# --- Raw Docker (no compose) --------------------------------------------------

test-up:
	@echo "▶ Starting Postgres ($(POSTGRES_IMAGE)) on port $(TEST_DB_PORT)…"
	@docker rm -f $(PG_NAME) >/dev/null 2>&1 || true
	@docker run -d --name $(PG_NAME) \
		-e POSTGRES_PASSWORD=$(DB_PASSWORD) \
		-e POSTGRES_DB=$(DB_NAME) \
		-e POSTGRES_USER=$(DB_USER) \
		-p $(TEST_DB_PORT):5432 \
		$(POSTGRES_IMAGE) >/dev/null
	@echo "⏳ Waiting for Postgres to be ready…"
	@for i in $$(seq 1 60); do \
		docker exec $(PG_NAME) pg_isready -U $(DB_USER) >/dev/null 2>&1 && break; \
		sleep 1; \
	done
	@echo "✅ Postgres is ready."

test-down:
	@echo "🧹 Stopping Postgres test container…"
	@docker rm -f $(PG_NAME) >/dev/null 2>&1 || true
	@echo "✅ Done."

test: test-up
	@echo "▶ Running pytest…"
	@set -o pipefail; \
	pytest -q; status=$$?; \
	$(MAKE) -s test-down; \
	exit $$status

test-unit:
	pytest -q tests/unit

test-int:
	pytest -q tests/integration

coverage: test-up
	@set -o pipefail; \
	pytest --maxfail=1 --disable-warnings -q --cov=app --cov-report=term-missing; status=$$?; \
	$(MAKE) -s test-down; \
	exit $$status

# --- docker-compose variant (optional) ---------------------------------------

COMPOSE ?= docker compose
COMPOSE_FILE ?= docker-compose.test.yml

test-compose-up:
	@$(COMPOSE) -f $(COMPOSE_FILE) down --remove-orphans >/dev/null 2>&1 || true
	@$(COMPOSE) -f $(COMPOSE_FILE) up -d db_test
	@echo "⏳ Waiting for Postgres (compose) to be ready…"
	@for i in $$(seq 1 60); do \
		$(COMPOSE) -f $(COMPOSE_FILE) exec -T db_test pg_isready -U $(DB_USER) >/dev/null 2>&1 && break; \
		sleep 1; \
	done
	@echo "✅ Postgres (compose) is ready."

test-compose:
	@$(MAKE) -s test-compose-up
	@echo "▶ Running pytest (compose)…"
	@set -o pipefail; \
	pytest -q; status=$$?; \
	$(MAKE) -s test-compose-down; \
	exit $$status

test-compose-down:
	@$(COMPOSE) -f $(COMPOSE_FILE) down --remove-orphans
