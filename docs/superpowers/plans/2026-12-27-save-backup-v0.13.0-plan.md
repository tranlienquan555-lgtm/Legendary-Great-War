# Save Backup & Restore v0.13.0 — Implementation Plan

**Branch:** `feature/save-backup-v0.13.0`  
**Approach:** TDD, small pure module, thin browser integration.

## 1. Backup format and tests
- Add `tests/saveBackup.test.js` first.
- Cover envelope creation, round-trip parsing, malformed JSON, wrong format/version, invalid dates, missing payload, malformed core fields, malformed known optional sections, file size limit, and unknown-field preservation.
- Run CI and confirm expected RED because the module is not yet present.

## 2. Pure backup module
- Add `src/saveBackup.js` with constants and pure helpers:
  - `createSaveBackup(saveData, metadata)`
  - `validateSaveBackup(value, options)`
  - `parseSaveBackupText(text, options)`
  - `getBackupPreview(backup)`
- Return structured success/error results; never mutate input.
- Run tests to GREEN.

## 3. Browser integration
- Import the backup helpers into `src/main.js`.
- Add a Lưu trữ navigation view with export, file selection, preview, explicit import, safety-restore, and local-only warning.
- Export through Blob/object URL and a temporary download link.
- Import only after confirmation; snapshot current raw save first, then migrate and normalize all current subsystems, including shop inventory and hero evolution, then write primary localStorage and reload.
- If snapshot creation fails, abort. If primary write fails, keep the original primary data untouched.
- Add accessible labels and responsive styles.

## 4. Documentation and checks
- Update version labels and README to v0.13.0.
- Document backup format, local-only behavior, and safe restore.
- Extend CI syntax checks to `src/saveBackup.js`.
- Run all tests and inspect the final diff/PR.

## 5. Review checklist
- No changes to combat or game balance.
- Existing localStorage key remains unchanged.
- Current save is never overwritten before safety snapshot succeeds.
- Imported JSON is never evaluated or executed.
- Preview is read-only.
- Unsupported future backup versions fail safely.
- Automated tests pass; report browser verification separately (do not claim it was done unless actually performed).
