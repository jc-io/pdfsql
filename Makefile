SHELL = /usr/bin/env bash -o pipefail

default: help

.PHONY: help
help:
	# Usage:
	@sed -n '/^\([a-z][^:]*\).*/s//    make \1/p' $(MAKEFILE_LIST)

.PHONY: ocr/install
ocr/install:
	cd Mineru; \
	python3 -m venv env; \
	source env/bin/activate; \
	pip install --upgrade pip; \
	pip install uv; \
	uv pip install -U "mineru[core]";
