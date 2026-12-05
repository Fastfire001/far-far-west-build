// Minimum level and prestiges needed by a carrier for its upgrades and jokers (see docs/build-planner.md, "Rules").
// Only what levels cannot give is bought at the prestige shop; a carrier that needs a prestige needs the max level.
import { jokerSlotsUsed, upgradePointsUsed, type Loadout } from './build'
import { jokerById, type Joker } from './gameData'
import { RULES } from './rules'

export interface UniqueRequirement {
  joker: string
  level: number
}

export interface Requirements {
  /** Level to reach: the max level as soon as a prestige is needed. */
  level: number
  prestiges: number
  upgradePoints: { used: number; bought: number; level: number }
  jokerSlots: { used: number; bought: number; level: number }
  /** Unique jokers and the carrier level that unlocks them. */
  uniqueJokers: UniqueRequirement[]
}

/** Level of the challenge unlocking a Unique joker (challengeLvl40ItemBow, challengeLevel35ItemShotgun → 40, 35). */
export function uniqueUnlockLevel(joker: Joker): number | null {
  if (joker.rarity !== 'Unique' || !joker.unlocked_by) return null
  const match = /^challenge(?:Lvl|Level)(\d+)Item/.exec(joker.unlocked_by)
  return match ? Number(match[1]) : null
}

export function requirements(loadout: Loadout): Requirements {
  const pointsUsed = upgradePointsUsed(loadout)
  const pointsBought = clamp(pointsUsed - RULES.baseUpgradePoints.value, 0, RULES.prestigeUpgradePoint.value.max)
  // The base upgrade slots need no level: only the bought ones do, through the prestiges.
  const pointsLevel = 1

  const slotLevels = RULES.jokerSlotLevels.value
  const slotsUsed = jokerSlotsUsed(loadout)
  const slotsBought = clamp(slotsUsed - slotLevels.length, 0, RULES.prestigeJokerSlot.value.max)
  const slotsFromLevels = Math.min(slotsUsed - slotsBought, slotLevels.length)
  const slotsLevel = slotsFromLevels > 0 ? slotLevels[slotsFromLevels - 1] : 1

  const uniqueJokers = Object.keys(loadout.jokers).flatMap((id) => {
    const joker = jokerById.get(id)
    const level = joker && uniqueUnlockLevel(joker)
    return level ? [{ joker: id, level }] : []
  })

  // Prestige tokens add up from one prestige to the next: 2 bought points cost 4 of the 5 tokens of a prestige,
  // and the token left is used by the next purchase.
  const tokens = slotsBought * RULES.prestigeJokerSlot.value.cost + pointsBought * RULES.prestigeUpgradePoint.value.cost
  const prestiges = Math.ceil(tokens / RULES.tokensPerPrestige.value)

  const maxLevel = RULES.maxLevel.value
  const level = prestiges > 0 ? maxLevel : Math.max(pointsLevel, slotsLevel, ...uniqueJokers.map((u) => u.level))

  return {
    level: Math.min(level, maxLevel),
    prestiges,
    upgradePoints: { used: pointsUsed, bought: pointsBought, level: pointsLevel },
    jokerSlots: { used: slotsUsed, bought: slotsBought, level: slotsLevel },
    uniqueJokers,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
