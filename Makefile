.PHONY: default dev build preview sync format format-check lint clean deploy deploy-ci deploy-preview delete-preview d-p install check help test-env release-notes i c f guard-%
.DELETE_ON_ERROR:

MAKEFLAGS += --warn-undefined-variables
.DEFAULT_GOAL := dev

PROJECT_NAME ?= $(shell node -e "console.log(require('./package.json').name)")
PROJECT_VERSION ?= $(shell node -e "console.log(require('./package.json').version)")
BUILD_TIME := $(shell date -u '+%Y-%m-%d_%H:%M:%S_UTC')

VERBOSE ?= true
MODE ?= production
CHANGELOG_FILE ?= src/data/blog/portfolio-changelog-2027.md
RELEASE_NOTES_FILE ?= .release-notes.md
RELEASE_VERSION ?=
PREVIEW_NAME ?=
PREVIEW_RESULT_FILE ?=
DIST_DIR := dist
NODE_MODULES := node_modules
BUILD_ARTIFACTS := $(DIST_DIR) $(NODE_MODULES) .astro public/pagefind

.PRECIOUS: $(DIST_DIR)/.build-timestamp $(NODE_MODULES)/.install-timestamp

i: install
c: check
f: format

RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
NC := \033[0m

ifeq ($(VERBOSE),true)
	Q :=
	SAY := @echo -e
else
	Q := @
	SAY := @echo -e
endif

ifeq ($(OS),Windows_NT)
	NPROCS := $(NUMBER_OF_PROCESSORS)
else ifeq ($(shell uname -s),Darwin)
	NPROCS := $(shell sysctl -n hw.physicalcpu)
else
	NPROCS := $(shell nproc)
endif

help:
	$(SAY) "$(BLUE)Available targets for $(PROJECT_NAME) v$(PROJECT_VERSION):$(NC)"
	$(Q)grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}'

# -----------------------
# Development
# -----------------------
install: $(NODE_MODULES)/.install-timestamp

$(NODE_MODULES)/.install-timestamp: package.json pnpm-lock.yaml
	$(SAY) "$(YELLOW)Installing dependencies...$(NC)"
	$(Q)pnpm install --frozen-lockfile
	$(Q)touch $@

dev: $(NODE_MODULES)/.install-timestamp ## Run dev server (pnpm dev)
	$(SAY) "$(GREEN)Starting dev server...$(NC)"
	$(Q)pnpm run dev

# -----------------------
# Build
# -----------------------
build: $(DIST_DIR)/.build-timestamp ## Build production (pnpm build)

$(DIST_DIR)/.build-timestamp: $(NODE_MODULES)/.install-timestamp $(shell find src -type f 2>/dev/null)
	$(SAY) "$(BLUE)Building $(PROJECT_NAME) ($(MODE))...$(NC)"
	$(Q)pnpm exec astro check && pnpm exec astro build --mode $(MODE)
	$(Q)touch $@
	$(SAY) "$(GREEN) Build completed at $(BUILD_TIME)$(NC)"

preview: $(DIST_DIR)/.build-timestamp ## Preview build (pnpm preview)
	$(SAY) "$(BLUE)Starting preview...$(NC)"
	$(Q)pnpm run preview

deploy: guard-production clean install format-check ## Deploy (pnpm deploy)
	$(SAY) "$(GREEN)Deploying $(PROJECT_NAME)...$(NC)"
	$(Q)$(MAKE) build MODE=production
	$(Q)pnpm exec cf deploy --prebuilt --mode production

deploy-ci: ## Deploy prebuilt Worker in CI (no clean)
	$(SAY) "$(GREEN)Deploying $(PROJECT_NAME) ($(MODE))...$(NC)"
	$(Q)pnpm exec cf deploy --prebuilt --mode $(MODE)

deploy-preview: ## Deploy Cloudflare Worker Preview (requires PREVIEW_NAME)
	$(Q)if [ -z "$(PREVIEW_NAME)" ]; then \
		echo "$(RED)Error: PREVIEW_NAME is required$(NC)"; \
		exit 1; \
	fi
	$(SAY) "$(YELLOW)Deploying preview $(PREVIEW_NAME)...$(NC)"
	$(Q)if [ -n "$(PREVIEW_RESULT_FILE)" ]; then \
		pnpm exec cf previews deploy --preview-name "$(PREVIEW_NAME)" --mode preview | tee "$(PREVIEW_RESULT_FILE)"; \
	else \
		pnpm exec cf previews deploy --preview-name "$(PREVIEW_NAME)" --mode preview; \
	fi

delete-preview: ## Delete Cloudflare Worker Preview (requires PREVIEW_NAME)
	$(Q)if [ -z "$(PREVIEW_NAME)" ]; then \
		echo "$(RED)Error: PREVIEW_NAME is required$(NC)"; \
		exit 1; \
	fi
	$(SAY) "$(YELLOW)Deleting preview $(PREVIEW_NAME)...$(NC)"
	$(Q)pnpm exec cf previews delete "$(PREVIEW_NAME)" --worker nuus-portfolio-preview --force

d-p: $(NODE_MODULES)/.install-timestamp ## Deploy preview branch worker
	$(SAY) "$(YELLOW)Deploying preview...$(NC)"
	$(Q)$(MAKE) build MODE=preview
	$(Q)pnpm exec cf deploy --prebuilt --mode preview

release-notes: ## Parse latest (or RELEASE_VERSION) changelog entry
	$(Q)node .github/scripts/parse-changelog.mjs --file "$(CHANGELOG_FILE)" --out "$(RELEASE_NOTES_FILE)" $(if $(RELEASE_VERSION),--version "$(RELEASE_VERSION)",) --check-package

# -----------------------
# Code Quality
# -----------------------
sync: ## Sync types (pnpm sync)
	$(Q)pnpm run sync

format: ## Format code (pnpm format)
	$(SAY) "$(BLUE)Formatting code...$(NC)"
	$(Q)pnpm run format

format-check: ## Check format (pnpm format:check)
	$(SAY) "$(BLUE)Checking format...$(NC)"
	$(Q)pnpm run format:check

lint: ## Lint code (pnpm lint)
	$(SAY) "$(BLUE)Linting code...$(NC)"
	$(Q)pnpm run lint

check: lint ## Run lint and format-check in parallel
	$(SAY) "$(BLUE)Running checks in parallel ($(NPROCS) threads)...$(NC)"
	$(Q)$(MAKE) -j$(NPROCS) format-check
	$(SAY) "$(GREEN) All checks passed$(NC)"

# -----------------------
# Utilities
# -----------------------
clean: ## Clean artifacts
	$(SAY) "$(RED)Cleaning...$(NC)"
	$(Q)rm -rf $(BUILD_ARTIFACTS)

guard-%: ## Guard target for environment variables (e.g., guard-production)
	$(Q)if [ "$($(*))" != "true" ]; then \
		echo "$(RED)Error: This target requires $*=true$(NC)"; \
		exit 1; \
	fi
