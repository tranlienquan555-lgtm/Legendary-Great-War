import { CAMPAIGN_REGIONS, CAMPAIGN_STAGES } from "./campaign.js";

export const REGION_BATTLE_VISUALS = Object.freeze({
  r1: Object.freeze({ theme: "wasteland", backdropClass: "battlefield-wasteland" }),
  r2: Object.freeze({ theme: "forest", backdropClass: "battlefield-forest" }),
  r3: Object.freeze({ theme: "desert", backdropClass: "battlefield-desert" }),
  r4: Object.freeze({ theme: "ice", backdropClass: "battlefield-ice" }),
  r5: Object.freeze({ theme: "abyss", backdropClass: "battlefield-abyss" })
});

const enemyDefinitions = Object.freeze({
  "r1-s1": ["🐺", "enemy-wasteland-wolf"],
  "r1-s2": ["🏴‍☠️", "enemy-ruin-raider"],
  "r1-s3": ["⚔️", "enemy-fallen-warrior"],
  "r1-s4": ["🛡️", "enemy-void-sentinel"],
  "r1-s5": ["👾", "boss-void-beast"],
  "r2-s1": ["🕷️", "enemy-ancient-spider"],
  "r2-s2": ["🧝", "enemy-root-goblin"],
  "r2-s3": ["🏹", "enemy-leaf-stalker"],
  "r2-s4": ["🦌", "enemy-rotted-spirit"],
  "r2-s5": ["🌳", "boss-dark-ancient-tree"],
  "r3-s1": ["🦂", "enemy-red-scorpion"],
  "r3-s2": ["🥷", "enemy-sand-warrior"],
  "r3-s3": ["🦎", "enemy-lava-lizard"],
  "r3-s4": ["🐎", "enemy-dune-knight"],
  "r3-s5": ["🔥", "boss-flame-sand-king"],
  "r4-s1": ["🐺‍❄️", "enemy-snow-wolf"],
  "r4-s2": ["🎯", "enemy-frost-archer"],
  "r4-s3": ["💎", "enemy-crystal-knight"],
  "r4-s4": ["🧊", "enemy-ice-giant"],
  "r4-s5": ["🐉", "boss-ancient-frost-dragon"],
  "r5-s1": ["👻", "enemy-shadow-demon"],
  "r5-s2": ["🚪", "enemy-gatekeeper"],
  "r5-s3": ["🧙", "enemy-dark-cultist"],
  "r5-s4": ["🗡️", "enemy-abyss-executioner"],
  "r5-s5": ["👑", "boss-dark-emperor"]
});

export function getBattleVisual(stageId) {
  if (typeof stageId !== "string") return null;
  const stage = CAMPAIGN_STAGES.find((item) => item.id === stageId);
  if (!stage) return null;
  const region = CAMPAIGN_REGIONS.find((item) => item.id === stage.regionId);
  const regionVisual = REGION_BATTLE_VISUALS[stage.regionId];
  const enemy = enemyDefinitions[stageId];
  if (!region || !regionVisual || !enemy) return null;
  return {
    theme: regionVisual.theme,
    backdropClass: regionVisual.backdropClass,
    enemyIcon: enemy[0],
    enemyClass: enemy[1],
    isBoss: stage.isBoss,
    tier: stage.isBoss ? "boss" : "normal",
    ariaLabel: stage.enemyName
  };
}
