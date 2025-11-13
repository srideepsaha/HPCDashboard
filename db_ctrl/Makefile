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

test-up-int:
	TEST_DB_PORT=54329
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

test-unit: test-up
	@echo "▶ Running pytest…"
	@set -o pipefail; \
	pytest -q tests/unit; status=$$?; \
	$(MAKE) -s test-down; \
	exit $$status

test-int: test-up-int
	@echo "▶ Running pytest…"
	@set -o pipefail; \
	pytest -q tests/integration; status=$$?; \
	$(MAKE) -s test-down; \
	exit $$status
