# Baseline UI smoke (FGEN-002.03)

Historical evidence: [report](../reports/FGEN-002.03_UI_Regression_Report.md).
These scripts are optional standalone browser tests, not CI and not dependent on a production account.

Build and start the local preview from the repository root. Copy these scripts to an external QA directory and install Playwright there (or set PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE_PATH); run node smoke.cjs and node recheck.cjs against the preview. FGEN_URL defaults to http://127.0.0.1:4173. Use disposable synthetic data only. Results and screenshots go to FGEN_EVIDENCE_DIR or the script folder. The original screenshot archive stays in ChatGPT Project FGEN, not Git. The scripts capture the historical pre-refactor UI; expected labels may change intentionally in subsequent tasks.
The clan-defaults-smoke.cjs script covers FGEN-006.01 synthetic A/B and demo defaults.
