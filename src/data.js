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
/* Short race introductions for the race pages: [background, how the team plays]. Written for this site. */
const RACE_LORE={
"amazon":["Fierce warrior women from the steaming jungles of Lustria, raised on hunting, river raids and ritual contests that make a Blood Bowl pitch look tame. They take the field painted for war and treat every match as a test of honour.", "A quick, agile team where nearly everyone starts with Dodge. Low armour means they win by staying slippery rather than by trading blocks."],
"black-orc":["The biggest, meanest and best-armoured of all greenskins, Black Orcs believe the ball is something you carry only after everyone near it has been flattened. Their goblin hangers-on do the running, mostly because nobody else will.", "A slow, crushing team: hard-hitting Black Orcs and a Troll up front, with cheap goblins to scamper after the ball and soak up hits."],
"bretonnian":["Noble knights from the land of chivalry, chasing glory on the pitch the way their ancestors chased it on the battlefield. Their squires do the grunt work while the knights strike heroic poses and, now and then, a heroic block.", "Plenty of linemen with Wrestle to tie the opposition down, backed by a few well-armoured knights who are braver than their size suggests."],
"chaos-chosen":["Warriors who have pledged themselves to the Dark Gods and been rewarded with horns, scales and an unhealthy love of violence. Beastmen fill out the ranks, and a monster or two is usually chained up on the sidelines.", "A strong, armoured bashing team that grows mutations as it gains experience. Slow to score, but brutal once the opposition is on the ground."],
"chaos-dwarf":["Stout, tusked smiths from the dark plains who worship a bull-headed fire god and run their society on slave labour. They bring their hobgoblin servants along to make up the numbers and to be blamed when things go wrong.", "Tough, slow Chaos Dwarf blockers form the wall, Bull Centaurs provide surprising speed and power, and cheap hobgoblins fill the gaps."],
"chaos-renegade":["Deserters, exiles and turncoats from every race, bound together by a shared taste for mayhem and the favour of Chaos. No two Renegade teams look the same, and few of their players are on speaking terms.", "A mixed bag: human core players with one of almost everything else, including several big monsters. Flexible but hard to master."],
"dark-elf":["Cruel and calculating elves from a cold northern land, who play Blood Bowl the way they wage war: with precision, cunning and a blade hidden somewhere. Witch Elves and Assassins make sure nobody forgets the second part.", "An elf team with tougher linemen than the Elven Union. Agile and solid, able to play the ball or grind out a game, with dangerous specialists."],
"dwarf":["Stubborn, bearded and built like boulders, Dwarfs have played the game longer than almost anyone and hold grudges against most of them. Their engineers even found a way to bring a steamroller onto the pitch.", "A slow, very tough team that starts with lots of useful skills. They win by holding the line, wearing the opposition down and scoring late."],
"elven-union":["Proud elves who turned professional and made Blood Bowl a fashionable spectacle, complete with sponsorship deals and flowing hair. They consider bashing beneath them, and running rings around opponents a fine art.", "A fast passing team with excellent agility but light armour. They need to keep the ball moving and avoid getting caught in a brawl."],
"gnome":["Small, clever folk from the woods and hills who make up for their size with illusions, tame beasts and a healthy amount of trickery. They have convinced at least two treemen that this is all a good idea.", "Fragile gnomes and quick woodland foxes do the scoring while treemen anchor the line. Expect plenty of casualties, ideally the opponent's too."],
"goblin":["Goblins love Blood Bowl because it lets them bring things the rules never quite banned: bombs, chainsaws, pogo sticks and a whirling ball and chain. Most of it is as dangerous to them as to anyone else.", "A chaotic underdog team full of secret weapons and gimmicks, with Trolls for muscle. Unpredictable, very fragile and huge fun to watch."],
"halfling":["Cheerful little folk who mostly play for the post-match feast. What they lack in size, skill and armour they make up for with enthusiasm and a couple of very large tree friends.", "An underdog team. Halflings dodge, scramble and hope; the treemen do the heavy lifting. Winning is rare, which makes every win legendary."],
"high-elf":["Ancient, aristocratic elves from a distant island kingdom, convinced that their noble blood makes them the natural rulers of the pitch. Their players are graceful, skilled and very aware of it.", "An elf team with tougher linemen than the Elven Union and strong specialists, including powerful Dragon Princes and White Lions. Good at both passing and holding a line."],
"human":["The everyman team of the Old World: mercenaries, farmhands and hopeful local heroes, often with an Ogre bought in for muscle. What humans lack in specialism they make up for with flexibility.", "A balanced, all-round team that can run, pass or block as needed, led by a team captain. A good first team for new coaches."],
"imperial-nobility":["Blue-blooded nobles who play Blood Bowl as a gentleman's pastime, surrounded by bodyguards and retainers who take the hits on their behalf. Etiquette is strictly observed, right up until the first punch.", "A sturdy human team built around bodyguards who hold the line, with nobles who blitz and throw. Solid and steady rather than flashy."],
"khorne":["Followers of the Blood God, who care little whether the ball crosses the line so long as blood is spilled along the way. Their players are hulking marauders and frenzied daemon-touched warriors.", "A violent bashing team that hits hard and keeps hitting. Frenzy makes them dangerous but also easy to drag out of position."],
"lizardmen":["Cold-blooded servants of an ancient plan, the Lizardmen play with the patience of creatures who count time in centuries. Skinks dart about with the ball while saurus warriors flatten anything in their path.", "Strong saurus blockers and very fast skinks give a team with both muscle and speed, but few skills to start with."],
"necromantic-horror":["A travelling horror show of the dead and the cursed: shambling zombies, hungry ghouls, flesh golems and howling werewolves, all whipped on by a necromancer who just loves the attention.", "A powerful mid-weight team with good movement from ghouls and werewolves. Every player has Regeneration, but there is no apothecary."],
"night-goblins":["Goblins from deep under the mountains, half-mad on mushroom beer and accompanied by bouncing, biting cave squigs. They play in the dark whenever they can, and in the daylight they mostly squint.", "A cheap, fragile team that uses squigs for speed and teeth and a Troll for muscle. Fast, chaotic and easy to knock down."],
"norse":["Raiders from the frozen north who have discovered that Blood Bowl is a lot like a raid, but with better beer. Their berserkers, ulfwerener and even their beer boars arrive for the match already in a fighting mood.", "An aggressive, hard-hitting team with good skills from the start but light armour. They hit first and hope not to be hit back."],
"nurgle":["Cheerful followers of the Plague God, rotting, bloated and generously sharing their diseases with everyone on the pitch. Opposing teams often spend the week after a match in bed.", "A slow, very durable team that wears the opposition down with Disturbing Presence and Foul Appearance. No apothecary, but plenty of resilience."],
"ogre":["Huge, hungry and not particularly clever, Ogres play Blood Bowl because someone promised them food. The tiny gnoblars on the team are mostly there to be thrown, stepped on or occasionally eaten.", "A few enormous Ogres and a crowd of cheap, flimsy gnoblars. Devastating in a scrum, chaotic everywhere else."],
"old-world-alliance":["A team stitched together from the old allies of the Empire: humans, dwarfs and halflings, plus a treeman and an Ogre, playing under one banner. They argue constantly, but rarely on the pitch.", "A mixed team that can pick many different specialists. Flexible, but the players don't always work together as smoothly as a single race."],
"orc":["Greenskins love a good fight, and Blood Bowl is the best organised fight there is. Orc teams are loud, tough and happily violent, with a few goblins along to do the jobs orcs consider beneath them.", "A strong, well-armoured all-round team led by a team captain. Good at bashing, decent at running, and very forgiving to coach."],
"shambling-undead":["Raised from crypts and battlefields by a necromancer's art, these skeletons and zombies feel no pain and no fear. Mummies and wights lead them on, and the crowd's screams are just background noise.", "A tough, cheap team with strong mummies and fast ghouls. Every player has Regeneration, but there is no apothecary."],
"skaven":["Rat-men from the tunnels beneath the world, scheming, quick and ever eager to grow an extra limb if it helps. Their gutter runners are among the fastest players in the game.", "A very fast scoring team with good passing. Light armour means they hate long brawls; they would rather score in two turns and run."],
"slann":["Frog-like people from the jungles who leap rather than run, bouncing over opponents and blockers alike. They play with an easy-going style that hides how hard they are to pin down.", "An agile, mid-armoured team where almost everyone can leap over trouble. Good movement with a Kroxigor for muscle."],
"snotling":["The smallest and most enthusiastic team in the game. Snotlings swarm onto the pitch in their dozens, armed with stilts, fungus, hoppers and an occasional pump wagon held together with hope.", "A ridiculous underdog team: tiny, cheap and endless, backed by trolls and pump wagons. Winning is hard; causing chaos is easy."],
"tomb-kings":["Ancient kings of a desert empire, risen from their pyramids to reclaim past glories, this time on the Blood Bowl pitch. Their skeletal servants and towering tomb guardians remember nothing but obedience.", "A slow, sturdy team led by powerful Tomb Guardians. Every player has Regeneration, but there is no apothecary."],
"underworld-denizens":["An uneasy alliance of goblins, snotlings and skaven from the tunnels below, who share a love of warpstone and very little else. They usually argue about who gets the ball, and then lose it.", "A cheap, fast, mutating team with a mix of goblin and skaven specialists, plus a Troll or Rat Ogre. Fragile, but full of surprises."],
"vampire":["Aristocratic vampires and their enthralled servants, playing for sport, for blood and for the sheer amusement of watching mortals run. The thralls do the dull work; the vampires take the glory and the occasional bite.", "Powerful, skilled vampires with weak thralls, all on a hunger that can distract them at the worst moment. Strong but temperamental."],
"wood-elf":["Swift hunters and dancers from an enchanted forest, who glide over the pitch so fast that most opponents never lay a hand on them. A treeman from their woods guards the backfield.", "The fastest elf team, built around Wardancers and long passes. Light armour, so speed is their defence."]};
if(typeof LANG!=='undefined'&&LANG==='fi'&&typeof FI_LORE!=='undefined')Object.assign(RACE_LORE,FI_LORE);   // Finnish backgrounds (i18n/fi-21-lore.js)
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
/* Passing ranges: the range ruler as a grid (the Third Season chart the commissioner supplied, December 2026).
   Row = squares up or down from the thrower, column = squares across (0–13); the chart is the same both ways round.
   T thrower, Q quick pass, S short pass, L long pass, B long bomb, - out of range. Used by the Training ground,
   the passing range chart in the header and the Rules pages, so they always agree. */
const PASS_CHART=[
  'TQQQSSSLLLLBBB','QQQQSSSLLLLBBB','QQQSSSSLLLLBBB','QQSSSSSLLLBBB-','SSSSSSLLLLBBB-','SSSSSLLLLBBB--','SSSSLLLLLBBB--',
  'LLLLLLLLBBB---','LLLLLLLBBBB---','LLLLLBBBBB----','LLLBBBBBB-----','BBBBBBB-------','BBBBB---------','BBB-----------'];
const PASS_BANDS={Q:{n:'Quick pass',m:0},S:{n:'Short pass',m:-1},L:{n:'Long pass',m:-2},B:{n:'Long bomb',m:-3}};
const passBand=(dx,dy)=>{const x=Math.abs(dx),y=Math.abs(dy);if(x>13||y>13)return '';const c=PASS_CHART[y][x];return c==='-'?'':c};   // 'T','Q','S','L','B' or '' (out of range)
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
const BRIBERY=t=>hasRule(t,'Bribery and Corruption');
/* Prices and limits checked against bbtc.pl (EuroBowl 2026 and World Cup 2027 v3.0 rulesets, December 2026).
   Bribery and Corruption teams: Bribes 50k (up to 6) and the Dodgy League Rep for 80k. */
const IND={
 dodgy:{n:'Biased Referee: Dodgy League Rep',c:t=>BRIBERY(t)?80:120,max:1},
 kegs:{n:"Blitzer's Best Kegs",c:()=>50,max:2},
 bribes:{n:'Bribes',c:t=>BRIBERY(t)?50:100,max:3,mx:t=>BRIBERY(t)?6:3},
 chef:{n:'Halfling Master Chef',c:t=>t&&t.n==='Halfling'?100:300,max:1},
 mortuary:{n:'Mortuary Assistant',c:()=>100,max:1,ok:t=>hasRule(t,'Masters of Undeath'),why:'Masters of Undeath teams only'},
 plague:{n:'Plague Doctor',c:()=>100,max:1,ok:t=>hasRule(t,'Favoured of Nurgle')||hasRule(t,'Favoured of (choose)'),why:'Favoured of Nurgle teams only'},
 rookies:{n:'Riotous Rookies',c:()=>150,max:1,ok:t=>hasRule(t,'Low Cost Linemen'),why:'Low Cost Linemen teams (Ogres, Snotlings) only'},
 mascot:{n:'Team Mascot',c:()=>25,max:1},
 wapo:{n:'Wandering Apothecaries',c:()=>100,max:2,ok:t=>!t||t.apo!==0,why:'not for teams that can’t hire an Apothecary'},
 weather:{n:'Weather Mage',c:()=>25,max:1}};
const indMax=(d,t)=>d.mx&&t?d.mx(t):d.max;
/* Custom budget: no tournament pack; the coach sets the treasury (e.g. 1600k) and extra skills are paid from it at the league's advancement values. */
const CUSTOM={id:'custom',name:'Custom budget (set your own treasury)',short:'Custom budget',ind:Object.keys(IND),dflt:1000};
const RULESETS={eb26:EB,wc27:WC,custom:CUSTOM};
