# Save Backup & Restore — Design Specification

**Project:** Legendary Great War  
**Target:** v0.14.0  
**Status:** Approved for implementation under the user's standing delegation.

## Goal
Let an offline player export a portable JSON backup, inspect and validate a backup before importing it, and recover the immediately previous save if an import needs to be rolled back. Protect existing local progress without changing combat or progression rules.

## Current system
- The complete player save is stored in localStorage under `legendary-great-war-save-v1`.
- The save includes currencies, owned/selected heroes, heroProgress (level, XP, equipment, stars, skill levels, evolution), Campaign, summoning pity/history, quests/achievements, tower progress, hero shards, shop inventory, and sound preference.
- Existing migration/normalization functions live in campaign.js, summoning.js, quests.js, tower.js, and heroAwakening.js.
- Saves are browser-profile-local and are not synced between devices.

## User experience
Add a **Lưu trữ** page reachable from the main navigation:
1. **Xuất bản sao lưu:** download a JSON file containing a versioned envelope and the full save.
2. **Nhập bản sao lưu:** select a JSON file, parse it, validate its format/version/core fields, and show a preview (export date, player level, currencies, owned hero count, and data sections).
3. Only after explicit browser confirmation, save the current raw local save as a one-step safety snapshot, normalize/migrate the imported save, write it to the primary storage key, and reload the game.
4. **Khôi phục trước khi nhập:** if a safety snapshot exists, allow swapping back to it. Before doing so, preserve the current save as the next safety snapshot, so rollback remains reversible.
5. Display a clear warning that importing replaces the current local progress and that backups should be kept in a safe place.

## Backup file contract
Envelope:
- `format`: `legendary-great-war-save`
- `backupVersion`: integer, initially 1
- `gameVersion`: string
- `exportedAt`: ISO-8601 string
- `saveData`: complete save object

Validation:
- Reject malformed JSON, arrays/null, unknown format, unsupported backup versions, invalid timestamps, missing saveData, oversized files (2 MiB), or invalid core save fields.
- Core fields must include non-negative safe integer `level`, `gold`, `gems`, `totalWins`; a string-array `ownedHeroes`; a string `selectedHero`; object `heroProgress`; boolean `soundEnabled`.
- Validate known optional sections when present: campaign, summoning, quests, tower, heroShards, and inventory. They must be plain objects. Do not silently accept malformed optional sections.
- Unknown additional save fields are retained to allow forward-compatible data preservation.
- Never execute imported content; treat it strictly as JSON data.

## Restore safety
- Use a dedicated localStorage key for the one-step pre-import snapshot.
- If the snapshot cannot be written, abort import without touching the primary save.
- If primary save write fails, retain the previous primary save and report failure.
- Restore follows the same validation and migration path as import.
- Import/restore only runs after user confirmation. No automatic import on file selection.
- Never upload backups to a server or external service.

## Normalization
- Reuse the current `migrateSaveData` and each existing subsystem normalizer after validation.
- Preserve all known progression fields and unknown fields.
- Keep the current save key unchanged; this is an additive feature, not a storage migration.

## Non-goals
- No cloud sync, accounts, encryption/password prompts, automatic scheduled backups, or server uploads.
- No changes to battle, rewards, summoning rates, hero stats, or progression balance.

## Acceptance criteria
- Export produces a valid downloadable JSON backup containing the entire save.
- Round-trip parse/validate returns the exact save payload.
- Invalid, malformed, unsupported, or oversized files are rejected with useful errors.
- Legacy backups without newer optional sections can be migrated using current defaults.
- Import preview does not mutate current save.
- Import writes a safety snapshot before replacing current save.
- Failed snapshot/write operations do not destroy the current save.
- Safety restore is reversible and validates its content.
- Existing save migration, Campaign, Arena, summoning, quests, tower, skill mastery, and awakening tests remain green.
- UI works responsively and clearly communicates local-only storage.
