import type { SpellEn } from "../types/spells";

// Texto original en inglés de los conjuros del Manual del Jugador 2024 que no están en el SRD 5.2 (data/spellsPhb.ts),
// y el de Látigo de espinas (spells.ts). Transcrito del libro y corregido a mano. Se carga aparte, junto a spellsEn.ts.

const INVOKED = "The creature is an ally to you and your allies. In combat, the creature shares your Initiative count, but it takes its turn immediately after yours. It obeys your verbal commands (no action required by you). If you don't issue any, it takes the Dodge action and uses its movement to avoid danger.";
const SPIRIT_LEVEL = "Use the spell slot's level for the spell's level in the stat block.";
const abilities = (str: string, dex: string, con: string, int: string, wis: string, cha: string) =>
  `| STR | DEX | CON | INT | WIS | CHA |\n| ${str} | ${dex} | ${con} | ${int} | ${wis} | ${cha} |`;

export const PHB_SPELLS_EN: Record<string, SpellEn> = {
  "latigo-espinas": { name: "Thorn Whip", school: "Transmutation", time: "Action", range: "30 feet", components: "V, S, M (the stem of a thorny plant)", duration: "Instantaneous",
    text: "You create a vine-like whip covered in thorns that lashes out at your command toward a creature in range. Make a melee spell attack against the target. On a hit, the target takes 1d6 Piercing damage, and if it is Large or smaller, you can pull it up to 10 feet closer to you.",
    higher: "The damage increases by 1d6 when you reach levels 5 (2d6), 11 (3d6), and 17 (4d6)." },
  "proteccion-contra-armas": { name: "Blade Ward", school: "Abjuration", time: "Action", range: "Self", components: "V, S", duration: "1 minute",
    text: "Whenever a creature makes an attack roll against you before the spell ends, the attacker subtracts 1d4 from the attack roll." },
  "amistad": { name: "Friends", school: "Enchantment", time: "Action", range: "10 feet", components: "S, M (some makeup)", duration: "1 minute",
    text: "You magically emanate a sense of friendship toward one creature you can see within range. The target must succeed on a Wisdom saving throw or have the Charmed condition for the duration. The target succeeds automatically if it isn't a Humanoid, if you're fighting it, or if you have cast this spell on it within the past 24 hours.\n\nThe spell ends early if the target takes damage or if you make an attack roll, deal damage, or force anyone to make a saving throw. When the spell ends, the target knows it was Charmed by you." },
  "astilla-mental": { name: "Mind Sliver", school: "Enchantment", time: "Action", range: "60 feet", components: "V", duration: "1 round",
    text: "You try to temporarily sliver the mind of one creature you can see within range. The target must succeed on an Intelligence saving throw or take 1d6 Psychic damage and subtract 1d4 from the next saving throw it makes before the end of your next turn.",
    higher: "The damage increases by 1d6 when you reach levels 5 (2d6), 11 (3d6), and 17 (4d6)." },
  "palmada-atronadora": { name: "Thunderclap", school: "Evocation", time: "Action", range: "Self", components: "S", duration: "Instantaneous",
    text: "Each creature in a 5-foot Emanation originating from you must succeed on a Constitution saving throw or take 1d6 Thunder damage. The spell's thunderous sound can be heard up to 100 feet away.",
    higher: "The damage increases by 1d6 when you reach levels 5 (2d6), 11 (3d6), and 17 (4d6)." },
  "doblar-por-los-muertos": { name: "Toll the Dead", school: "Necromancy", time: "Action", range: "60 feet", components: "V, S", duration: "Instantaneous",
    text: "You point at one creature you can see within range, and the single chime of a dolorous bell is audible within 10 feet of the target. The target must succeed on a Wisdom saving throw or take 1d8 Necrotic damage. If the target is missing any of its Hit Points, it instead takes 1d12 Necrotic damage.",
    higher: "The damage increases by one die when you reach levels 5 (2d8 or 2d12), 11 (3d8 or 3d12), and 17 (4d8 or 4d12)." },
  "palabra-radiante": { name: "Word of Radiance", school: "Evocation", time: "Action", range: "Self", components: "V, M (a sunburst token)", duration: "Instantaneous",
    text: "Burning radiance erupts from you in a 5-foot Emanation. Each creature of your choice that you can see in it must succeed on a Constitution saving throw or take 1d6 Radiant damage.",
    higher: "The damage increases by 1d6 when you reach levels 5 (2d6), 11 (3d6), and 17 (4d6)." },

  "armadura-de-agathys": { name: "Armor of Agathys", school: "Abjuration", time: "Bonus Action", range: "Self", components: "V, S, M (a shard of blue glass)", duration: "1 hour",
    text: "Protective magical frost surrounds you. You gain 5 Temporary Hit Points. If a creature hits you with a melee attack roll before the spell ends, the creature takes 5 Cold damage. The spell ends early if you have no Temporary Hit Points.",
    higher: "The Temporary Hit Points and the Cold damage both increase by 5 for each spell slot level above 1." },
  "brazos-de-hadar": { name: "Arms of Hadar", school: "Conjuration", time: "Action", range: "Self", components: "V, S", duration: "Instantaneous",
    text: "Invoking Hadar, you cause tendrils to erupt from yourself. Each creature in a 10-foot Emanation originating from you makes a Strength saving throw. On a failed save, a target takes 2d6 Necrotic damage and can't take Reactions until the start of its next turn. On a successful save, a target takes half as much damage only.",
    higher: "The damage increases by 1d6 for each spell slot level above 1." },
  "duelo-obligado": { name: "Compelled Duel", school: "Enchantment", time: "Bonus Action", range: "30 feet", components: "V", duration: "1 minute",
    text: "You try to compel a creature into a duel. One creature that you can see within range makes a Wisdom saving throw. On a failed save, the target has Disadvantage on attack rolls against creatures other than you, and it can't willingly move to a space that is more than 30 feet away from you.\n\nThe spell ends if you make an attack roll against a creature other than the target, if you cast a spell on an enemy other than the target, if an ally of yours damages the target, or if you end your turn more than 30 feet away from the target." },
  "lluvia-de-espinas": { name: "Hail of Thorns", school: "Conjuration", time: "Bonus Action, which you take immediately after hitting a creature with a Ranged weapon", range: "Self", components: "V", duration: "Instantaneous",
    text: "As you hit the creature, this spell creates a rain of thorns that sprouts from your Ranged weapon or ammunition. The target of the attack and each creature within 5 feet of it make a Dexterity saving throw, taking 1d10 Piercing damage on a failed save or half as much damage on a successful one.",
    higher: "The damage increases by 1d10 for each spell slot level above 1." },
  "castigo-atronador": { name: "Thunderous Smite", school: "Evocation", time: "Bonus Action, which you take immediately after hitting a target with a Melee weapon or an Unarmed Strike", range: "Self", components: "V", duration: "Instantaneous",
    text: "Your strike rings with thunder that is audible within 300 feet of you, and the target takes an extra 2d6 Thunder damage from the attack. Additionally, if the target is a creature, it must succeed on a Strength saving throw or be pushed 10 feet away from you and have the Prone condition.",
    higher: "The damage increases by 1d6 for each spell slot level above 1." },
  "rayo-de-bruja": { name: "Witch Bolt", school: "Evocation", time: "Action", range: "60 feet", components: "V, S, M (a twig struck by lightning)", duration: "1 minute",
    text: "A beam of crackling energy lances toward a creature within range, forming a sustained arc of lightning between you and the target. Make a ranged spell attack against it. On a hit, the target takes 2d12 Lightning damage.\n\nOn each of your subsequent turns, you can take a Bonus Action to deal 1d12 Lightning damage to the target automatically, even if the first attack missed.\n\nThe spell ends if the target is ever outside the spell's range or if it has Total Cover from you.",
    higher: "The initial damage increases by 1d12 for each spell slot level above 1." },
  "castigo-iracundo": { name: "Wrathful Smite", school: "Necromancy", time: "Bonus Action, which you take immediately after hitting a creature with a Melee weapon or an Unarmed Strike", range: "Self", components: "V", duration: "1 minute",
    text: "The target takes an extra 1d6 Necrotic damage from the attack, and it must succeed on a Wisdom saving throw or have the Frightened condition until the spell ends. At the end of each of its turns, the Frightened target repeats the save, ending the spell on itself on a success.",
    higher: "The damage increases by 1d6 for each spell slot level above 1." },

  "vigor-arcano": { name: "Arcane Vigor", school: "Abjuration", time: "Bonus Action", range: "Self", components: "V, S", duration: "Instantaneous",
    text: "You tap into your life force to heal yourself. Roll one or two of your unexpended Hit Point Dice, and regain a number of Hit Points equal to the roll's total plus your spellcasting ability modifier. Those dice are then expended.",
    higher: "The number of unexpended Hit Dice you can roll increases by one for each spell slot level above 2." },
  "sentidos-de-bestia": { name: "Beast Sense", school: "Divination", time: "Action", range: "Touch", components: "S", duration: "1 hour",
    text: "You touch a willing Beast. For the duration, you can perceive through the Beast's senses as well as your own. When perceiving through the Beast's senses, you benefit from any special senses it has." },
  "nube-de-dagas": { name: "Cloud of Daggers", school: "Conjuration", time: "Action", range: "60 feet", components: "V, S, M (a sliver of glass)", duration: "1 minute",
    text: "You conjure spinning daggers in a 5-foot Cube centered on a point within range. Each creature in that area takes 4d4 Slashing damage. A creature also takes this damage if it enters the Cube or ends its turn there or if the Cube moves into its space. A creature takes this damage only once per turn.\n\nOn your later turns, you can take a Magic action to teleport the Cube up to 30 feet.",
    higher: "The damage increases by 2d4 for each spell slot level above 2." },
  "cordon-de-flechas": { name: "Cordon of Arrows", school: "Transmutation", time: "Action", range: "Touch", components: "V, S, M (an ornamental braid)", duration: "8 hours",
    text: "You touch up to four nonmagical Arrows or Bolts and plant them in the ground in your space. Until the spell ends, the ammunition can't be physically uprooted, and whenever a creature other than you enters a space within 30 feet of the ammunition for the first time on a turn or ends its turn there, one piece of ammunition flies up to strike it. The creature must succeed on a Dexterity saving throw or take 2d4 Piercing damage. The piece of ammunition is then destroyed. The spell ends when none of the ammunition remains planted in the ground.\n\nWhen you cast this spell, you can designate any creatures you choose, and the spell ignores them.",
    higher: "The amount of ammunition that can be affected increases by two for each spell slot level above 2." },
  "corona-de-locura": { name: "Crown of Madness", school: "Enchantment", time: "Action", range: "120 feet", components: "V, S", duration: "1 minute",
    text: "One creature that you can see within range must succeed on a Wisdom saving throw or have the Charmed condition for the duration. The creature succeeds automatically if it isn't Humanoid.\n\nA spectral crown appears on the Charmed target's head, and it must use its action before moving on each of its turns to make a melee attack against a creature other than itself that you mentally choose. The target can act normally on its turn if you choose no creature or if no creature is within its reach. The target repeats the save at the end of each of its turns, ending the spell on itself on a success.\n\nOn your later turns, you must take the Magic action to maintain control of the target, or the spell ends." },
  "invocar-bestia": { name: "Summon Beast", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (a feather, tuft of fur, and fish tail inside a gilded acorn worth 200+ GP)", duration: "1 hour",
    text: `You call forth a bestial spirit. It manifests in an unoccupied space that you can see within range and uses the Bestial Spirit stat block. When you cast the spell, choose an environment: Air, Land, or Water. The creature resembles an animal of your choice that is native to the chosen environment, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Bestial Spirit**

*Small Beast, Neutral*

- **AC** 11 + the spell's level
- **HP** 20 (Air only) or 30 (Land and Water only) + 5 for each spell level above 2
- **Speed** 30 ft.; Climb 30 ft. (Land only); Fly 60 ft. (Air only); Swim 30 ft. (Water only)

${abilities("18 (+4)", "11 (+0)", "16 (+3)", "4 (−3)", "14 (+2)", "5 (−3)")}

- **Senses** Darkvision 60 ft., Passive Perception 12
- **Languages** understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Flyby (Air Only).** The spirit doesn't provoke Opportunity Attacks when it flies out of an enemy's reach.

**Pack Tactics (Land and Water Only).** The spirit has Advantage on an attack roll against a creature if at least one of the spirit's allies is within 5 feet of the creature and the ally doesn't have the Incapacitated condition.

**Water Breathing (Water Only).** The spirit can breathe only underwater.

**Actions**

**Multiattack.** The spirit makes a number of Rend attacks equal to half this spell's level (round down).

**Rend.** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d8 + 4 + the spell's level Piercing damage.`,
    higher: SPIRIT_LEVEL },

  "aura-de-vitalidad": { name: "Aura of Vitality", school: "Abjuration", time: "Action", range: "Self", components: "V", duration: "1 minute",
    text: "An aura radiates from you in a 30-foot Emanation for the duration. When you create the aura and at the start of each of your turns while it persists, you can restore 2d6 Hit Points to one creature in it." },
  "conjurar-andanada": { name: "Conjure Barrage", school: "Conjuration", time: "Action", range: "Self", components: "V, S, M (a Melee or Ranged weapon worth at least 1 CP)", duration: "Instantaneous",
    text: "You brandish the weapon used to cast the spell and conjure similar spectral weapons (or ammunition appropriate to the weapon) that launch forward and then disappear. Each creature of your choice that you can see in a 60-foot Cone makes a Dexterity saving throw, taking 5d8 Force damage on a failed save or half as much damage on a successful one.",
    higher: "The damage increases by 1d8 for each spell slot level above 3." },
  "manto-del-cruzado": { name: "Crusader's Mantle", school: "Evocation", time: "Action", range: "Self", components: "V", duration: "1 minute",
    text: "You radiate a magical aura in a 30-foot Emanation. While in the aura, you and your allies each deal an extra 1d4 Radiant damage when hitting with a weapon or an Unarmed Strike." },
  "arma-elemental": { name: "Elemental Weapon", school: "Transmutation", time: "Action", range: "Touch", components: "V, S", duration: "1 hour",
    text: "A nonmagical weapon you touch becomes a magic weapon. Choose one of the following damage types: Acid, Cold, Fire, Lightning, or Thunder. For the duration, the weapon has a +1 bonus to attack rolls and deals an extra 1d4 damage of the chosen type when it hits.",
    higher: "If you use a level 5–6 spell slot, the bonus to attack rolls increases to +2, and the extra damage increases to 2d4. If you use a level 7+ spell slot, the bonus increases to +3, and the extra damage increases to 3d4." },
  "fingir-muerte": { name: "Feign Death", school: "Necromancy", time: "Action", range: "Touch", components: "V, S, M (a pinch of graveyard dirt)", duration: "1 hour",
    text: "You touch a willing creature and put it into a cataleptic state that is indistinguishable from death.\n\nFor the duration, the target appears dead to outward inspection and to spells used to determine the target's status. The target has the Blinded and Incapacitated conditions, and its Speed is 0.\n\nThe target also has Resistance to all damage except Psychic damage, and it has Immunity to the Poisoned condition." },
  "hambre-de-hadar": { name: "Hunger of Hadar", school: "Conjuration", time: "Action", range: "150 feet", components: "V, S, M (a pickled tentacle)", duration: "1 minute",
    text: "You open a gateway to the Far Realm, a region infested with unspeakable horrors. A 20-foot-radius Sphere of Darkness appears, centered on a point within range and lasting for the duration. The Sphere is Difficult Terrain, and it is filled with strange whispers and slurping noises, which can be heard up to 30 feet away. No light, magical or otherwise, can illuminate the area, and creatures fully within it have the Blinded condition.\n\nAny creature that starts its turn in the area takes 2d6 Cold damage. Any creature that ends its turn there must succeed on a Dexterity saving throw or take 2d6 Acid damage from otherworldly tentacles.",
    higher: "The Cold or Acid damage (your choice) increases by 1d6 for each spell slot level above 3." },
  "flecha-relampagueante": { name: "Lightning Arrow", school: "Transmutation", time: "Bonus Action, which you take immediately after hitting or missing a target with a ranged attack using a weapon", range: "Self", components: "V, S", duration: "Instantaneous",
    text: "As your attack hits or misses the target, the weapon or ammunition you're using transforms into a lightning bolt. Instead of taking any damage or other effects from the attack, the target takes 4d8 Lightning damage on a hit or half as much damage on a miss. Each creature within 10 feet of the target then makes a Dexterity saving throw, taking 2d8 Lightning damage on a failed save or half as much damage on a successful one.\n\nThe weapon or ammunition then returns to its normal form.",
    higher: "The damage for both effects of the spell increases by 1d8 for each spell slot level above 3." },
  "invocar-feerico": { name: "Summon Fey", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (a gilded flower worth 300+ GP)", duration: "1 hour",
    text: `You call forth a Fey spirit. It manifests in an unoccupied space that you can see within range and uses the Fey Spirit stat block. When you cast the spell, choose a mood: Fuming, Mirthful, or Tricksy. The creature resembles a Fey creature of your choice marked by the chosen mood, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Fey Spirit**

*Small Fey, Neutral*

- **AC** 12 + the spell's level
- **HP** 30 + 10 for each spell level above 3
- **Speed** 30 ft., Fly 30 ft.

${abilities("13 (+1)", "16 (+3)", "14 (+2)", "14 (+2)", "11 (+0)", "16 (+3)")}

- **Immunities** Charmed
- **Senses** Darkvision 60 ft., Passive Perception 10
- **Languages** Sylvan, understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Actions**

**Multiattack.** The spirit makes a number of Fey Blade attacks equal to half this spell's level (round down).

**Fey Blade.** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 2d6 + 3 + the spell's level Force damage.

**Bonus Actions**

**Fey Step.** The spirit magically teleports up to 30 feet to an unoccupied space it can see. Then one of the following effects occurs, based on the spirit's chosen mood:

- **Fuming.** The spirit has Advantage on the next attack roll it makes before the end of this turn.
- **Mirthful.** *Wisdom Saving Throw:* DC equals your spell save DC, one creature the spirit can see within 10 feet of itself. *Failure:* The target is Charmed by you and the spirit for 1 minute or until the target takes any damage.
- **Tricksy.** The spirit fills a 10-foot Cube within 5 feet of it with magical Darkness, which lasts until the end of its next turn.`,
    higher: SPIRIT_LEVEL },
  "invocar-muerto-viviente": { name: "Summon Undead", school: "Necromancy", time: "Action", range: "90 feet", components: "V, S, M (a gilded skull worth 300+ GP)", duration: "1 hour",
    text: `You call forth an Undead spirit. It manifests in an unoccupied space that you can see within range and uses the Undead Spirit stat block. When you cast the spell, choose the creature's form: Ghostly, Putrid, or Skeletal. The spirit resembles an Undead creature with the chosen form, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Undead Spirit**

*Medium Undead, Neutral*

- **AC** 11 + the spell's level
- **HP** 30 (Ghostly and Putrid only) or 20 (Skeletal only) + 10 for each spell level above 3
- **Speed** 30 ft.; Fly 40 ft. (hover; Ghostly only)

${abilities("12 (+1)", "16 (+3)", "15 (+2)", "4 (−3)", "10 (+0)", "9 (−1)")}

- **Immunities** Necrotic, Poison; Exhaustion, Frightened, Paralyzed, Poisoned
- **Senses** Darkvision 60 ft., Passive Perception 10
- **Languages** Understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Festering Aura (Putrid Only).** *Constitution Saving Throw:* DC equals your spell save DC, any creature (other than you) that starts its turn within a 5-foot Emanation originating from the spirit. *Failure:* The creature has the Poisoned condition until the start of its next turn.

**Incorporeal Passage (Ghostly Only).** The spirit can move through other creatures and objects as if they were Difficult Terrain. If it ends its turn inside an object, it is shunted to the nearest unoccupied space and takes 1d10 Force damage for every 5 feet traveled.

**Actions**

**Multiattack.** The spirit makes a number of attacks equal to half this spell's level (round down).

**Deathly Touch (Ghostly Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d8 + 3 + the spell's level Necrotic damage, and the target has the Frightened condition until the end of its next turn.

**Grave Bolt (Skeletal Only).** *Ranged Attack Roll:* Bonus equals your spell attack modifier, range 150 ft. *Hit:* 2d4 + 3 + the spell's level Necrotic damage.

**Rotting Claw (Putrid Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d6 + 3 + the spell's level Slashing damage. If the target has the Poisoned condition, it has the Paralyzed condition until the end of its next turn.`,
    higher: SPIRIT_LEVEL },

  "aura-de-pureza": { name: "Aura of Purity", school: "Abjuration", time: "Action", range: "Self", components: "V", duration: "10 minutes",
    text: "An aura radiates from you in a 30-foot Emanation for the duration. While in the aura, you and your allies have Resistance to Poison damage and Advantage on saving throws to avoid or end effects that include the Blinded, Charmed, Deafened, Frightened, Paralyzed, Poisoned, or Stunned condition." },
  "fuente-de-luz-de-luna": { name: "Fount of Moonlight", school: "Evocation", time: "Action", range: "Self", components: "V, S", duration: "10 minutes",
    text: "A cool light wreathes your body for the duration, emitting Bright Light in a 20-foot radius and Dim Light for an additional 20 feet.\n\nUntil the spell ends, you have Resistance to Radiant damage, and your melee attacks deal an extra 2d6 Radiant damage on a hit.\n\nIn addition, immediately after you take damage from a creature you can see within 60 feet of yourself, you can take a Reaction to force the creature to make a Constitution saving throw. On a failed save, the creature has the Blinded condition until the end of your next turn." },
  "enredadera-aferradora": { name: "Grasping Vine", school: "Conjuration", time: "Bonus Action", range: "60 feet", components: "V, S", duration: "1 minute",
    text: "You conjure a vine that sprouts from a surface in an unoccupied space that you can see within range. The vine lasts for the duration.\n\nMake a melee spell attack against a creature within 30 feet of the vine. On a hit, the target takes 4d8 Bludgeoning damage and is pulled up to 30 feet toward the vine; if the target is Huge or smaller, it has the Grappled condition (escape DC equal to your spell save DC). The vine can grapple only one creature at a time, and you can cause the vine to release a Grappled creature (no action required).\n\nAs a Bonus Action on your later turns, you can repeat the attack against a creature within 30 feet of the vine.",
    higher: "The number of creatures the vine can grapple increases by one for each spell slot level above 4." },
  "invocar-aberracion": { name: "Summon Aberration", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (a pickled tentacle and an eyeball in a platinum-inlaid vial worth 400+ GP)", duration: "1 hour",
    text: `You call forth an aberrant spirit. It manifests in an unoccupied space that you can see within range and uses the Aberrant Spirit stat block. When you cast the spell, choose Beholderkin, Mind Flayer, or Slaad. The creature resembles an Aberration of that kind, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Aberrant Spirit**

*Medium Aberration, Neutral*

- **AC** 11 + the spell's level
- **HP** 40 + 10 for each spell level above 4
- **Speed** 30 ft.; Fly 30 ft. (hover; Beholderkin only)

${abilities("16 (+3)", "10 (+0)", "15 (+2)", "16 (+3)", "10 (+0)", "6 (−2)")}

- **Immunities** Psychic
- **Senses** Darkvision 60 ft., Passive Perception 10
- **Languages** Deep Speech, understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Regeneration (Slaad Only).** The spirit regains 5 Hit Points at the start of its turn if it has at least 1 Hit Point.

**Whispering Aura (Mind Flayer Only).** At the start of each of the spirit's turns, the spirit emits psionic energy if it doesn't have the Incapacitated condition. *Wisdom Saving Throw:* DC equals your spell save DC, each creature (other than you) within 5 feet of the spirit. *Failure:* 2d6 Psychic damage.

**Actions**

**Multiattack.** The spirit makes a number of attacks equal to half this spell's level (round down).

**Claw (Slaad Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d10 + 3 + the spell's level Slashing damage, and the target can't regain Hit Points until the start of the spirit's next turn.

**Eye Ray (Beholderkin Only).** *Ranged Attack Roll:* Bonus equals your spell attack modifier, range 150 ft. *Hit:* 1d8 + 3 + the spell's level Psychic damage.

**Psychic Slam (Mind Flayer Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d8 + 3 + the spell's level Psychic damage.`,
    higher: SPIRIT_LEVEL },
  "invocar-constructo": { name: "Summon Construct", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (a lockbox worth 400+ GP)", duration: "1 hour",
    text: `You call forth the spirit of a Construct. It manifests in an unoccupied space that you can see within range and uses the Construct Spirit stat block. When you cast the spell, choose a material: Clay, Metal, or Stone. The creature resembles an animate statue (you determine the appearance) made of the chosen material, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Construct Spirit**

*Medium Construct, Neutral*

- **AC** 13 + the spell's level
- **HP** 40 + 15 for each spell level above 4
- **Speed** 30 ft.

${abilities("18 (+4)", "10 (+0)", "18 (+4)", "14 (+2)", "11 (+0)", "5 (−3)")}

- **Resistances** Poison
- **Immunities** Charmed, Exhaustion, Frightened, Paralyzed, Poisoned
- **Senses** Darkvision 60 ft., Passive Perception 10
- **Languages** Understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Heated Body (Metal Only).** A creature that hits the spirit with a melee attack or that starts its turn in a grapple with the spirit takes 1d10 Fire damage.

**Stony Lethargy (Stone Only).** When a creature starts its turn within 10 feet of the spirit, the spirit can target it with magical energy if the spirit can see it. *Wisdom Saving Throw:* DC equals your spell save DC, the target. *Failure:* Until the start of its next turn, the target can't make Opportunity Attacks, and its Speed is halved.

**Actions**

**Multiattack.** The spirit makes a number of Slam attacks equal to half this spell's level (round down).

**Slam.** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d8 + 4 + the spell's level Bludgeoning damage.

**Reactions**

**Berserk Lashing (Clay Only).** *Trigger:* The spirit takes damage from a creature. *Response:* The spirit makes a Slam attack against that creature if possible, or the spirit moves up to half its Speed toward that creature without provoking Opportunity Attacks.`,
    higher: SPIRIT_LEVEL },
  "invocar-elemental": { name: "Summon Elemental", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (air, a pebble, ash, and water inside a gold-inlaid vial worth 400+ GP)", duration: "1 hour",
    text: `You call forth an Elemental spirit. It manifests in an unoccupied space that you can see within range and uses the Elemental Spirit stat block. When you cast the spell, choose an element: Air, Earth, Fire, or Water. The creature resembles a bipedal form wreathed in the chosen element, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Elemental Spirit**

*Medium Elemental, Neutral*

- **AC** 11 + the spell's level
- **HP** 50 + 10 for each spell level above 4
- **Speed** 40 ft.; Burrow 40 ft. (Earth only); Fly 40 ft. (hover; Air only); Swim 40 ft. (Water only)

${abilities("18 (+4)", "15 (+2)", "17 (+3)", "4 (−3)", "10 (+0)", "16 (+3)")}

- **Resistances** Acid (Water only), Lightning and Thunder (Air only), Piercing and Slashing (Earth only)
- **Immunities** Fire (Fire only), Poison; Exhaustion, Paralyzed, Petrified, Poisoned
- **Senses** Darkvision 60 ft., Passive Perception 10
- **Languages** Primordial, understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Amorphous Form (Air, Fire, and Water Only).** The spirit can move through a space as narrow as 1 inch wide without it counting as Difficult Terrain.

**Actions**

**Multiattack.** The spirit makes a number of Slam attacks equal to half this spell's level (round down).

**Slam.** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d10 + 4 + the spell's level Bludgeoning (Earth only), Cold (Water only), Lightning (Air only), or Fire (Fire only) damage.`,
    higher: SPIRIT_LEVEL },

  "castigo-desterrador": { name: "Banishing Smite", school: "Conjuration", time: "Bonus Action, which you take immediately after hitting a creature with a Melee weapon or an Unarmed Strike", range: "Self", components: "V", duration: "1 minute",
    text: "The target hit by the attack roll takes an extra 5d10 Force damage from the attack. If the attack reduces the target to 50 Hit Points or fewer, the target must succeed on a Charisma saving throw or be transported to a harmless demiplane for the duration. While there, the target has the Incapacitated condition. When the spell ends, the target reappears in the space it left or in the nearest unoccupied space if that space is occupied." },
  "circulo-de-poder": { name: "Circle of Power", school: "Abjuration", time: "Action", range: "Self", components: "V", duration: "10 minutes",
    text: "An aura radiates from you in a 30-foot Emanation for the duration. While in the aura, you and your allies have Advantage on saving throws against spells and other magical effects. When an affected creature makes a saving throw against a spell or magical effect that allows a save to take only half damage, it takes no damage if it succeeds on the save." },
  "conjurar-descarga": { name: "Conjure Volley", school: "Conjuration", time: "Action", range: "150 feet", components: "V, S, M (a Melee or Ranged weapon worth at least 1 CP)", duration: "Instantaneous",
    text: "You brandish the weapon used to cast the spell and choose a point within range. Hundreds of similar spectral weapons (or ammunition appropriate to the weapon) fall in a volley and then disappear. Each creature of your choice that you can see in a 40-foot-radius, 20-foot-high Cylinder centered on that point makes a Dexterity saving throw. A creature takes 8d8 Force damage on a failed save or half as much damage on a successful one." },
  "onda-destructora": { name: "Destructive Wave", school: "Evocation", time: "Action", range: "Self", components: "V", duration: "Instantaneous",
    text: "Destructive energy ripples outward from you in a 30-foot Emanation. Each creature you choose in the Emanation makes a Constitution saving throw. On a failed save, a target takes 5d6 Thunder damage and 5d6 Radiant or Necrotic damage (your choice) and has the Prone condition. On a successful save, a target takes half as much damage only." },
  "tormenta-radiante-de-jallarzi": { name: "Jallarzi's Storm of Radiance", school: "Evocation", time: "Action", range: "120 feet", components: "V, S, M (a pinch of phosphorus)", duration: "1 minute",
    text: "You unleash a storm of flashing light and raging thunder in a 10-foot-radius, 40-foot-high Cylinder centered on a point you can see within range. While in this area, creatures have the Blinded and Deafened conditions, and they can't cast spells with a Verbal component.\n\nWhen the storm appears, each creature in it makes a Constitution saving throw, taking 2d10 Radiant damage and 2d10 Thunder damage on a failed save or half as much damage on a successful one. A creature also makes this save when it enters the spell's area for the first time on a turn or ends its turn there. A creature makes this save only once per turn.",
    higher: "The Radiant and Thunder damage increase by 1d10 for each spell slot level above 5." },
  "golpe-del-viento-de-acero": { name: "Steel Wind Strike", school: "Conjuration", time: "Action", range: "30 feet", components: "S, M (a Melee weapon worth 1+ SP)", duration: "Instantaneous",
    text: "You flourish the weapon used in the casting and then vanish to strike like the wind. Choose up to five creatures you can see within range. Make a melee spell attack against each target. On a hit, a target takes 6d10 Force damage.\n\nYou then teleport to an unoccupied space you can see within 5 feet of one of the targets." },
  "carcaj-veloz": { name: "Swift Quiver", school: "Transmutation", time: "Bonus Action", range: "Self", components: "V, S, M (a Quiver worth 1+ GP)", duration: "1 minute",
    text: "When you cast the spell and as a Bonus Action until it ends, you can make two attacks with a weapon that fires Arrows or Bolts, such as a Longbow or a Light Crossbow. The spell magically creates the ammunition needed for each attack. Each Arrow or Bolt created by the spell deals damage like a nonmagical piece of ammunition of its kind and disintegrates immediately after it hits or misses." },
  "estatica-sinaptica": { name: "Synaptic Static", school: "Enchantment", time: "Action", range: "120 feet", components: "V, S", duration: "Instantaneous",
    text: "You cause psychic energy to erupt at a point within range. Each creature in a 20-foot-radius Sphere centered on that point makes an Intelligence saving throw, taking 8d6 Psychic damage on a failed save or half as much damage on a successful one.\n\nOn a failed save, a target also has muddled thoughts for 1 minute. During that time, it subtracts 1d6 from all its attack rolls and ability checks, as well as any Constitution saving throws to maintain Concentration. The target makes an Intelligence saving throw at the end of each of its turns, ending the effect on itself on a success." },
  "presencia-regia-de-yolande": { name: "Yolande's Regal Presence", school: "Enchantment", time: "Action", range: "Self", components: "V, S, M (a miniature tiara)", duration: "1 minute",
    text: "You surround yourself with unearthly majesty in a 10-foot Emanation. Whenever the Emanation enters the space of a creature you can see and whenever a creature you can see enters the Emanation or ends its turn there, you can force that creature to make a Wisdom saving throw. On a failed save, the target takes 4d6 Psychic damage and has the Prone condition, and you can push it up to 10 feet away. On a successful save, the target takes half as much damage only. A creature makes this save only once per turn." },
  "invocar-celestial": { name: "Summon Celestial", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (a reliquary worth 500+ GP)", duration: "1 hour",
    text: `You call forth a Celestial spirit. It manifests in an angelic form in an unoccupied space that you can see within range and uses the Celestial Spirit stat block. When you cast the spell, choose Avenger or Defender. Your choice determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Celestial Spirit**

*Large Celestial, Neutral*

- **AC** 11 + the spell's level + 2 (Defender only)
- **HP** 40 + 10 for each spell level above 5
- **Speed** 30 ft., Fly 40 ft.

${abilities("16 (+3)", "14 (+2)", "16 (+3)", "10 (+0)", "14 (+2)", "16 (+3)")}

- **Resistances** Radiant
- **Immunities** Charmed, Frightened
- **Senses** Darkvision 60 ft., Passive Perception 12
- **Languages** Celestial, understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Actions**

**Multiattack.** The spirit makes a number of attacks equal to half this spell's level (round down).

**Radiant Bow (Avenger Only).** *Ranged Attack Roll:* Bonus equals your spell attack modifier, range 600 ft. *Hit:* 2d6 + 2 + the spell's level Radiant damage.

**Radiant Mace (Defender Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d10 + 3 + the spell's level Radiant damage, and the spirit can choose itself or another creature it can see within 10 feet of the target. The chosen creature gains 1d10 Temporary Hit Points.

**Healing Touch (1/Day).** The spirit touches another creature. The target regains Hit Points equal to 2d8 + the spell's level.`,
    higher: SPIRIT_LEVEL },

  "portal-arcano": { name: "Arcane Gate", school: "Conjuration", time: "Action", range: "500 feet", components: "V, S", duration: "10 minutes",
    text: "You create linked teleportation portals. Choose two Large, unoccupied spaces on the ground that you can see, one space within range and the other one within 10 feet of you. A circular portal opens in each of those spaces and remains for the duration.\n\nThe portals are two-dimensional glowing rings filled with mist that blocks sight. They hover inches from the ground and are perpendicular to it.\n\nA portal is open on only one side (you choose which). Anything entering the open side of a portal exits from the open side of the other portal as if the two were adjacent to each other. As a Bonus Action, you can change the facing of the open sides." },
  "invocar-infernal": { name: "Summon Fiend", school: "Conjuration", time: "Action", range: "90 feet", components: "V, S, M (a bloody vial worth 600+ GP)", duration: "1 hour",
    text: `You call forth a fiendish spirit. It manifests in an unoccupied space that you can see within range and uses the Fiendish Spirit stat block. When you cast the spell, choose Demon, Devil, or Yugoloth. The creature resembles a Fiend of the chosen type, which determines certain details in its stat block. The creature disappears when it drops to 0 Hit Points or when the spell ends.

${INVOKED}

**Fiendish Spirit**

*Large Fiend, Neutral*

- **AC** 12 + the spell's level
- **HP** 50 (Demon only) or 40 (Devil only) or 60 (Yugoloth only) + 15 for each spell level above 6
- **Speed** 40 ft.; Climb 40 ft. (Demon only); Fly 60 ft. (Devil only)

${abilities("13 (+1)", "16 (+3)", "15 (+2)", "10 (+0)", "10 (+0)", "16 (+3)")}

- **Resistances** Fire
- **Immunities** Poison; Poisoned
- **Senses** Darkvision 60 ft., Passive Perception 10
- **Languages** Abyssal, Infernal, Telepathy 60 ft.
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Death Throes (Demon Only).** When the spirit drops to 0 Hit Points or the spell ends, the spirit explodes. *Dexterity Saving Throw:* DC equals your spell save DC, each creature in a 10-foot Emanation originating from the spirit. *Failure:* 2d10 plus this spell's level Fire damage. *Success:* Half damage.

**Devil's Sight (Devil Only).** Magical Darkness doesn't impede the spirit's Darkvision.

**Magic Resistance.** The spirit has Advantage on saving throws against spells and other magical effects.

**Actions**

**Multiattack.** The spirit makes a number of attacks equal to half this spell's level (round down).

**Bite (Demon Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d12 + 3 + the spell's level Necrotic damage.

**Claws (Yugoloth Only).** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. *Hit:* 1d8 + 3 + the spell's level Slashing damage. Immediately after the attack hits or misses, the spirit can teleport up to 30 feet to an unoccupied space it can see.

**Fiery Strike (Devil Only).** *Melee or Ranged Attack Roll:* Bonus equals your spell attack modifier, reach 5 ft. or range 150 ft. *Hit:* 2d6 + 3 + the spell's level Fire damage.`,
    higher: SPIRIT_LEVEL },
  "caldero-burbujeante-de-tasha": { name: "Tasha's Bubbling Cauldron", school: "Conjuration", time: "Action", range: "5 feet", components: "V, S, M (a gilded ladle worth 500+ GP)", duration: "10 minutes",
    text: "You conjure a claw-footed cauldron filled with bubbling liquid. The cauldron appears in an unoccupied space on the ground within 5 feet of you and lasts for the duration. The cauldron can't be moved and disappears when the spell ends, along with the bubbling liquid inside it.\n\nThe liquid in the cauldron duplicates the properties of a Common or an Uncommon potion of your choice (such as a *Potion of Healing*). As a Bonus Action, you or an ally can reach into the cauldron and withdraw one potion of that kind. The potion is contained in a vial that disappears when the potion is consumed. The cauldron can produce a number of these potions equal to your spellcasting ability modifier (minimum 1). When the last of these potions is withdrawn from the cauldron, the cauldron disappears, and the spell ends.\n\nPotions obtained from the cauldron that aren't consumed disappear when you cast this spell again." },

  "palabra-de-poder-fortalecer": { name: "Power Word Fortify", school: "Enchantment", time: "Action", range: "60 feet", components: "V", duration: "Instantaneous",
    text: "You fortify up to six creatures you can see within range. The spell bestows 120 Temporary Hit Points, which you divide among the spell's recipients." },
  "telepatia": { name: "Telepathy", school: "Divination", time: "Action", range: "Unlimited", components: "V, S, M (a pair of linked silver rings)", duration: "24 hours",
    text: "You create a telepathic link between yourself and a willing creature with which you are familiar. The creature can be anywhere on the same plane of existence as you. The spell ends if you or the target are no longer on the same plane.\n\nUntil the spell ends, you and the target can instantly share words, images, sounds, and other sensory messages with each other through the link, and the target recognizes you as the creature it is communicating with. The spell enables a creature to understand the meaning of your words and any sensory messages you send to it." },
};

/** Perfiles de las invocaciones del SRD que su texto generado (spellsEn.ts) no trae: se añaden al final de su texto. */
export const SRD_STAT_BLOCKS_EN: Record<string, string> = {
  "insecto-gigante": `**Giant Insect**

*Large Beast, Unaligned*

- **AC** 11 + the spell's level
- **HP** 30 + 10 for each spell level
- **Speed** 40 ft., Climb 40 ft., Fly 40 ft. (Wasp only)

${abilities("17 (+3)", "13 (+1)", "15 (+2)", "4 (−3)", "14 (+2)", "3 (−4)")}

- **Senses** Darkvision 60 ft., Passive Perception 12
- **Languages** Understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Spider Climb.** The insect can climb difficult surfaces, including along ceilings, without needing to make an ability check.

**Actions**

**Multiattack.** The insect makes a number of attacks equal to half this spell's level (round down).

**Poison Jab.** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 10 ft. *Hit:* 1d6 + 3 plus the spell's level Piercing damage plus 1d4 Poison damage.

**Web Bolt (Spider Only).** *Ranged Attack Roll:* Bonus equals your spell attack modifier, range 60 ft. *Hit:* 1d10 + 3 plus the spell's level Bludgeoning damage, and the target's Speed is reduced to 0 until the start of the insect's next turn.

**Bonus Actions**

**Venomous Spew (Centipede Only).** *Constitution Saving Throw:* Your spell save DC, one creature the insect can see within 10 feet. *Failure:* The target has the Poisoned condition until the start of the insect's next turn.`,
  "invocar-dragon": `**Draconic Spirit**

*Large Dragon, Neutral*

- **AC** 14 + the spell's level
- **HP** 50 + 10 for each spell level above 5
- **Speed** 30 ft., Fly 60 ft., Swim 30 ft.

${abilities("19 (+4)", "14 (+2)", "17 (+3)", "10 (+0)", "14 (+2)", "14 (+2)")}

- **Resistances** Acid, Cold, Fire, Lightning, Poison
- **Immunities** Charmed, Frightened, Poisoned
- **Senses** Blindsight 30 ft., Darkvision 60 ft., Passive Perception 12
- **Languages** Draconic, understands the languages you know
- **CR** None (XP 0; PB equals your Proficiency Bonus)

**Traits**

**Shared Resistances.** When you summon the spirit, choose one of its Resistances. You have Resistance to the chosen damage type until the spell ends.

**Actions**

**Multiattack.** The spirit makes a number of Rend attacks equal to half the spell's level (round down), and it uses Breath Weapon.

**Rend.** *Melee Attack Roll:* Bonus equals your spell attack modifier, reach 10 feet. *Hit:* 1d6 + 4 + the spell's level Piercing damage.

**Breath Weapon.** *Dexterity Saving Throw:* DC equals your spell save DC, each creature in a 30-foot Cone. *Failure:* 2d6 damage of a type this spirit has Resistance to (your choice when you cast the spell). *Success:* Half damage.`,
};
