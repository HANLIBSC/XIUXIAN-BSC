# Wenshan · XIUXIAN-BSC

[中文版](README.md)　·　[Download the complete game](https://github.com/HANLIBSC/XIUXIAN-BSC/archive/refs/heads/main.zip)　·　[Watch ten seconds of gameplay](docs/media/gameplay.mp4)　·　[Start playing](#start-playing)

**A desktop 3D cultivation sandbox. You begin at sixteen. By the time you grow old, the ships will still be sailing and your first student may have students of her own.**

![Flying a sword over the clouds towards the long stairs of the Cloud Capital](docs/media/cloud-capital.jpg)

Drop below the bridges of the Cloud Capital and look for a ship carrying timber. Follow it far enough and you might find the unfinished end of a sky bridge. You can help lay the next span, escort another shipment or turn back to defend your school. By the time you return, the road may be open and a different banner may be flying over the gate.

In Wenshan, a *sect* is a school of martial and spiritual practice that also governs territory. A *spirit vein* feeds its power. A school can lose the vein beneath its own city while its students still hold the walls. One young disciple can remember the lesson you taught her long after you have returned in a different body.

The download includes the client, local server, models, textures, music and effects. Characters using the same local server inhabit one world. The game interface is in Simplified Chinese. This guide pairs the important actions with their Chinese labels. You can play without a wallet, tokens, an online AI account or a modeling service. Optional seals use read-only verification on BSC mainnet.

## Find your way

| Goal | Sections on this page |
| --- | --- |
| Play for the first time | [Setup and previews](#start-playing) · [Controls](#controls) · [Your first life](#from-sixteen-to-ascension) |
| See what the simulation can do | [The fall of Danyue](#the-last-24-turns-of-danyue) · [Teaching across lives](#how-a-student-recognizes-you) |
| Become a leader | [Joining and founding sects](#from-novice-to-sect-leader) · [Field command](#lead-an-expedition) |
| Understand the economy | [Convoys and construction](#follow-a-shipment-to-the-bridge) · [Simulated taxes](#where-the-simulated-tax-goes) |
| Explore | [Halls and wonders](#inside-the-cloud-capital) · [World generation](#how-the-world-grows) · [Agent decisions](#how-cultivators-and-sects-decide) |
| Check a receipt | [Issue and export](#issue-a-wenshan-seal) · [Signing and verification](#how-signing-and-verification-work) |
| Develop | [Build and verify](#build-and-verify) · [Code map](#where-to-change-a-rule) · [Troubleshooting](#troubleshooting) · [Licensing](#assets-and-licensing) |

## Start playing

Use **Node.js 24** and a desktop browser with **WebGL 2**. Run `node --version` in a terminal and look for a version starting with `v24`. You can get Node from [nodejs.org](https://nodejs.org/).

**With a ZIP download**　Extract the [complete game](https://github.com/HANLIBSC/XIUXIAN-BSC/archive/refs/heads/main.zip) to a writable folder. Open a terminal in the directory containing `start.mjs`, `art` and `runtime`. Run

```sh
node start.mjs
```

**With Git**　Start from a directory where you want to keep the game.

```sh
git clone https://github.com/HANLIBSC/XIUXIAN-BSC.git
cd XIUXIAN-BSC
node start.mjs
```

Choose one method. The first run assembles about 300 MB of local content into `play/index.html`. When the terminal displays `问山  http://127.0.0.1:5828/`, leave it open and use a link below. **These links point to your computer.** GitHub serves the download. Your running copy serves the game.

| Entry | First move | What persists |
| --- | --- | --- |
| [Persistent world](http://127.0.0.1:5828/) | Press Enter, name your character and use M to find Nanpu and Qingfeng Ferry | The server saves your world and character |
| [Cloud Capital](http://127.0.0.1:5828/#sky-1) | Follow the stairs, switch paths with the number keys and hide the interface with I | Scenic preview |
| [Trade](http://127.0.0.1:5828/#trade) | Press E to escort, wait six seconds, press 5 twice and check the ledger with 4 | A separate economy with optional receipts |
| [Letters](http://127.0.0.1:5828/#letters) | Accept the applicant, teach the first sword art and choose 推演 4 年 | Advances the preview alone |
| [Chronicle](http://127.0.0.1:5828/#annals) | Read 丹月剑宗兴亡记 and open the founder's biography | Opens after 136 simulated turns |
| [Sects](http://127.0.0.1:5828/#sect) | Open T and find your first assignment on the main street | Try a promotion or found a school |
| [Siege](http://127.0.0.1:5828/#battle) · [Vein dispute](http://127.0.0.1:5828/#vein) | H follows fighters. Return to your own rider and choose Z or X | Repeatable combat preview |
| [Woodland](http://127.0.0.1:5828/#forest) · [Cliffs](http://127.0.0.1:5828/#cliff) | Skim the canopy or fly beside the rocks. Drag to look around | Flight preview |

For a first minute with the game, start with Trade. For a story about two people, start with Letters. When you want the results to last, use the persistent entry without a `#` suffix.

## The last 24 turns of Danyue

**It took Luo Xinqin forty minutes to found her own school. She lost it in twelve.** Those durations count from her departure at 30 seconds per turn. The following events came from a fresh world running without player intervention in this version.

| Turn | What happened | Where to check |
| ---: | --- | --- |
| 32 | Luo Xinqin felt she had caught up with her teacher and left the Yuchao Sword School | Her biography and teacher links |
| 112 | She founded Danyue Sword Sect in Qianshan with three squads. A sword tower on the southwest slope cost 4 timber and 2 grain to start | Founding and construction entries in the sect history |
| 116 | Qi Tingxi, also convinced of having caught up with a teacher, left Danyue | The departure entry |
| 128 | Zhaoque captured the spirit vein. Danyue still held the city | The struggle for Qianshan in the chronicle |
| 132 | Six squads still guarded the city. The mine belonged to the enemy | The garrison and province snapshot |
| 136 | Zhaoque took the city and stationed three squads there. Danyue lost its last province. Only the foundations of its tower remained | The fall, transfer of control and ruin entries |

![Qianshan snapshots show the vein changing hands at turn 128, eight turns before the city](docs/figures/qianshan.en.svg)

Look at turn 128. **Seven squads still held the walls, yet the defenders could no longer replenish their ore by mining.** They could use their stockpile. Once it ran out, a wall under construction would have to wait. The city battle still had its own outcome to resolve.

![The in-game chronicle at turn 136 with a link to Luo Xinqin and the preceding events](docs/media/annals.jpg)

Open the [chronicle preview](http://127.0.0.1:5828/#annals). Select 读《洛心琴列传》 to trace the founder's teachers. Use 世家 to look for the tower, then 御剑到千山洲 to see who holds the province. You can also [run the same experiment in a terminal](#reproduce-the-fall-of-danyue).

The preview opens at a revealing point in this run. There is no forced defeat on turn 136. A persistent world's history also reflects player decisions about allegiance, medicine, land and war.

## Controls

The table covers ordinary play. Use the top row of number keys. In a tour those keys may select camera paths instead. Check the current prompt.

| Key | Action | Detail |
| --- | --- | --- |
| W / S · A / D | Move forward or back, turn left or right | Inside a hall A and D sidestep |
| Drag · wheel | Steer, look up or down, change camera distance | Drag to take control during guided flight |
| Space · Q · Shift | Take off or climb, descend, accelerate | Space also times alchemy and lightning trials |
| P · E · F | Sheathe or call the sword, interact, navigate automatically | You can float after sheathing. Q descends. F exits a hall |
| M · N · L | Map, regional gazetteer, faction map | Find a place, inspect its stores, see who is fighting |
| R · B · Y | Cultivation, hall directory, sect palace | Use R to advance when you have enough cultivation |
| T · G | Sect affairs, current task or march order | Check your rank and distance to the target |
| O · U · J | Letters, world chronicle, personal journal | Private correspondence, public events, your own deeds |
| Z / X · K / C | Join attack or defense, strike or ward | K also attacks the mountain beast |
| 1 / 2 / 3 / 4 | Find a ship, bridge or wall, open the works ledger | Use E nearby to help |
| V · I · H · Esc | Change view, hide interface, help, close or pause | H follows fighters in combat previews. A menu pauses your aging while the world advances |

## From sixteen to ascension

At Nanpu you start at sixteen in the Qi Refining stage with one spirit stone and a lifespan of 80 years. Each year takes about 12 seconds of active play. Without extensions, sixteen to eighty takes about **12 minutes and 48 seconds**. Reading menus, hiding the tab or going offline pauses your aging. The local world has its own clock.

### Spend the first stone

| Choice | How | Effect |
| --- | --- | --- |
| Extend your life early | R, refine a stone, then fly through one golden light | 22 points plus at least 10 from the light cover the first 30-point breakthrough |
| Open the mountain | M, 玄天观, approach and press E to repair the cloud gate | Gain 12 points and open the route to Floating Mountain for others |
| Give a first lesson | O, accept a student and select an art | The student gains 8 points. The lesson enters the lineage record |
| Found a school | T as an unaffiliated cultivator, choose a free site | Take responsibility for a new school and its reserves |
| Leave a teaching | At Foundation stage bring a stone to 听松书院 and name a method | Later students can learn it for 4 extra points per light |

Collecting a third light earns a stone, and so does every third light thereafter. A light picked up by another player needs time to recover. Port seals, academy training and an active signal can increase the yield.

### A route you can follow

1. **Nanpu to Qingfeng Ferry 青枫渡.** Choose it on M and press E nearby. Taking two herbs adds 2 corruption. Uprooting four adds 18. The field holds 12. With two free spaces you can plant one herb to grow two, gain 6 cultivation and remove 7 corruption.
2. **Head to Danxia Valley 丹霞谷.** Two herbs start a batch. Press Space as the white line crosses the gold zone. An ordinary pill gives 19 cultivation and 6 corruption. A fine pill gives 36 and 1. At 洗心泉 you can clear up to 24 corruption every 18 seconds.
3. **Return to Tianshu Port 天枢港.** Fly through five rings in order within 56 seconds for 20 cultivation. Until all four port seals are lit, a successful run or a donation of one stone lights a seal. Each gives 8% more sword speed to the world. All four double herb regeneration.
4. **Choose a port teacher.** 金衡 adds 3 cultivation per light. 陆隐 increases collection range. 绛书 lets you spend 6 cultivation to light a signal that adds 3 per light for everyone for 60 seconds. Try K against the beast at 伏魔峰.
5. **Take the cloud gate to Floating Mountain 悬空山.** If someone has repaired the gate, use it. Meditating on the sword there gives 28 cultivation and eight more years once per life. At Spirit Transformation, return with 112 cultivation and time three consecutive lightning strikes to ascend.

![Cultivation costs of 30, 45, 65, 88 and 112 add up to 340 points](docs/figures/realms.en.svg)

Each of the first four breakthroughs adds 14 years, raising your limit from 80 to 136. Floating Mountain can bring it to 144. The 340-point total excludes other expenses such as lessons and signals.

You can also carve a wish and retire at 长明祠. Retirement, the end of your lifespan and ascension each conclude this life. The next character starts young with fresh possessions and cultivation. The world carries on.

## How a student recognizes you

Open [Letters](http://127.0.0.1:5828/#letters) and find the applicant's province. Select 查看当时的记录 to see the underlying event before answering. The record stores the character's location, age, stage and cultivation at that time. A move or breakthrough cannot rewrite an old letter.

**Try following a teaching across three generations.**

1. Choose 收下这个徒弟 to accept. You can have three living personal disciples at once. Your sect's military roster is separate.
2. Open 第一堂课学什么？ and confirm 听风剑法, the Wind Listening Sword Art. The lesson costs one stone if available, otherwise 6 cultivation. Your student gains 8 points at once. A student's first art can only be chosen once.
3. In this preview, choose 推演 4 年 to advance 16 turns. Read the new letters and put the lesson, breakthrough and next generation in order. This fast-forward button is exclusive to the preview.
4. To test recognition, close the inbox and use M to reach 长明祠. Press E, retire, confirm and choose a different name for the next life. Open O again. A surviving disciple will use your former name and a shared memory to identify you.
5. Choose 和徒弟相认 to acknowledge the relationship. If you passed on an art, 接回功法 lets you reclaim it for 8 cultivation once per teaching. A deceased student's letters remain readable but cannot be answered. Eligible teachings can still be recovered from the record.

![Lu Shuhan reports passing the Wind Listening Sword Art to Fu Shizhu. Three related records are available below the letter](docs/media/legacy.jpg)

In this run Lu Shuhan learned the sword art at turn 0, reached Foundation at turn 8 and wrote at turn 12 that she had taught Fu Shizhu. The letter links to the new student's biography. Another teacher, another lesson or an intervening war can change what arrives next.

| First lesson | Long-term effect | When to consider it |
| --- | --- | --- |
| 听风剑法 · Wind Listening Sword | One extra cultivation point each NPC year | A student trying to reach a breakthrough |
| 回风护身诀 · Returning Wind Ward | Prevents one fatal battle injury | A disciple on a contested border |
| 静心诀 · Quiet Mind | Reduces pressure to leave by 2 each year | A community facing shortages or internal conflict |

You can answer a request for medicine by sending an herb. The student gains 4 cultivation and some relief from the pressures driving them away. If they ask about leaving, you can counsel patience or support their departure. Requests about injury and departure can expire after 12 turns or become obsolete when circumstances change.

### Other ties that outlast a life

Press U for the chronicle. 本纪 collects world events, 世家 follows sect histories, 列传 contains biographies and 前缘 shows your inherited ties. You can make up to eight of these ties per life.

- Give an eligible cultivator one spirit stone. They gain 12 cultivation now. In a later life you can collect a teaching worth 12 from the record.
- Take 6 cultivation from someone who has enough to lose it. You gain 6 immediately. You may have to spend 6 to resolve the grievance before their sect will accept you in another life.
- The public chronicle keeps a selection of major stories. Follow a person, a sect or your private correspondence for more detail.

## From novice to sect leader

Press **T** to inspect existing schools, leaders, sites and doctrines. Join one and follow the central street at its gate. Move within 9 distance units of a task and use **G** to complete it. Press G again to take a promotion when eligible. Your training also changes the school's resources.

| Current rank | Assignment | Merit gained | Total needed | Effect, subject to capacity |
| --- | --- | ---: | ---: | --- |
| Outer disciple | 巡守山门 · Patrol | 1 | 1 | Deliver 14 grain |
| Inner disciple | 演武击鼓 · Drill | 2 | 3 | Add 4 apprentices |
| Direct disciple | 温养灵脉 · Tend the vein | 3 | 6 | Add 12 energy |
| Elder | 授印问剑 · Review the disciples | 4 | 10 | Add 38 grain and 21 energy |

Only one player can hold the leadership. If another player arrives first, you can remain an elder or leave to establish your own sect. When assisting your school in a battle, your first five successful casts each grant 2 merit.

**Founding your own school.** As an unaffiliated cultivator, open T, select an available site, choose a doctrine and enter 2–8 Chinese characters, Latin letters or digits. Founding consumes one stone if available, otherwise 12 cultivation. You start with four squads of ten and 44 sect energy. Occupation, migration and warfare change which sites are free.

| Doctrine | Tradition | Distinctive structure | Favored destination |
| --- | --- | --- | --- |
| Sword | 剑宗 | Trial tower | Sword Snowpeak |
| Alchemy | 丹阁 | Herbal lodge | Hundred Herbs Valley |
| Defense | 道院 | Defensive belfry | Fusang Grove |
| Teaching | 玄门 | Observatory | Star Terrace |
| Commerce | 仙盟 | Merchant guildhall | City of Sails |
| Conquest | 剑派 | Sword forge | Abyss of Return |
| Meditation | 禅寺 | Bell cloister | Ancient Buddha Realm |
| Spirit taming | 灵谷 | Beast platform | Azure Dragon Strait |

Doctrine affects the main building, neighboring structures, spacing, workshops and political preferences. Workshops have their own construction history. A new ruler may inherit ruins from a defeated school. An academy method, a leadership seat and a private lesson each have separate rules.

## Lead an expedition

![Following an individual sword rider in an aerial battle above a forested province](docs/media/pursuit.jpg)

### You happen upon a war

Use L to find a live battle and come within 112 units of its center. **Z joins the attackers. X joins the defenders.** You cannot switch sides mid-battle, fight against your own sect or join a second battle while commanding an expedition.

- **K attacks.** Nearby enemies in front are preferred. Strikes are stronger within 50 units of the center. Nascent Soul or higher gives another bonus. Enemy wards reduce damage. Recovery takes four seconds.
- **C raises a ward.** Protect your side for three combat rounds. Wards cannot be stacked. Recovery takes seven seconds. Both actions share the same readiness timer.
- A battle runs on a 120-second clock and resolves rounds every three seconds. In previews H follows individual fighters through pursuit, evasion, strikes, hand signs and impacts. Formations, losses, momentum and player contributions all matter.

### You command the expedition

1. Open T and choose 收徒点兵. Select swordsmen, formation specialists or talisman users. Each ten-person squad costs 2 grain and 1 energy when recruited by the player leader. Keep 12 grain and 8 energy in reserve. You can add up to five squads in one recruitment and hold 26 in a province.
2. When conditions allow, convert 4 game animals into 8 grain. A site controlling its own vein can convert 2 ore into 6 energy. Battles and mobilization can lock a garrison.
3. Select 领军亲征, the departure province, target and **3 to 26 squads, or 30 to 260 fighters**. You cannot bring more than are stationed there. Follow the heading, use G to guide the group and issue the order within 145 units of the target.
4. Afterwards compare L for territory and U for losses and biographies. Part of the force stays to garrison captured territory. A defeated sect can recover while it still has land.

| Order | Requirement | Cost at departure | What a win changes |
| --- | --- | --- | --- |
| 夺脉 · Seize vein | Another party controls the target vein or it is free | 8 grain, 5 energy | Control the vein and prepare for a siege |
| 复脉 · Retake vein | Your own province lost its vein | 7 grain, 3 energy | Restore the ownership condition for extraction |
| 攻城 · Siege | You hold the vein beneath the target city | 12 grain, 8 energy | Take ownership and assume responsibility for defense |

## Follow a shipment to the bridge

[Start beside a ship](http://127.0.0.1:5828/#trade)　·　[Watch a silent, accelerated capture](docs/media/gameplay.mp4)

![A cargo ship carrying bridge supplies along a high-altitude route](docs/media/convoy.png)

### Escort a ship

Press **1** to find a ship, then again to change ships. Check the ports, cargo and remaining time in the lower left. Choose a voyage with well over six seconds left. Stay on your sword and press **E** to follow. When the timer reaches six seconds and 货物已护住 appears, the cargo is protected. Take control with W, A, S or D.

In the trade preview, **5** advances 30 seconds. Complete the six-second escort first, then press 5 twice. Fast-forward time cannot earn escort credit. Open **4** to check the arrival. A successful escorted arrival grants 1 cultivation and 1 stone. If you want this particular receipt, sign it before working at another site.

![Dispatch, six-second escort, delivery and construction, with eight spans completing the route](docs/figures/cargo.en.svg)

### Who owns the cargo in transit?

Stock leaves the source on dispatch. It enters the destination on arrival. When neighboring grain stocks differ by more than 12 and both sides meet reserve, route and storage conditions, one ship can take 8 grain out and another bring 4 timber back. Ordinary dispatch respects reserves of 18 grain, 14 timber and 2 ore. A bridge shipment delivers to the site stockpile.

| Voyage | Settlement |
| --- | --- |
| A rider completes six seconds of escort | The shipment is protected from theft. Eligible escorts receive credit on a normal arrival |
| An unguarded ship suffers a raid | Half of each resource arrives, rounded down |
| Either end is blockaded | The cargo returns to its source. Protection cannot reopen a route. No normal delivery reward |
| An ordinary warehouse lacks capacity | Excess goods go back to the sender |

### Work at two kinds of site

![A crane stands at the end of the completed portion of the bridge, where a rider can land with Q](docs/media/bridge-clean.png)

**Press 2 for a bridge.** Each span requires 4 timber, 2 ore and 2 grain. All eight need **32 timber, 16 ore and 16 grain**. With supplies in place and both ends open, press E by the crane to lay a span. The crane and walkable surface move forward. Use Q to land on a completed section and P to recall your sword. Once connected, subsequent voyages take 30 seconds instead of 60.

**Press 3 for a city wall.** The sect pays grain, timber and energy up front. Three construction stages then cost one ore each. Press E to help with a stage. The third upgrades the city. The sequence goes from an unwalled settlement to a stockade, a fortified town and an immortal capital. Ore shortages, a siege or a transfer of power can change the project.

![A rider visits a working city site with the crane and partially completed wall visible](docs/media/city-done.png)

Helping grants 1 cultivation. A player can help once per turn, and a site accepts one player contribution per turn. After working on the bridge, wait a turn before working on a wall. If no wall is available, advance the preview with 5 and try 3 again.

## Where the simulated tax goes

**The game simulates Flap volume and levies 1% on buys and 1% on sells.** The figures affect in-game accounts and construction. There is no live trading connection, collection account or treasury integration. Flap contracts are excluded from this repository.

In the trade preview open **4** and note the cumulative levy and available wages. Press **6** to simulate a buy of 1,000 and **7** to simulate a sale of 1,000. Watch the changes. The world can also generate turnover and pay builders when a turn rolls over.

![Two simulated transactions generate 20 units in tax. Works receive 7, the world fund 5, creators and operations 3 each, and reserves 2](docs/figures/levy.en.svg)

| Account | Share | These two trades alone | Current use |
| --- | ---: | ---: | --- |
| Bridge wages | 35% | 7.00 | Pays for automatic building |
| World fund | About 25% | 5.00 | Accounting, including rounding remainders |
| Creators | 15% | 3.00 | Accounting |
| Operations | 15% | 3.00 | Accounting |
| Reserve | 10% | 2.00 | Accounting |

Transactions use integer hundredths. Each levy rounds down to the nearest hundredth. Allocations use the cumulative levy. Starting at zero, 2,000 of turnover yields 20 of tax and 7 in wages. **A paid span costs 8, leaving a shortfall of 1.** With funds and supplies a crew can build one span per turn. Without enough wages villagers work every third turn measured from the start of the project. Players can contribute labor when materials are ready. Neither money nor labor can bypass a blockade or replace missing cargo.

## Inside the Cloud Capital

Repair the cloud gate at 玄天观 to reach Floating Mountain and 云上京, the Cloud Capital. The five outer beacons are at 万剑汀, 桃溪坞, 九叠瀑, 归潮海 and 云上京. The first person to light each earns 25 cultivation and removes up to 8 corruption. Later travelers can move between lit beacons.

At the lit capital, issue a weather decree lasting 60 seconds. Clear sky, sunset, rain, thunderstorms, snow and fog affect the shared sky. Listen for bamboo, streams, waterfalls, temple bells and the direction of nearby combat. I hides the interface and V changes your view.

### Walk into a hall

Press **B** and select a hall. At its entrance press **P** to sheathe your sword. Face the stairs and hold **W**. Approach the resident and press **E**. F takes you outside, where P recalls your sword. Try the [Taiwei Hall preview](http://127.0.0.1:5828/#hall-1).

Five districts contain **35 enterable halls**. Their residents and stories use **12 kinds of trial**. Each hall awards a prize once per life. These six examples show how success can benefit people outside.

| Hall and host | Trial | Shared effect |
| --- | --- | --- |
| 太微正殿 · 太微帝君 | Light nine linked lamps | Remove up to 4 corruption |
| 玉简阁 · 沈见微 | Restore the order of a fragmented verse | Refresh up to 3 waiting lights |
| 抱朴丹殿 · 容青禾 | Balance three medicinal ingredients | Grow up to 2 herbs at Qingfeng Ferry if space permits |
| 听雪剑堂 · 燕行霜 | Block strikes from four directions | Remove up to 2 health from the living mountain beast |
| 望舒台 · 许照夜 | Align three coupled star wheels | Refresh up to 5 lights |
| 沧渊水殿 · 敖清漪 | Rotate channels to route water to a field | Remove up to 6 corruption |

Other trials involve weighing jade, pairing seals, controlling heat, stepping between sword posts, tracing each star connection once and pouring between two vessels. Settlement checks the current field, beast and lights again. If someone has already handled the problem, you may clear corruption or leave your name instead.

### Eleven wonders

Visit [Sword Snowpeak](http://127.0.0.1:5828/#reach-1), the [Ancient Buddha Realm](http://127.0.0.1:5828/#reach-2) or [Fusang Grove](http://127.0.0.1:5828/#reach-7). In the persistent world follow the gazetteer's heading and height hints. Approach within 14 units of a glowing platform and press E. Its first visitor earns 3 stones. Other characters earn 1 on their first activation. Both earn 2 cultivation. Visiting the place favored by your tradition can replenish construction reserves at home.

The doctrine table lists the eight surface sites. Three more have separate spaces. Azure Dragon Strait leads to the Undersea Palace, the Abyss of Return to the Caverns and Star Terrace to the Outer Void. Light the formations inside, then F returns you to the departure point. End a march or flight trial and leave any hall before changing realms.

## How the world grows

### Why the same mountain looks different on your return

Terrain describes the elevation and shape of the ground. History describes who lived there and what they left behind.

1. **Coordinates.** Nanpu and the capital retain designed landscapes. Outside them, a square grid with 640 units per side indexes provinces. Integer coordinates and fixed seeds determine names, centers, heights, climate and wealth. Visiting east before west cannot reroll a coastline.
2. **Relief.** Ridges, valleys, cliffs, tree belts, branches and rock faces are built in layers. Nearby meshes receive more detail. Distant scenery simplifies and unused meshes are released. On returning, the game reconstructs the terrain and restores settlements, ruins and bridge progress.
3. **Settlement.** A new world starts with four ports. Players discover provinces and villagers also migrate. An ordinary candidate needs at least 15 households, 25 grain and ten turns since its previous migration. Six households leave with 18 grain. Wilderness crossings require more supplies and favorable conditions.
4. **Ecology.** Rain, canals and fields change water levels. Water and fertility affect woodland, woodland supports game, and game supports wolves. Residents choose among irrigation, planting, building, forestry and trade. Cutting trees can affect several later decisions.
5. **Player influence.** Descend near a settlement center to within about 32 units above its base. Restoration adds 16 woodland, 9 water and 2 cultivation. Gathering spends 12 woodland for two herbs and 1 cultivation. When eligible, donate one herb to a garrison to supply grain and treat wounded troops.

![Sampled elevation at Qianshan, cell (2,1), with the settlement center at (1326,625)](docs/figures/relief.en.svg)

Qianshan occupies cell (2, 1). Multiplying both coordinates by 640 gives a cell center of (1280, 640). The generator offsets each axis by an integer between −60 and 60. Here the offsets are (+46, −15), placing the town at **(1326, 625)**. The map samples the game's ground height on a 320 × 320 grid at two-unit intervals. Lighter tones indicate higher ground. Later construction is excluded from these samples.

| Climate | Base moisture | Fertility | Relief parameter |
| --- | ---: | ---: | ---: |
| Misty bamboo forest | 83 | 86 | 142 |
| Frozen ridge | 49 | 36 | 195 |
| Volcanic slopes | 29 | 39 | 174 |
| Peach blossom valley | 78 | 89 | 121 |
| Golden desert | 21 | 31 | 114 |
| Maple peaks | 67 | 72 | 161 |

These starting parameters feed the simulation. Current water, stores and households reflect local history. Exploration can continue outward and flight has no fixed altitude cap. Numeric precision, RAM, graphics memory and disk space constrain practical scale. New provinces combine local rules and existing assets without calling online modeling services.

### Three clocks

| Clock | Interval | While players are away |
| --- | --- | --- |
| Player lifetime | About 12 seconds of active play per year | Aging pauses |
| Settlements and ships | 30 seconds per turn, travel timed in seconds | The local service keeps running |
| NPCs and sects | Four turns per NPC year and council meeting | Characters may train, move, found sects, lose cities or disappear |

A stopped process or sleeping computer performs no background simulation. On resumption the clock catches up. Older time beyond 12 hours is aggregated, so individual battles cannot be reconstructed second by second. Each turn processes a rotating selection of up to 52 settlements. Visiting or trading can also trigger catch-up. Long-idle regions aggregate early ecological changes and resolve the latest 192 turns individually.

## How cultivators and sects decide

![The living roster grows from 164 to 1,567 in this run, including recruits and replacements](docs/figures/roster.en.svg)

Each point comes from the same isolated simulation as Danyue's fall. The count includes recruits, replacements and newly registered characters as well as births and deaths. It starts with 4 known settlements and 164 living cultivators. At turn 136 it has 10 settlements and 1,567 living cultivators. These measurements describe this initial state and these rules.

### Why a pupil might leave

Each registered cultivator has a birth date, lifespan, temperament, sect, teacher, friends, enemies, cultivation and memories. The six dispositions emphasize loyalty, competition, compassion, solitude, spiritual ambition or defiance. Guidance, friends and learned arts can accelerate growth.

Grain below 14, water below 13 or losing the local vein can create pressure to leave. A defiant disciple who catches up with a teacher can grow restless even in a prosperous school. Quiet Mind reduces that pressure by 2 each year. A cultivator who walks away still needs a suitable settlement before starting a new sect.

### Why a leader chooses a particular city

The council weighs available actions including recruitment, building, reinforcement, gathering energy, taking veins and sieges. Garrisons, borders, supplies, doctrine and remembered grievances affect its choice. The agents run on inspectable local rules. They require no language model or external AI oracle.

| Circumstance | Effect on the simulation |
| --- | --- |
| A leader remembers a wartime enemy | When personal bias applies, attacking that enemy's vein or city can add 6 to the action score |
| A loyal leader has a friend in the opposing sect | Under the corresponding conditions, attacking costs 8 score points. These are weights, not percentages |
| A city has lost its mine | Local extraction stops and council settlement can reduce the garrison |
| A school starts its first fortification | Spend 13 grain, 14 timber and 9 energy up front, then 3 ore across three wall stages |
| The final territory falls | The sect ends. Its archive and ruins can survive. A sect holding other territory can continue |

Mining also requires at least 14 grain, 14 water, five households, room below the 48-ore cap and matching ownership of a governed province and vein. Food deliveries buy time in a besieged province. They cannot by themselves restore the right to mine.

### Reproduce the fall of Danyue

From the repository root run the following command. It creates an in-memory world, prints the original Chinese chronicle and seven snapshots of the city, vein and garrison, and compares the bilingual diagrams against the checked-in files. It reads no player save and contacts no blockchain node.

```sh
node dev/readme/figures.mjs --check
```

Start at [newWorld and evolve](src/society.js) and follow [personal histories](src/lives.js), [the council](src/sects.js) and [the chronicle](src/history.js). The [figure generator](dev/readme/figures.mjs) advances 120 seconds 34 times and observes the results. After a rule change, investigate why the history changed before revising the example and its assertions.

## Issue a Wenshan seal

A 山河印 seal signs one game record. For example, your first character escorted 4 timber, 2 ore and 2 grain to port. A friend can check the exported file independently. A receipt has no effect on port seals, simulated taxes or rewards.

### Sign and export

1. Run `node start.mjs` and open [Trade](http://127.0.0.1:5828/#trade). Press E, complete six seconds of escort, then press 5 twice or wait for arrival.
2. Press **4** and read the event under 山河印. With no work recorded the default is 入山登记, entry into this life. Check for delivery credit before signing.
3. Choose 签名并在主网验签 to sign and verify on mainnet. On success the game shows a block height, route and digest prefix. Select 导出回执 and store the JSON outside the repository.
4. The game keeps only the latest successful receipt. Export each one before replacing it. Preview keys are temporary. Keep the file if you want to verify it after refreshing.

### Verify on another computer

The verifier needs the repository and receipt. Keep your world, wallet, keys and browser profile private. Run these commands from the root, substituting your receipt's path.

```sh
npm ci
npm run verify -- ../receipt.json
npm run verify -- ../receipt.json --mainnet
```

The first command installs development dependencies. The second recomputes the fingerprint and digest and checks the signature locally. The third also asks a BSC mainnet node to verify it at a current block. `Local signature valid` reports the local result. Look for `Fresh BSC verification` for a new mainnet observation.

In a desktop test the preview received an `evm` result at mainnet block **141756084**. The exported file passed a second check at block **141756109**. These heights identify the state used for the calls. There is no game transaction to find at either height. A new run should use a different block.

## How signing and verification work

![The browser asks the local server for a challenge, signs locally and receives a receipt after two mainnet checks and an event recheck](docs/figures/seal.en.svg)

### Contents of the receipt

| Field | Meaning | Check |
| --- | --- | --- |
| `payload` | 14 ordered values | Use compact JSON preserving order, strings and numbers |
| `message` | A 32-byte digest in hex | SHA-256 of the UTF-8 bytes of that JSON |
| `pub` | A 1,952-byte ML-DSA-65 public key in hex | Hash the raw public key with SHA-256 and compare the payload fingerprint |
| `sig` | A 3,309-byte signature in hex | Check the 32-byte message digest with `pub` |
| `check` | Observed network, block, node and route | Unsigned metadata. Repeat the RPC check to get an independent result |

```text
[version, mode, 56, nativeVerifier, world, lineage, lifeId, lifeNumber,
 eventId, eventText, turn, publicKeyFingerprint, nonce, expiryMilliseconds]
```

The version tag is `WENSHAN/RECEIPT/1`. The game uses `shared`, `solo` and `preview`. The ephemeral developer probe uses `probe`. The implementation calls pure ML-DSA-65 in `@noble/post-quantum` with an empty context on the application's 32-byte digest. The number 65 identifies a parameter set. The signature itself takes 3,309 bytes.

### Follow a request

1. The [browser](src/signDesk.ts) requests a challenge. In shared mode the [local service](server.mjs) reads the current life and latest deed, adds a fresh random nonce and sets a **120-second** deadline. The browser checks the identity, event, mode, chain and key fingerprint before signing locally.
2. The [verification module](src/seal65.js) checks the signature locally, requires `eth_chainId` to equal `0x38` for BSC mainnet 56, and pins the pair of checks to the same block.
3. Following [BEP-736](https://github.com/bnb-chain/BEPs/blob/master/BEPs/BEP-736.md), concatenate public key, digest and signature for a total of 5,293 bytes. Call `0x71` with `eth_call`. A successful native route is marked `native`.
4. An empty `0x` does not count as success. In that case a second read-only call without a `to` field runs the bundled [Solidity verifier](https://github.com/skalenetwork/mldsa-solidity/tree/088fee22dcacfc788fbf79bcc1b62daf4f26a5cf) on the mainnet node. This route is marked `evm`. Its wrapper requires chain 56. The third-party implementation is unaudited.
5. The valid signature must return a full 32-byte word equal to 1. A deliberately changed signature must return a full zero word. A wrong network, empty response or constant success cannot issue a receipt on its own. There is no testnet fallback.
6. The shared service checks the identity and deed again. Rebirth, a changed event, an expired challenge, a different key or a replay invalidates issuance. You can verify a previously exported receipt after its challenge window closes.

### Keys, privacy and limits

- The first successful persistent seal binds a public-key fingerprint to your lineage in this world. The browser wraps the seed with a non-exportable AES-GCM key in IndexedDB. A different browser, profile, hostname or port may not have that key. Clearing site data can permanently remove your ability to sign. There is no key recovery mechanism.
- Nodes see the public key, digest, signature, call data and normal connection metadata. The workflow does not send the private key, event text or world save to an RPC provider. **The exported JSON includes event text and a linkable public key.** Read it before sharing.
- The signature establishes that the key signed the message. A read-only node computation returned a verification result. There is no deployment, transaction, BNB payment or permanent on-chain record. Client-supplied positions mean that a signature alone cannot establish gameplay or entitlement to assets.
- Code controlling the same origin could invoke the signer. The game key has no wallet authority. Never use it for custody. See the [BNB Chain upgrade notice](https://docs.bnbchain.org/announce/hooke-bsc/) and [integration guide](https://docs.bnbchain.org/post-quantum/phase-0/integration/).

## Build and verify

### Choose the right startup path

| Goal | Command | Input and output |
| --- | --- | --- |
| Play the download | `node start.mjs` | Uses `runtime/`, `runtime-server.mjs` and `art/` |
| Refresh after updating the checkout | `node start.mjs --rebuild` | Reassembles `play/index.html` from the bundled client |
| Edit TypeScript, styling or art | `npm run build` then `npm start` | Builds from source and runs `server.mjs` |
| Update the downloadable edition | `npm run release` then `node start.mjs` | Rebuilds the page, bundled client, notices and bundled server |

Stop any instance using the same port. Run these commands in order at the repository root. The ordinary build uses game-ready resources. It requires no Blender, Meshy, Tripo or original authoring projects.

```sh
npm ci
npm run build
npm test
npm start
```

`npm test` covers simulation, resources, geometry, flight, animation, sound, saves and local signature behavior. After editing the client, rebuild and restart the server so it serves the new page.

### Online probes and restart

Both probes below use read-only calls on BSC mainnet. The first generates an ephemeral key. The second issues a receipt in a temporary world, stops the service, starts it again and reads the same receipt back. It uses port 5918 unless you set `PROBE_PORT` to another free port.

```sh
npm run release
node dev/receipt/live.mjs
node dev/receipt/server.mjs
```

### Desktop end-to-end check

Leave the local game running on port 5828 and use another terminal. The example uses macOS and Chrome. Adjust `CHROME` and `GPU` for your executable and graphics backend. The script escorts a ship, simulates trades, signs, exports and checks bridge and wall construction. Keep the screenshots and preview receipt in `qa/` private.

```sh
npm install --no-save --package-lock=false playwright
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" GPU=metal BASE=http://127.0.0.1:5828/ OUT=qa node dev/receipt/desktop.cjs
```

### Reproduce the read-only verifier bytecode

Only needed to check [src/mainnetCode.js](src/mainnetCode.js). Use a fresh sibling folder for compiler dependencies. The script pins the upstream revision and compiler. An empty final diff means the output matches your checkout. Never broadcast initialization code as a transaction.

```sh
mkdir -p ../seal-build
git clone https://github.com/skalenetwork/mldsa-solidity.git ../seal-build/mldsa
git -C ../seal-build/mldsa checkout --detach 088fee22dcacfc788fbf79bcc1b62daf4f26a5cf
npm install --prefix ../seal-build --ignore-scripts --save-exact solc@0.8.37 @openzeppelin/contracts@5.4.0
curl -fsSL https://raw.githubusercontent.com/OpenZeppelin/openzeppelin-contracts/v5.4.0/LICENSE -o ../seal-build/OZ-LICENSE
node dev/receipt/compile.mjs ../seal-build
git diff --exit-code -- src/mainnetCode.js
```

## Where to change a rule

| Question | Start reading | Focused check |
| --- | --- | --- |
| What keeps the world ticking? | [Clock](src/session.js) · [Settlements](src/society.js) · [Batched saves](src/archives.js) | `node tests/archives.mjs` |
| Will a ridge change on return? | [Coordinates](src/geography.js) · [Valleys](src/valley.ts) · [Outer lands](src/wilderness.ts) | `node tests/horizon.mjs` |
| Who recruits or attacks? | [Council](src/sects.js) · [Player orders](src/school.js) · [Combat](src/battle.js) | `node tests/order.mjs` |
| What happened before a letter? | [Lives](src/lives.js) · [Mail](src/letters.js) · [Chronicle](src/history.js) | `node tests/letters.mjs` |
| Where did the timber go? | [Freight](src/cargo.js) · [Convoys and sites](src/cargoView.ts) · [Ledger](src/freightUI.ts) | `node tests/cargo.mjs` |
| How do fighters move? | [Motion](src/warMotion.ts) · [Swordplay](src/martial.ts) · [Robes](src/drape.ts) | `node tests/war-motion.mjs` |
| How do hall trials work? | [Doors](src/rooms.js) · [Puzzles](src/rites.js) · [Interiors](src/indoors.ts) | `node tests/halls.mjs` |
| Where is that sound coming from? | [Acoustics](src/acoustics.js) · [Mix](src/sound.ts) | `node tests/acoustics.mjs` |
| Did the signed deed change? | [Issuance](src/seal65.js) · [Verification](dev/receipt/verify.mjs) | `node tests/seal65.mjs` |

**A first experiment with wages.** Find the value `800` in your copy of `src/cargo.js`. It represents hundredths. Change both the affordability check and the debit together. Run the freight test, then compare supplied, underfunded and blockaded projects in Trade. Check that inventory, progress and the visible structure agree.

Use `node dev/readme/figures.mjs` to regenerate both sets of SVGs in `docs/figures/`. Add `--check` to compare without writing. The history, terrain, roster, cultivation and allocation charts read game data. The shipping and signing diagrams explain the two processes.

## Troubleshooting

**Can another character see the same battle?**

Start the local server and use the companion entry or open the same URL with another browser profile. The world is shared while characters are separate. Duplicating a tab can reuse the same identity. The server binds to `127.0.0.1` and trusts some client state. Keep it local.

**Where is yesterday's character?**

Check the browser profile, address, port and mode. Previews reset on refresh. Opening `play/index.html` directly in a browser that supports local files uses separate browser storage. Use `node start.mjs` for shared play and mainnet verification.

**How do I back up or create a second world?**

Press Ctrl+C in the server terminal, wait for the process to finish, then copy `山河存档.json` outside the repository. Never run two writers on one save. Large worlds take time to load, catch up and save. This backup excludes the browser's signing key. For a separate world on macOS or Linux run

```sh
PORT=5853 WORLD=../other-world.json node start.mjs
```

Open [the second world](http://127.0.0.1:5853/). This port has separate browser storage. Use the original command and URL to return.

**The game will not load or it shows an older version.**

Check [server status](http://127.0.0.1:5828/wenshan) for `WENSHAN-56`. Ensure the entire repository was extracted to a writable folder and WebGL 2 is available. Use `--rebuild` after updating a download. For source changes, build it again, restart the service and refresh the page.

**Does a failed seal erase construction progress?**

The game credits the work first. A node timeout cannot undo completed work. Recheck the current event and retry. For a device mismatch, return to the original profile and origin. Avoid clearing site data while troubleshooting.

## Assets and licensing

Original code, tools, tests and written documentation are available under [MIT](LICENSE). See [asset terms](docs/ASSETS.md) and [runtime notices](runtime/notices.txt) for media, fonts, marks and third-party code. The repository ships game-ready assets. It excludes private workspaces, service accounts, saves, signing keys and Flap contracts.

Individual chapters remain available as [Play](docs/PLAY.en.md), [World generation](docs/WORLD.en.md), [Post-quantum receipts](docs/SIGN.en.md) and [Build and test](docs/BUILD.md).

[Contents](#find-your-way)　·　[中文版](README.md)　·　[Download the game](https://github.com/HANLIBSC/XIUXIAN-BSC/archive/refs/heads/main.zip)
