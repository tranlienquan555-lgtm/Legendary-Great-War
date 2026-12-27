# Legendary Great War

**Legendary Great War (Đại Chiến Huyền Thoại)** is a fantasy 2D RPG project inspired by side-scrolling hero battle games.

## Current Prototype — Version 0.17.0
- Responsive fantasy-themed home screen.
- Offline Campaign mode with five regions and 25 sequential stages.
- Five region bosses, stage unlocks, replay rewards, and local campaign progress.
- Five distinct campaign battlefield atmospheres, 25 unique enemy visual identities, and larger elite boss auras.
- Eight original offline SVG hero illustrations with distinct silhouettes, armor, weapons, and elemental effects; the existing Ignar full-body artwork remains in use.
- Twenty-five distinct illustrated Campaign enemy sprites, including enhanced elite crests and scale for all five region bosses.
- The same hero artwork is reused in the collection, home feature fallbacks, and combat units; Arena and Tower retain safe generic enemy artwork fallbacks.
- Campaign battles reuse the existing battle controls, skills, support ally, and auto-battle system.
- Eight initial heroes: Ignar, Voltar, Frostia, Morthex, Aegiron, Sylvara, Drakmor, and Lumiera.
- Hero collection, inspection, and selection.
- Horizontal boss battle lane with forward and backward movement.
- Manual basic attacks, defensive stance, and optional auto-battle mode.
- Four elemental skills per hero with energy costs and cooldowns.
- Desktop keyboard controls: A/D or arrow keys to move, J/Space to attack, Q/W/E/R for skills, K to guard, F for support, 1–4 for battle items, and T to toggle auto-battle.
- Temporary support ally that boosts several attacks.
- Browser-generated sound effects with a mute/unmute control.
- Floating damage numbers, critical-hit feedback, healing and shield indicators.
- Ignar-only hybrid CSS combat animations: idle, basic attack, four distinct skills, hurt, guard, death, and victory.
- Phượng Hoàng Nộ features a phoenix-shaped fire apparition and light camera shake; sprite-sheet animation is deferred.
- Per-hero experience, leveling, and equipment progression.
- Five upgradeable equipment slots (weapon, armor, rune, charm, boots); equipment bonuses affect combat stats.
- Hero summoning with published S/SS/SSS/UR rates, single and discounted ten-pulls, SSS+/UR pity guarantees, duplicate-to-gold and hero-specific shard rewards, reveal effects, and the latest 30 saved results.
- Five daily quests and fourteen permanent achievements with one-time gold/gem rewards and local-date daily resets.
- Endless Tower mode with sequential floor unlocks, boss milestones every ten floors, scaling enemies, and first-clear rewards.
- Per-hero skill mastery: four independently upgradeable skills, Levels 1–5, improved multipliers, and reduced cooldowns.
- Hero Awakening: 1★–5★ progression, hero-specific shards from duplicate summons, and +5% stats per star.
- Offline gold shop with four battle consumables: healing, energy, attack, and defense items.
- Save backup and restore: download a versioned JSON backup, validate and preview imports, and roll back to a one-step pre-import safety snapshot.
- One-time Hero Evolution after 5★, consuming 50 hero shards and 2,000 gold for +15% final stats.
- Five equipment slots per hero: Weapon, Armor, Rune, Charm, and Boots, each upgradeable to Level 10.
- Victory loot drops: normal encounters and bosses can award consumables that respect inventory stack limits.
- Local browser save, including hero levels, skill levels, stars, hero-specific shards, five equipment slots, consumable inventory, battle loot, save backups, and sound preferences.

## Planned Features
- Sprite-sheet / frame-by-frame character animation for Ignar and dedicated animations for the remaining heroes.
- Fully illustrated region backgrounds, hand-drawn enemy sprites, and frame-by-frame boss animations.
- Equipment rarity tiers and equipment loot drops.
- More polished visual and audio assets.
- Online accounts, cloud saves, PvP, guilds, world chat, leaderboards, and admin tools in a later phase.

## Run the Game
This is a static HTML/CSS/JavaScript project. Open `index.html` through a local web server or publish the repository with GitHub Pages. No production build step is required.

## Run Tests
Install Node.js 20 or newer, then run `npm test` from the repository root. The campaign progression, save migration, rewards, encounter scaling, combat animation state transitions, summon rates/pity/duplicate rules, quest/achievement progress and claims, endless tower scaling/rewards/progression, and skill mastery formulas/upgrades, hero shard rewards, star awakening costs/stat multipliers, shop purchases, inventory consumption, and battle item effects, evolution requirements, resource deductions, stat multipliers, and five-slot gear costs/bonuses, deterministic loot drops, and inventory-cap handling are covered by Node's built-in test runner.

## Development Roadmap
- **Version B — Core game:** complete the offline 2D RPG experience.
- **Version C — Online game:** add accounts, server-side data, PvP, guilds, chat, world boss, and leaderboards.

## Current Status
In development. Campaign progress, summon pity/history, daily quest progress, permanent achievement claims, endless tower progress, per-hero skill levels, hero stars, hero-specific shards, consumable inventory, hero evolution state, five equipment levels, and player data are saved locally in the same browser profile. Summoning is offline-only and uses gems already earned in-game; there are no real-money purchases. Ignar currently has a dedicated character artwork asset. Other heroes currently use original vector illustrations; dedicated painted character assets and frame-by-frame animations remain planned. Save data is stored locally in the player's browser; it is not yet synchronized between devices.
