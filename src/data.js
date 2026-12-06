/* ---------- Blood Bowl Third Season (BB2025) data ---------- */
/* Rosters: bbtc.pl roster explorer, cross-checked against bloodbowlbase.ru, bbtactics.com and dadidimerda.it (Dec 2026, incl. May 2026 errata). */
/* row: [name, max, MA, ST, AG, PA (null = -), AV, cost k, starting skills, primary, secondary, big guy] */
const R_=(n,rr,apo,rules,leagues,rows,bg)=>({n,rr,apo,rules,leagues,bg:bg||0,p:rows.map(a=>({n:a[0],max:a[1],ma:a[2],st:a[3],ag:a[4],pa:a[5],av:a[6],cost:a[7],sk:a[8],pri:a[9],sec:a[10],bg:!!a[11]}))});
const TROLL_S='Always Hungry, Mighty Blow, Projectile Vomit, Really Stupid, Regeneration, Throw Team-mate';
const TROLL_L='Always Hungry, Loner (4+), Mighty Blow, Projectile Vomit, Really Stupid, Regeneration, Throw Team-mate';
const MINO='Frenzy, Horns, Loner (4+), Mighty Blow, Thick Skull, Unchannelled Fury';
const OGRE3='Bone Head, Loner (3+), Mighty Blow, Thick Skull, Throw Team-mate';
const RATOGRE='Animal Savagery, Frenzy, Loner (4+), Mighty Blow, Prehensile Tail';
const ALTERN='Mighty Blow, Stand Firm, Strong Arm, Take Root, Thick Skull, Throw Team-mate, Timmm-ber!';
const KROX='Bone Head, Loner (4+), Mighty Blow, Prehensile Tail, Thick Skull';
const TEAMS={
'amazon':R_('Amazon',60,1,'','Lustrian Superleague',[
 ['Eagle Warrior',16,6,3,3,4,8,50,'Dodge','G','AS'],
 ['Python Warrior',2,6,3,3,3,8,80,'Dodge, On the Ball, Pass, Safe Pass','GP','AS'],
 ['Piranha Warrior',2,7,3,3,4,8,90,'Dodge, Hit and Run, Jump Up','GA','S'],
 ['Jaguar Warrior',2,6,4,3,4,9,110,'Defensive, Dodge','GS','A']]),
'black-orc':R_('Black Orc',60,1,"Brawlin' Brutes, Bribery and Corruption",'Badlands Brawl',[
 ['Goblin Bruiser',16,6,2,3,4,8,45,'Dodge, Right Stuff, Stunty, Thick Skull','AD','GPS'],
 ['Black Orc',6,4,4,4,5,10,90,'Brawler, Grab','GS','AD'],
 ['Trained Troll',1,4,5,5,5,10,115,TROLL_S,'S','GAP',1]]),
'bretonnian':R_('Bretonnian',60,1,'','Old World Classic',[
 ['Bretonnian Squire',16,6,3,3,4,8,50,'Wrestle','G','AS'],
 ['Knight Catcher',2,7,3,3,4,9,85,'Catch, Dauntless, Nerves of Steel','GA','S'],
 ['Knight Thrower',2,6,3,3,3,9,80,'Dauntless, Nerves of Steel, Pass','GP','AS'],
 ['Grail Knight',2,7,3,3,4,10,95,'Block, Dauntless, Steady Footing','GS','A']]),
'chaos-chosen':R_('Chaos Chosen',50,1,'Favoured of (choose)','Chaos Clash',[
 ['Beastman Lineman',16,6,3,3,3,9,55,'Horns, Thick Skull','GM','APSD'],
 ['Chaos Chosen',4,5,4,3,5,10,100,'Arm Bar','GSM','AD'],
 ['Minotaur',1,5,5,4,6,9,150,MINO,'SM','GA',1],
 ['Ogre',1,5,5,4,5,10,140,'Bone Head, Loner (4+), Mighty Blow, Thick Skull, Throw Team-mate','SM','GA',1],
 ['Troll',1,4,5,5,5,10,115,TROLL_L,'SM','GAP',1]],1),
'chaos-dwarf':R_('Chaos Dwarf',70,1,'Favoured of Hashut','Badlands Brawl, Chaos Clash',[
 ['Hobgoblin Lineman',16,6,3,3,4,8,40,'','D','GAS'],
 ['Sneaky Stabba',2,6,3,3,5,8,60,'Shadowing, Stab','GD','AS'],
 ['Chaos Dwarf Blocker',4,4,3,4,6,10,70,'Block, Iron Hard Skin, Thick Skull','GS','AMD'],
 ['Flamesmith',2,5,3,4,6,10,80,'Brawler, Breathe Fire, Disturbing Presence, Thick Skull','GS','AMD'],
 ['Bull Centaur',2,6,4,4,6,10,130,'Sprint, Sure Feet, Thick Skull, Unsteady','GS','AMD'],
 ['Minotaur',1,5,5,4,6,9,150,MINO,'SM','GA',1]]),
'chaos-renegade':R_('Chaos Renegade',70,1,'Favoured of (choose)','Chaos Clash',[
 ['Renegade Human',16,6,3,3,4,9,50,'Animosity (all)','GMD','AS'],
 ['Renegade Goblin',1,6,2,3,4,8,40,'Animosity (all), Dodge, Right Stuff, Stunty','AMD','GP'],
 ['Renegade Orc',1,5,3,3,4,10,50,'Animosity (all)','GMD','AS'],
 ['Renegade Skaven',1,7,3,3,4,8,50,'Animosity (all)','GMD','AS'],
 ['Renegade Dark Elf',1,6,3,2,3,9,65,'Animosity (all)','GAMD','S'],
 ['Renegade Human Thrower',1,6,3,3,3,9,75,'Animosity (all), Pass, Sure Hands','GPMD','AS'],
 ['Minotaur',1,5,5,4,6,9,150,MINO,'S','GAM',1],
 ['Ogre',1,5,5,4,5,10,140,OGRE3,'S','GAM',1],
 ['Rat Ogre',1,6,5,4,6,9,150,RATOGRE,'S','GAM',1],
 ['Troll',1,4,5,5,5,10,115,TROLL_L,'S','GAPM',1]],3),
'dark-elf':R_('Dark Elf',50,1,'','Elven Kingdom League',[
 ['Dark Elf Lineman',16,6,3,2,3,9,65,'','GA','SD'],
 ['Dark Elf Runner',2,7,3,2,3,8,80,'Dump-off, Punt','GAP','SD'],
 ['Dark Elf Assassin',2,7,3,2,4,8,90,'Hit and Run, Shadowing, Stab','AD','GS'],
 ['Dark Elf Blitzer',2,7,3,2,3,9,105,'Block','GA','PSD'],
 ['Witch Elf',2,7,3,2,4,8,110,'Dodge, Frenzy, Jump Up','GA','SD']]),
'dwarf':R_('Dwarf',60,1,"Brawlin' Brutes, Bribery and Corruption",'Worlds Edge Superleague',[
 ['Dwarf Lineman',16,4,3,4,5,10,70,'Block, Defensive, Thick Skull','GD','S'],
 ['Dwarf Runner',2,6,3,3,4,9,80,'Sprint, Sure Hands, Thick Skull','GP','AS'],
 ['Dwarf Blitzer',2,5,3,4,4,10,100,'Block, Diving Tackle, Tackle, Thick Skull','GS','P'],
 ['Troll Slayer',2,5,3,4,5,9,95,'Block, Dauntless, Frenzy, Hatred (Troll), Thick Skull','GS','D'],
 ['Deathroller',1,5,7,5,null,11,170,'Break Tackle, Dirty Player, Juggernaut, Loner (4+), Mighty Blow, No Ball, Secret Weapon, Stand Firm','SD','G',1]]),
'elven-union':R_('Elven Union',50,1,'','Elven Kingdom League',[
 ['Elf Lineman',16,6,3,2,3,8,65,'Fumblerooski','GA','S'],
 ['Elf Thrower',2,6,3,2,2,8,75,'Hail Mary Pass, Pass','GAP','S'],
 ['Elf Catcher',2,8,3,2,4,8,100,'Catch, Diving Catch, Nerves of Steel','GA','S'],
 ['Elf Blitzer',2,7,3,2,3,9,115,'Block, Sidestep','GA','PS']]),
'gnome':R_('Gnome',50,1,'','Halfling Thimble Cup, Woodland League',[
 ['Gnome Lineman',16,5,2,3,4,7,40,'Jump Up, Right Stuff, Stunty, Wrestle','A','GSD'],
 ['Woodland Fox',2,7,2,2,null,6,50,'Dodge, My Ball, Sidestep, Stunty','','A'],
 ['Gnome Illusionist',2,5,2,3,3,7,50,'Jump Up, Stunty, Trickster, Wrestle','AP','GD'],
 ['Gnome Beastmaster',2,5,2,3,4,8,55,'Guard, Jump Up, Stunty, Wrestle','A','GSD'],
 ['Altern Forest Treeman',2,2,6,5,5,11,120,ALTERN,'S','GAP',1]]),
'goblin':R_('Goblin',60,1,'Bribery and Corruption','Badlands Brawl, Underworld Challenge',[
 ['Goblin Lineman',16,6,2,3,4,8,40,'Dodge, Right Stuff, Stunty','AD','GPS'],
 ['Looney',1,6,2,3,null,8,40,'Chainsaw, No Ball, Secret Weapon, Stunty','D','GAS'],
 ['Bomma',1,6,2,3,4,8,45,'Bombardier, Dodge, Secret Weapon, Stunty','PD','GAS'],
 ["'Ooligan",1,6,2,3,5,8,60,'Dirty Player, Disturbing Presence, Dodge, Right Stuff, Stunty, Taunt','AD','GS'],
 ['Doom Diver',1,6,2,3,6,8,65,'Dodge, Right Stuff, Stunty, Swoop','A','GSD'],
 ['Fanatic',1,3,7,3,null,8,70,'Ball & Chain, No Ball, Secret Weapon, Stunty','SD','GA'],
 ['Pogoer',1,7,2,3,4,8,75,'Dodge, Pogo, Stunty','A','GSD'],
 ['Trained Troll',2,4,5,5,5,10,115,TROLL_S,'S','GAP',1]]),
'halfling':R_('Halfling',60,1,'','Halfling Thimble Cup, Woodland League',[
 ['Halfling Hopeful',16,5,2,3,4,7,30,'Dodge, Right Stuff, Stunty','A','GSD'],
 ['Halfling Hefty',2,5,2,3,3,8,50,'Dodge, Fend, Stunty','AP','GSD'],
 ['Halfling Catcher',2,5,2,3,4,7,55,'Catch, Dodge, Right Stuff, Sprint, Stunty','A','GSD'],
 ['Altern Forest Treeman',2,2,6,5,5,11,120,ALTERN,'S','GAP',1]]),
'high-elf':R_('High Elf',50,1,'','Elven Kingdom League',[
 ['High Elf Lineman',16,6,3,2,3,9,65,'','GA','S'],
 ['Phoenix Warrior',2,6,3,2,2,9,90,'Cloud Burster, Pass, Safe Pass','GAP','S'],
 ['Dragon Prince',2,8,3,2,4,9,110,'Block, My Ball, Steady Footing','GA','S'],
 ['White Lion',2,7,3,2,3,9,110,'Claws, Wrestle','GA','PS']]),
'human':R_('Human',50,1,'Team Captain','Old World Classic',[
 ['Human Lineman',16,6,3,3,4,9,50,'','G','ASD'],
 ['Halfling Hopeful',3,5,2,3,4,7,30,'Dodge, Right Stuff, Stunty','A','GSD'],
 ['Human Catcher',2,8,3,3,4,8,75,'Catch, Dodge','GA','PSD'],
 ['Human Thrower',2,6,3,3,3,9,75,'Pass, Sure Hands','GP','ASD'],
 ['Human Blitzer',2,7,3,3,4,9,85,'Block, Tackle','GS','AD'],
 ['Ogre',1,5,5,4,5,10,140,OGRE3,'S','GA',1]]),
'imperial-nobility':R_('Imperial Nobility',60,1,'','Old World Classic',[
 ['Imperial Retainer',16,6,3,3,4,8,45,'Fend','G','AS'],
 ['Imperial Thrower',2,6,3,3,2,9,75,'Give and Go, Pass, Pro','GP','AS'],
 ['Bodyguard',4,5,3,3,4,9,85,'Stand Firm, Wrestle','GS','A'],
 ['Noble Blitzer',2,7,3,3,4,9,90,'Block, Catch, Pro','GA','PS'],
 ['Ogre',1,5,5,4,5,10,140,OGRE3,'S','GA',1]]),
'khorne':R_('Khorne',60,1,"Brawlin' Brutes, Favoured of Khorne",'Chaos Clash',[
 ['Bloodborn Marauder',16,6,3,3,4,8,50,'Frenzy','GM','ASD'],
 ['Khorngor',2,6,3,3,4,9,70,'Horns, Juggernaut, Jump Up, Thick Skull','GSM','APD'],
 ['Bloodseeker',4,5,4,4,6,10,105,'Frenzy','GSM','AD'],
 ['Bloodspawn',1,5,5,4,6,9,160,'Claws, Frenzy, Loner (4+), Mighty Blow, Unchannelled Fury','SM','GA',1]]),
'lizardmen':R_('Lizardmen',70,1,'','Lustrian Superleague',[
 ['Skink Lineman',16,8,2,3,4,8,60,'Dodge, Stunty','A','GPSD'],
 ['Chameleon Skink',2,7,2,3,3,8,70,'Dodge, On the Ball, Shadowing, Stunty','AP','GSD'],
 ['Saurus Blocker',6,6,4,5,6,10,90,'Juggernaut, Unsteady','GS','A'],
 ['Kroxigor',1,6,5,5,6,10,140,KROX,'S','GA',1]]),
'necromantic-horror':R_('Necromantic Horror',70,0,'Masters of Undeath','Sylvanian Spotlight',[
 ['Zombie Lineman',16,4,3,4,6,9,40,'Eye Gouge, Regeneration, Unsteady','GD','AS'],
 ['Ghoul Runner',2,7,3,3,3,8,75,'Dodge, Regeneration','GA','PSD'],
 ['Wraith',2,6,3,3,null,9,85,'Block, Foul Appearance, No Ball, Regeneration, Sidestep','GS','AD'],
 ['Flesh Golem',2,4,4,4,6,10,110,'Regeneration, Stand Firm, Thick Skull, Unsteady','GS','AD'],
 ['Werewolf',2,8,3,3,3,9,120,'Claws, Frenzy, Regeneration','GA','PSD']]),
'night-goblins':R_('Night Goblins',70,1,'Bribery and Corruption','Underworld Challenge',[
 ['Night Goblin Lineman',16,6,2,3,4,8,45,'Dodge, Right Stuff, Shadowing, Stunty, Taunt','AD','GPS'],
 ['Squig Herder',2,6,2,3,5,8,55,'Disturbing Presence, Dodge, Fend, Squig Restraint, Stunty','AD','GPS'],
 ['Squig Wrangler',2,3,7,3,null,8,70,'Ball & Chain, No Ball, Squig Rage, Stunty','SD','GA'],
 ['Squig Hopper',2,7,3,3,4,8,80,'Dodge, Jump Up, Monstrous Mouth, Pogo, Squig Rage','AD','GPS'],
 ['Cave Squig',2,6,4,3,null,9,85,'Frenzy, Jump Up, Monstrous Mouth, No Ball, Pogo, Squig Rage','','GASD'],
 ['Trained Troll',1,4,5,5,5,10,115,TROLL_S,'S','GAP',1]]),
'norse':R_('Norse',60,1,'Favoured of Khorne','Chaos Clash, Old World Classic',[
 ['Norse Raider',16,6,3,3,4,8,50,'Block, Drunkard, Thick Skull, Unsteady','G','APS'],
 ['Beer Boar',2,5,1,3,null,6,20,'Dodge, No Ball, Pick-me-up, Stunty, Titchy','','A'],
 ['Norse Berserker',2,6,3,3,5,8,90,'Block, Frenzy, Jump Up','GS','AP'],
 ['Valkyrie',2,7,3,3,3,8,95,'Catch, Dauntless, Pass, Strip Ball','GAP','S'],
 ['Ulfwerener',2,6,4,4,6,9,105,'Frenzy, Unsteady','GS','A'],
 ['Yhetee',1,5,5,4,6,9,140,'Claws, Disturbing Presence, Frenzy, Loner (4+), Unchannelled Fury','S','GA',1]]),
'nurgle':R_('Nurgle',60,0,"Brawlin' Brutes, Favoured of Nurgle",'Chaos Clash',[
 ['Rotter Lineman',16,5,3,4,6,9,40,'Decay, Plague Ridden','GMD','AS'],
 ['Pestigor',2,6,3,3,4,9,70,'Horns, Plague Ridden, Regeneration, Steady Footing, Thick Skull','GSM','APD'],
 ['Bloater',4,4,4,4,6,10,110,'Disturbing Presence, Foul Appearance, Plague Ridden, Regeneration, Stand Firm, Unsteady','GSM','AD'],
 ['Rotspawn',1,4,5,5,6,10,140,'Disturbing Presence, Foul Appearance, Loner (4+), Mighty Blow, Pick-me-up, Plague Ridden, Really Stupid, Regeneration, Tentacles','S','GMD',1]]),
'ogre':R_('Ogre',70,1,"Brawlin' Brutes, Low Cost Linemen",'Badlands Brawl, Worlds Edge Superleague',[
 ['Gnoblar Lineman',16,5,1,3,4,6,15,'Dodge, Right Stuff, Sidestep, Stunty, Titchy','AD','G'],
 ['Ogre Blocker',5,5,5,4,5,10,140,'Bone Head, Mighty Blow, Thick Skull, Throw Team-mate','S','GAPD'],
 ['Ogre Runt Punter',1,5,5,4,4,10,145,'Bone Head, Kick Team-mate, Mighty Blow, Thick Skull','PS','GAD']]),
'old-world-alliance':R_('Old World Alliance',70,1,'','Old World Classic',[
 ['Human Lineman',16,6,3,3,4,9,50,'','G','AS'],
 ['Halfling Hopeful',3,5,2,3,4,7,30,'Dodge, Right Stuff, Stunty','A','GS'],
 ['Human Catcher',1,8,3,3,4,8,75,'Catch, Dodge','GA','PS'],
 ['Human Thrower',1,6,3,3,3,9,75,'Pass, Sure Hands','GP','AS'],
 ['Human Blitzer',1,7,3,3,4,9,85,'Block, Tackle','GS','A'],
 ['Dwarf Lineman',3,4,3,4,5,10,70,'Block, Defensive, Thick Skull','GD','S'],
 ['Dwarf Runner',1,6,3,3,4,9,80,'Sprint, Sure Hands, Thick Skull','GP','AS'],
 ['Dwarf Blitzer',1,5,3,4,4,10,100,'Block, Diving Tackle, Tackle, Thick Skull','GS','P'],
 ['Troll Slayer',1,5,3,4,5,9,95,'Block, Dauntless, Frenzy, Hatred (Troll), Thick Skull','GS','A'],
 ['Altern Forest Treeman',1,2,6,5,5,11,120,'Loner (4+), '+ALTERN,'S','GAP',1],
 ['Ogre',1,5,5,4,5,10,140,OGRE3,'S','GA',1]],1),
'orc':R_('Orc',60,1,"Brawlin' Brutes, Team Captain",'Badlands Brawl',[
 ['Orc Lineman',16,5,3,3,4,10,50,'','GS','AD'],
 ['Goblin Lineman',4,6,2,3,4,8,40,'Dodge, Right Stuff, Stunty','AD','GPS'],
 ['Orc Thrower',2,6,3,3,3,9,75,'Pass, Sure Hands','GP','ASD'],
 ['Orc Blitzer',2,6,3,3,4,10,85,'Block, Break Tackle','GS','AD'],
 ['Big Un Blocker',2,5,4,4,6,10,95,'Mighty Blow, Taunt, Thick Skull, Unsteady','GS','AD'],
 ['Troll',1,4,5,5,5,10,115,TROLL_L,'S','GAP',1]]),
'shambling-undead':R_('Shambling Undead',70,0,'Masters of Undeath','Sylvanian Spotlight',[
 ['Skeleton Lineman',16,5,3,4,6,8,40,'Regeneration, Thick Skull','G','ASD'],
 ['Zombie Lineman',16,4,3,4,6,9,40,'Eye Gouge, Regeneration, Unsteady','GD','AS'],
 ['Ghoul Runner',2,7,3,3,3,8,75,'Dodge, Regeneration','GA','PSD'],
 ['Wight Blitzer',2,6,3,3,5,9,95,'Block, Regeneration, Tackle, Thick Skull','GS','AD'],
 ['Mummy',2,3,5,5,6,10,125,'Mighty Blow, Regeneration','S','GA']]),
'skaven':R_('Skaven',50,1,'','Underworld Challenge',[
 ['Skaven Clanrat',16,7,3,3,4,8,50,'','GD','ASM'],
 ['Skaven Thrower',2,7,3,3,2,8,80,'Pass, Sure Hands','GP','ASMD'],
 ['Gutter Runner',2,9,2,2,4,8,85,'Dodge, Stab','GAD','SM'],
 ['Skaven Blitzer',2,8,3,3,4,9,90,'Block, Strip Ball','GS','AMD'],
 ['Rat Ogre',1,6,5,4,6,9,150,RATOGRE,'S','GAM',1]]),
'slann':R_('Slann',50,1,'','Lustrian Superleague',[
 ['Slann Lineman',16,6,3,3,4,9,60,'Pogo','G','AS'],
 ['Slann Catcher',2,7,2,2,3,8,80,'Diving Catch, On the Ball, Pogo, Very Long Legs','GA','PS'],
 ['Slann Blitzer',2,7,3,3,4,9,100,'Diving Tackle, Hit and Run, Jump Up, Pogo','GAS','P'],
 ['Kroxigor',1,6,5,5,6,10,140,KROX,'S','GA',1]]),
'snotling':R_('Snotling',70,1,'Bribery and Corruption, Low Cost Linemen, Swarming','Underworld Challenge',[
 ['Snotling Lineman',16,5,1,3,4,6,15,'Dodge, Insignificant, Right Stuff, Sidestep, Stunty, Titchy','AD','G'],
 ['Fun Hoppa',2,6,1,3,4,6,20,'Dodge, Pogo, Right Stuff, Sidestep, Stunty','AD','G'],
 ['Stilty Runna',2,6,1,3,4,6,20,'Dodge, Right Stuff, Sidestep, Sprint, Stunty','AD','G'],
 ['Fungus Flinga',2,5,1,3,4,6,30,'Bombardier, Dodge, Right Stuff, Secret Weapon, Sidestep, Stunty, Titchy','APD','G'],
 ['Pump Wagon',2,5,5,5,6,9,100,'Dirty Player, Juggernaut, Mighty Blow, Really Stupid, Stand Firm','SD','GA'],
 ['Trained Troll',2,4,5,5,5,10,115,TROLL_S,'S','GAP',1]]),
'tomb-kings':R_('Tomb Kings',60,0,'Masters of Undeath','Sylvanian Spotlight',[
 ['Skeleton Lineman',16,5,3,4,6,8,40,'Regeneration, Thick Skull','G','ASD'],
 ['Tomb Kings Thrower',2,6,3,4,3,9,65,'Pass, Regeneration, Sure Hands, Thick Skull','GP','ASD'],
 ['Tomb Kings Blitzer',2,6,3,4,5,9,85,'Block, Regeneration, Thick Skull','GS','AD'],
 ['Tomb Guardian',4,4,5,5,6,10,115,'Brawler, Decay, Regeneration','S','GA']]),
'underworld-denizens':R_('Underworld Denizens',70,1,'Bribery and Corruption','Underworld Challenge',[
 ['Goblin Lineman',16,6,2,3,4,8,40,'Dodge, Right Stuff, Stunty','AMD','GPS'],
 ['Snotling Lineman',6,5,1,3,4,6,15,'Dodge, Insignificant, Right Stuff, Sidestep, Stunty, Titchy','AMD','G'],
 ['Skaven Clanrat',3,7,3,3,4,8,50,'Animosity (Goblin)','GMD','AS'],
 ['Skaven Thrower',1,7,3,3,2,8,80,'Animosity (Goblin), Pass, Sure Hands','GPM','ASD'],
 ['Gutter Runner',1,9,2,2,4,8,85,'Animosity (Goblin), Dodge, Stab','GAMD','S'],
 ['Skaven Blitzer',1,8,3,3,4,9,90,'Animosity (Goblin), Block, Strip Ball','GSM','AD'],
 ['Rat Ogre',1,6,5,4,6,9,150,RATOGRE,'SM','GA',1],
 ['Troll',1,4,5,5,5,10,115,TROLL_L,'SM','GAP',1]],1),
'vampire':R_('Vampire',60,1,'Masters of Undeath','Sylvanian Spotlight',[
 ['Thrall Lineman',16,6,3,3,4,8,40,'','G','AS'],
 ['Vampire Runner',2,8,3,2,3,8,100,'Bloodlust (2+), Hypnotic Gaze, Regeneration','GA','PS'],
 ['Vampire Thrower',2,6,4,2,2,9,110,'Bloodlust (2+), Hypnotic Gaze, Pass, Regeneration','GAP','S'],
 ['Vampire Blitzer',2,6,4,2,4,9,110,'Bloodlust (3+), Hypnotic Gaze, Juggernaut, Regeneration','GAS',''],
 ['Vargheist',1,5,5,4,6,10,150,'Bloodlust (3+), Claws, Frenzy, Loner (4+), Regeneration','S','GA',1]]),
'wood-elf':R_('Wood Elf',50,1,'','Elven Kingdom League, Woodland League',[
 ['Wood Elf Lineman',16,7,3,2,3,8,65,'','GA','S'],
 ['Wood Elf Thrower',2,7,3,2,2,8,85,'Pass, Safe Pair of Hands','GAP','S'],
 ['Wood Elf Catcher',2,8,2,2,3,8,90,'Catch, Dodge, Sprint','GA','PS'],
 ['Wardancer',2,8,3,2,3,8,130,'Block, Dodge, Leap','GA','PS'],
 ['Loren Forest Treeman',1,2,6,5,5,11,120,'Loner (4+), Mighty Blow, Stand Firm, Strong Arm, Take Root, Thick Skull, Throw Team-mate','S','GA',1]],1),
};
const TEAM_KEYS=Object.keys(TEAMS).sort((a,b)=>TEAMS[a].n.localeCompare(TEAMS[b].n));
const hasRule=(t,r)=>!!t&&t.rules.split(', ').includes(r);

/* Skills by category (BB2025). Elite: Block, Dodge, Guard, Mighty Blow. */
const SKILLS={
 G:['Block','Dauntless','Fend','Frenzy','Kick','Pro','Steady Footing','Strip Ball','Sure Hands','Tackle','Taunt','Wrestle'],
 A:['Catch','Defensive','Diving Catch','Diving Tackle','Dodge','Hit and Run','Jump Up','Leap','Safe Pair of Hands','Sidestep','Sprint','Sure Feet'],
 S:['Arm Bar','Brawler','Break Tackle','Bullseye','Grab','Guard','Juggernaut','Mighty Blow','Multiple Block','Stand Firm','Strong Arm','Thick Skull'],
 P:['Accurate','Cannoneer','Cloud Burster','Dump-off','Give and Go','Hail Mary Pass','Leader','Nerves of Steel','On the Ball','Pass','Punt','Safe Pass'],
 M:['Big Hand','Claws','Disturbing Presence','Extra Arms','Foul Appearance','Horns','Iron Hard Skin','Monstrous Mouth','Prehensile Tail','Tentacles','Two Heads','Very Long Legs'],
 D:['Dirty Player','Eye Gouge','Fumblerooski','Lethal Flight','Lone Fouler','Pile Driver','Put the Boot In','Quick Foul','Saboteur','Shadowing','Sneaky Git','Violent Innovator']};
const CATN={G:'General',A:'Agility',S:'Strength',P:'Passing',M:'Mutation',D:'Devious'};
const ELITE=new Set(['Block','Dodge','Guard','Mighty Blow']);
const normSk=s=>String(s||'').toLowerCase().replace(/\(.*?\)/g,'').replace(/[^a-z]/g,'');
const SKCAT={};for(const [c,l] of Object.entries(SKILLS))for(const s of l)SKCAT[normSk(s)]=c;
const skAccess=(pos,s)=>{const c=SKCAT[normSk(s)];if(!c||!pos)return null;if((pos.pri||'').includes(c))return 'P';if((pos.sec||'').includes(c))return 'S';return null};

/* ---------- One-off tournament rulesets ---------- */
/* EuroBowl 2026 final ruleset (#euro26, Warsaw 17-18 Oct 2026), transcription checked against bbtc.pl. */
const EB={id:'eb26',name:'EuroBowl 2026',short:'EuroBowl 2026',
 tiers:{1:{tb:1070,sg:120,ff:10},2:{tb:1070,sg:140,ff:20},3:{tb:1080,sg:160,ff:30},4:{tb:1100,sg:190,ff:30},5:{tb:1120,sg:220,ff:30,vet:50,leg:100},6:{tb:1140,sg:240,ff:40,vet:40,leg:80},7:{tb:1150,sg:270,ff:50,vet:40,leg:80}},
 tierOf:{'old-world-alliance':1,'orc':1,'wood-elf':1,'amazon':2,'skaven':2,'underworld-denizens':2,'dark-elf':3,'high-elf':3,'human':3,'lizardmen':3,'shambling-undead':3,'vampire':3,'necromantic-horror':4,'norse':4,'nurgle':4,'slann':4,'tomb-kings':4,'chaos-chosen':5,'chaos-dwarf':5,'dwarf':5,'elven-union':5,'imperial-nobility':5,'snotling':5,'black-orc':6,'bretonnian':6,'chaos-renegade':6,'gnome':6,'goblin':6,'halfling':6,'khorne':6,'ogre':7},
 vets:['Akhorne the Squirrel','Barik Farblast','Bilerot Vomitflesh','Eldril Sidewinder','Fungus the Loon','Glart Smashrip','Gloriel Summerbloom','Grashnak Blackhoof','Grim Ironjaw','Grombrindal','Guffle Pusmaw','Helmut Wulf','Josef Bugman','Karla von Kill','Kiroth Krakeneye','Max Spleenripper','Nobbla Blackwart','Puggy Baconbreath','Rashnak Backstabber','Rodney Roachbait','Rowana Forestfoot','Rumbelow Sheepskin','Scrappa Sorehead','Scyla Anfingrimm','Skrull Halfheight','Swiftvine Glimmershard','The Black Gobbo','The Mighty Zug','Thorsson Stoutmead','Varag Ghoul-Chewer','Willow Rosebark','Withergrasp Doubledrool','Zzharg Madeye'],
 legs:['Deeproot Strongbranch','Grak & Crumbleberry','Ivar Eriksson','Kreek Rustgouger','Lord Borak','Lucien & Valen Swift','Maple Highgrove','Ripper Bolgrot','Skitter Stab-Stab','Skrorg Snowpelt','Zolcath the Zoat'],
 banned:['Bomber Dribblesnot','Cindy Piewhistle','Dribl & Drull','Estelle La Veneaux','Griff Oberwald',"H'thark",'Hakflem Skuttlespike','Ivan Deathshroud','Jeremiah Kool','Jordell Freshbreeze',"Morg 'n' Thorg",'Roxanna Darknail'],
 ind:['dodgy','kegs','bribes','chef','mortuary','plague','rookies','mascot','wapo','weather']};
/* NAF World Cup 2027 Rules Pack v3.0 (draft, 28 Oct 2026), per-team values from bbtc.pl "World Cup 2027 v3.0". [gold k, SPP] */
const WC={id:'wc27',name:'World Cup 2027 (Rules Pack v3.0)',short:'World Cup 2027',
 teams:{'amazon':[1100,44],'black-orc':[1180,72],'bretonnian':[1160,66],'chaos-chosen':[1140,66],'chaos-dwarf':[1200,66],'chaos-renegade':[1160,72],'dark-elf':[1100,44],'dwarf':[1200,72],'elven-union':[1140,52],'gnome':[1180,60],'goblin':[1180,72],'halfling':[1180,72],'high-elf':[1100,44],'human':[1100,52],'imperial-nobility':[1140,66],'khorne':[1200,66],'lizardmen':[1140,44],'necromantic-horror':[1160,52],'norse':[1200,60],'nurgle':[1100,60],'ogre':[1200,72],'old-world-alliance':[1100,44],'orc':[1100,52],'shambling-undead':[1100,52],'skaven':[1100,52],'slann':[1160,52],'snotling':[1100,66],'tomb-kings':[1140,60],'underworld-denizens':[1100,52],'vampire':[1200,52],'wood-elf':[1100,44]},
 ind:['mascot','kegs','bribes','rookies','chef']};
const IND={
 dodgy:{n:'Biased Referee: Dodgy League Rep',c:()=>120,max:1},
 kegs:{n:"Blitzer's Best Kegs",c:()=>50,max:2},
 bribes:{n:'Bribes',c:t=>hasRule(t,'Bribery and Corruption')?50:100,max:3},
 chef:{n:'Halfling Master Chef',c:t=>t.leagues.includes('Halfling Thimble Cup')?100:300,max:1},
 mortuary:{n:'Mortuary Assistant',c:()=>100,max:1,ok:t=>hasRule(t,'Masters of Undeath'),why:'Masters of Undeath teams only'},
 plague:{n:'Plague Doctor',c:()=>100,max:1,ok:t=>hasRule(t,'Favoured of Nurgle')||hasRule(t,'Favoured of (choose)'),why:'Favoured of Nurgle teams only'},
 rookies:{n:'Riotous Rookies',c:()=>100,max:1,ok:t=>hasRule(t,'Low Cost Linemen'),why:'Low Cost Linemen teams (Ogres, Snotlings) only'},
 mascot:{n:'Team Mascot',c:()=>25,max:1},
 wapo:{n:'Wandering Apothecaries',c:()=>100,max:2},
 weather:{n:'Weather Mage',c:()=>25,max:1}};
const RULESETS={eb26:EB,wc27:WC};
