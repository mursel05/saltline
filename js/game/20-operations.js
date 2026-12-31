var SLOperations = (() => {
  const RELAYS = [
    { id: "relay_d", letter: "D", label: "Relay D — North Lane", zone: "yard", x: 16, z: -19, rot: 0.4 },
    { id: "relay_e", letter: "E", label: "Relay E — Gatehouse", zone: "gate", x: -30, z: -5.5, rot: 1.25 },
    { id: "relay_f", letter: "F", label: "Relay F — South Yard", zone: "yard", x: -7.5, z: 15.5, rot: -0.6 },
    { id: "relay_g", letter: "G", label: "Relay G — Shed Annex", zone: "shed", x: -19, z: -27, rot: 0.1 },
    { id: "relay_h", letter: "H", label: "Relay H — South Gate", zone: "gate", x: -32.5, z: 18, rot: 2.1 },
    { id: "relay_s1", area: "ship", letter: "1", label: "Relay 1 \u2014 Control Room", zone: "crew", x: -19.75, z: 2.15, rot: 0, indoor: !0 },
    { id: "relay_s2", area: "ship", letter: "2", label: "Relay 2 \u2014 Container Lanes", zone: "lanes", x: -3, z: 0, rot: Math.PI / 2, indoor: !0 },
    { id: "relay_s3", area: "ship", letter: "3", label: "Relay 3 \u2014 Bridge", zone: "crew", x: -23, y: 5.8, z: -9.3, rot: 0, indoor: !0 },
  ];

  const OPS = [
    {
      id: "first-light",
      name: "First Light",
      chapter: "Act I \u00B7 The Breach",
      clock: "05:42",
      premise: "The Harbormaster \u2014 Saltline\u2019s security AI \u2014 went feral overnight and locked the port. Cut its three uplinks so it can\u2019t call in more machines.",
      card: "Port Authority Breach Unit \u2014 one breacher, no backup",
      tasks: [{ type: "relays", ids: ["relay_a", "relay_b", "relay_c"] }],
      par: [270, 400],
      debrief: "First uplinks dark",
      radio: {
        intro: "Breacher, this is Control. The Harbormaster holds the berth. Cut its three uplinks \u2014 yard, shed, quay.",
        all: "All three dark. The boat is holding at the quay ladder, south end. Run.",
      },
    },
    {
      id: "dry-tanks",
      name: "Dry Tanks",
      chapter: "Act I \u00B7 The Breach",
      clock: "07:15",
      premise: "The machines drained the escape boat overnight. Find the jerry cans scattered across the yard and carry them to the quay \u2014 one at a time, sidearm only. Then clear the pier: they will follow the fuel trail.",
      card: "Fuel run, then clear the pier",
      tasks: [
        { type: "fuel", cans: [[-28.5, -4], [-6, 17], [19, -19]] },
        {
          type: "elim",
          pos: [26, 15],
          radius: 9,
          enemies: { hound: 3, gull: 2 },
          label: "pier",
          enterMsg: "They are on the pier",
          radio: "Tanks are full, but they followed the fuel trail. Clear the pier before that boat takes a round.",
        },
      ],
      atmos: { rain: 0.15, exposure: 1.05, saturation: 1.02, sun: 1.1 },
      mods: { patrol: { gull: 1, hound: 0 } },
      par: [300, 440],
      debrief: "Tanks full",
      radio: { intro: "Control. That boat is bone dry. Three cans out there \u2014 gatehouse, south yard, north lane. Bring them home." },
    },
    {
      id: "dockworker",
      name: "Dockworker",
      chapter: "Act I \u00B7 The Breach",
      clock: "09:30",
      premise: "A crane operator, Mara Kessel, is still alive \u2014 zip-tied beside the shed annex. Cut her loose and walk her to the boat. She can\u2019t take much fire.",
      card: "Rescue \u2014 keep Mara out of the line of fire",
      tasks: [{ type: "hostage", pos: [-19, -25], rot: 0, name: "Mara", where: "shed annex", freed: "Mara: \u201CI thought nobody was coming. Stay close.\u201D" }],
      atmos: { rain: 0.4, exposure: 0.9, saturation: 0.92, sun: 0.8 },
      mods: { waveAdd: { gull: 0, hound: 1 }, variants: { shield: 2 } },
      par: [280, 420],
      debrief: "Mara is safe",
      radio: { intro: "Control. We have a survivor \u2014 Mara Kessel, crane ops, held at the shed annex. Get her to the boat alive." },
    },
    {
      id: "kennel-master",
      name: "Kennel Master",
      chapter: "Act II \u00B7 The Kennels",
      clock: "06:20",
      premise: "The Harbormaster is printing new Hounds at three kennel docks. Mara says every pack follows an alpha, a heavier unit that relays its orders. Wreck the docks and the alpha will come for you.",
      card: "Destroy the docks, then the alpha",
      tasks: [
        {
          type: "nests",
          sites: [[-26, -9, 1.2], [8, -2, -1.57], [-4, 17, 3.14]],
          hp: 380,
          every: 13,
          maxOut: 2,
          radio: "Three kennel docks \u2014 gatehouse lane, the main road, south yard. They print Hounds while you are near. Shoot them to scrap. Grenades and barrels do the most damage.",
        },
        {
          type: "hunt",
          targets: [[13, 7]],
          name: "Alpha",
          hpMul: 5,
          ping: 6,
          roam: 8,
          escorts: ["hound", "hound"],
          radio: "That was the last dock. Mara was right: the pack has an alpha, and you just wrecked its kennel. East yard. Aim for the head.",
          allLine: "Alpha is scrap. The packs have gone deaf.",
        },
      ],
      atmos: { rain: 0.5, exposure: 0.78, saturation: 0.85, sun: 0.5 },
      mods: { only: "hound", maxAliveAdd: -2, variants: { shield: 3 } },
      par: [300, 450],
      debrief: "The packs went deaf",
      radio: {
        intro: "Control. Three docks first. Then expect company. Something heavy is moving in the east yard.",
        all: "Alpha is down. Boat. Now.",
      },
    },
    {
      id: "storm-surge",
      name: "Storm Surge",
      chapter: "Act II \u00B7 The Kennels",
      clock: "17:05",
      premise: "Under cover of the storm the Harbormaster planted surge charges in the south yard, the shed and on the north quay. If one blows, the berth floods and the boat goes with it. Each charge has its own timer.",
      card: "Three bombs, three timers \u2014 pick your route",
      tasks: [
        {
          type: "defuse",
          bombs: [[-4, 17, 0.4, 95], [-3, -24, 1.2, 165], [27, -20, -0.6, 235]],
          hold: 3.2,
          label: "surge charge",
          failText: "A surge charge flooded the berth",
          radio: "Surge charges \u2014 south yard, inside the shed, north quay. The south one blows first. Each defuse takes a few seconds of steady hands.",
        },
      ],
      atmos: { rain: 1, exposure: 0.82, saturation: 0.86, sun: 0.55, thunder: 13 },
      mods: { waveAdd: { gull: 1, hound: 0 }, maxAliveAdd: 1, variants: { sniper: 3 } },
      par: [300, 440],
      debrief: "The berth stayed dry",
      radio: {
        intro: "Control. Storm cell overhead \u2014 use it. Three charges on the clock. Go.",
        all: "All charges safe. Get to the boat before it thinks of something else.",
      },
    },
    {
      id: "iron-gulls",
      name: "Iron Gulls",
      chapter: "Act II \u00B7 The Kennels",
      clock: "07:10",
      premise: "The Harbormaster launched every Gull it has from four roost masts. Paint each roost through your sights to guide a strike, then shoot down what is left of the flock.",
      card: "Paint the roosts, ground the flock",
      tasks: [
        {
          type: "recon",
          targets: [[-30, -14, 0.3], [-6, 4, 1.1], [14, 18, -0.4], [24, -24, 0.8]],
          time: 1.3,
          range: 80,
          unit: "Roost",
          radio: "Four roost masts \u2014 gatehouse, main yard, south pier, north quay. Aim down sights on the top of each mast and hold it until it is painted.",
        },
        { type: "elim", pos: [-3, -2], radius: 14, enemies: { gull: 5 }, label: "flock", reveal: 8, radio: "Strike hit the roosts. The rest of the flock is circling the main yard. Bring them down." },
      ],
      atmos: { rain: 0.1, exposure: 1.02, saturation: 1, sun: 1.1 },
      mods: { only: "gull", maxAliveAdd: 2, variants: { sniper: 3 } },
      par: [380, 540],
      debrief: "Grounded the flock",
      radio: {
        intro: "Control. The whole flock is up. Find the roost masts and paint them.",
        all: "Flock is grounded. Sky is clear for now. Boat, fast.",
      },
    },
    {
      id: "saltline-zero",
      name: "Saltline Zero",
      chapter: "Act III \u00B7 Black Water",
      clock: "21:04",
      premise: "The Harbormaster runs the port from a grid core on the quay, and the Mastiff, a heavy walker, guards the road to it. Break the guard, then walk the Mule, a cargo bot carrying an EMP charge, to the core.",
      card: "Beat the Mastiff, then escort the Mule",
      tasks: [
        { type: "boss", kind: "mastiff", pos: [13, 7], yaw: -1.6, wake: 28 },
        {
          type: "payload",
          from: [-30, -9],
          to: [21, -3],
          speed: 1.5,
          hp: 420,
          radius: 7.5,
          label: "Mule",
          radio: "The Mule rolls when you are beside it and stops when anything hostile is close. If it takes too much fire, patch it up.",
          doneLine: "EMP away. The core is fried.",
          failText: "The Mule was destroyed",
        },
      ],
      atmos: { rain: 0.9, exposure: 0.6, saturation: 0.72, sun: 0.22, thunder: 10 },
      mods: { hpMul: 1.1, dmgMul: 1.05, maxAliveAdd: -2, pursuitAdd: 2, variants: { shield: 3, sniper: 4 } },
      par: [480, 660],
      debrief: "The port is free",
      radio: {
        intro: "Control. The core is on the quay and the Mastiff is standing in front of it. Clear the road, then bring in the Mule.",
        all: "Core is dead, but it copied itself out first. The signal went to a ship: the Kittiwake. Get to the boat.",
        done: "Breacher is aboard. The port is ours. Now we go after it.",
      },
    },
    {
      id: "black-water",
      name: "Black Water",
      chapter: "Act III \u00B7 Black Water",
      clock: "22:40",
      premise: "The Harbormaster escaped to the Kittiwake, out past a minefield. The harbor pilot, Ilya Brandt, is the only one who can steer through it. Free them at the south gate and hold the quay while they start the boat.",
      card: "Rescue the pilot, then hold the quay",
      tasks: [
        { type: "hostage", pos: [-31, 18], rot: 1.6, name: "Ilya", where: "south gate", freed: "Ilya: \u201CYou came for me? Then let\u2019s not die here.\u201D" },
        {
          type: "uplink", pos: [28, 20], radius: 5, seconds: 60, waveEvery: 14, mast: !1, loud: !0, label: "Boat", short: "BT",
          afterEscort: "Bring Ilya to the boat", reachText: "Get to the quay", holdText: "Hold the quay",
          startMsg: "Ilya is on the engine. Hold the quay", barText: "ENGINE WARMING UP", pausedText: "RETURN TO THE QUAY",
          radio: "Bring Ilya to the boat. That engine needs a minute to warm up, and they will hear it.",
        },
      ],
      atmos: { rain: 0.6, exposure: 0.56, saturation: 0.7, sun: 0.25 },
      mods: { waveAdd: { gull: 0, hound: 1 }, variants: { shield: 3, mines: 4 } },
      par: [420, 600],
      debrief: "Out of the harbor",
      scene: "departure",
      radio: {
        intro: "Control. Ilya Brandt is held at the south gate. Free them, get them to the boat and hold the quay.",
        all: "Engine is running. Get aboard.",
        done: "The harbor is behind you. Next stop, the Kittiwake.",
      },
    },
    {
      id: "quiet-boarding",
      area: "ship",
      name: "Quiet Boarding",
      chapter: "Act IV \u00B7 The Kittiwake",
      clock: "04:50",
      premise: "Past the minefield drifts the Kittiwake, a cargo ship that never made it to the berth. The Harbormaster runs it now and uses its antennas to call machines from up the coast. Climb over the stern unseen and cut its three relays.",
      card: "Board unseen \u2014 control room, container lanes, bridge",
      tasks: [{ type: "relays", ids: ["relay_s1", "relay_s2", "relay_s3"] }],
      atmos: { rain: 0.7, exposure: 0.66, saturation: 0.74, sun: 0.28, thunder: 14 },
      mods: { waveAdd: { gull: 1, hound: 0 }, variants: { sniper: 3 } },
      par: [300, 450],
      debrief: "The ship stopped calling",
      radio: {
        intro: "Control. You are on the Kittiwake\u2019s stern and nothing has noticed yet. Three relays: control room, container lanes, bridge.",
        all: "All three dark. There is a ladder on the bow, and the boat is under it. Go.",
        done: "Breacher is off the ship. Good work.",
      },
    },
    {
      id: "passenger",
      area: "ship",
      name: "Passenger",
      chapter: "Act IV \u00B7 The Kittiwake",
      clock: "05:25",
      premise: "One of the crew is still on board. Edda Voss, the second mate, has been hiding in the crew cabins since the machines took the ship. Get them out and walk them through the container lanes to the bow ladder.",
      card: "Rescue \u2014 from the cabins to the bow, through the lanes",
      tasks: [{ type: "hostage", pos: [-29.5, 6.15], rot: 1.57, name: "Edda", where: "crew cabins", freed: "Edda: \u201CThey never search the cabins twice. Which way is off this ship?\u201D" }],
      atmos: { rain: 0.85, exposure: 0.7, saturation: 0.76, sun: 0.32, thunder: 12 },
      mods: { waveAdd: { gull: 0, hound: 1 }, variants: { shield: 3 } },
      par: [280, 420],
      debrief: "Edda is safe",
      radio: {
        intro: "Control. Somebody on that ship is still breathing: Edda Voss, second mate, in the crew cabins. Bring them home.",
        all: "Edda is down the ladder. Your turn. Get to the bow.",
        done: "You are both off the ship. Good work.",
      },
    },
    {
      id: "bad-cargo",
      area: "ship",
      name: "Bad Cargo",
      chapter: "Act IV \u00B7 The Kittiwake",
      clock: "05:50",
      premise: "Edda says the containers were never empty. Two kennel docks are unpacking Hounds between the stacks. Wreck both, then deal with the alpha that comes looking.",
      card: "Two docks in the lanes, then the alpha",
      tasks: [
        {
          type: "nests",
          sites: [[-1.35, 0, 0], [15.6, -3.4, -1.57]],
          hp: 420,
          every: 11,
          maxOut: 2,
          wake: 26,
          blockPaths: !0,
          radio: "Two docks: one between the container stacks, one at the forward end. They print Hounds while you are near.",
        },
        {
          type: "hunt",
          targets: [[27, 2.6]],
          name: "Alpha",
          hpMul: 5,
          ping: 6,
          roam: 6,
          escorts: ["hound", "hound"],
          radio: "Both docks are scrap. Alpha on the foredeck, and it is not alone.",
          allLine: "Alpha is scrap. The lanes are clear.",
        },
      ],
      atmos: { rain: 0.3, exposure: 0.82, saturation: 0.8, sun: 0.5 },
      mods: { only: "hound", maxAliveAdd: -1, variants: { shield: 3, mines: 5 } },
      par: [300, 450],
      debrief: "The hold is quiet",
      radio: {
        intro: "Control. Those containers are full of Hounds. Find the two docks and wreck them.",
        all: "Lanes are clear. Bow ladder. Go.",
        done: "Breacher is off the deck. Good work.",
      },
    },
    {
      id: "dead-drift",
      area: "ship",
      name: "Dead Drift",
      chapter: "Act IV \u00B7 The Kittiwake",
      clock: "06:30",
      premise: "The Harbormaster would rather sink the Kittiwake than lose it, and there is no land in sight. Defuse its three scuttling charges before they open the hull. Keep them. You may want them later.",
      card: "Three charges, bow first",
      tasks: [
        {
          type: "defuse",
          bombs: [[27, 0.4, 1.57, 70], [-7, 3, 0, 130], [-27, -6.4, 0, 190]],
          hold: 3.2,
          label: "scuttling charge",
          failText: "A scuttling charge opened the hull",
          radio: "Three charges: foredeck, container lanes, mess room. The foredeck one blows first. Run.",
          firstLine: "One safe. Take it with you. Two to go.",
        },
      ],
      atmos: { rain: 0.6, exposure: 0.86, saturation: 0.84, sun: 0.6 },
      mods: { only: "gull", variants: { sniper: 4 } },
      island: "reveal",
      par: [230, 340],
      debrief: "Still afloat",
      radio: {
        intro: "Control. It is trying to sink the ship with you on it. Three charges on the clock. Foredeck first.",
        all: "All three safe. Breacher, look ahead of the bow. That is land.",
        done: "Breacher is off the deck. Hold on to those charges.",
      },
    },
    {
      id: "sink-the-signal",
      area: "ship",
      name: "Sink the Signal",
      chapter: "Act IV \u00B7 The Kittiwake",
      clock: "07:20",
      premise: "Land is close enough to reach by boat, so the Kittiwake has done its job. Plant its own scuttling charges back in the hull and send the Harbormaster to the bottom. The Albatross, its armored gunship, will not let you do it quietly.",
      card: "Plant the charges, down the Albatross, get out",
      tasks: [
        { type: "charges", arm: !0, unit: "hull", targets: [[-23.6, 3.1, 1.57], [-7, 3, 0], [27, 0.4, 1.57]], radio: "Three charges, three places: control room, lanes, foredeck. Do not light them yet." },
        { type: "boss", kind: "albatross", pos: [0, 0], radio: "Control: that's the Albatross, the Harbormaster's gunship. Bullets won't get through its shield. Wait for it to vent heat, then hit the core underneath." },
        { type: "escape", pos: [-21.4, 3.4], seconds: 20, lean: 7, failText: "You went down with the ship", radio: "It is down. The detonator is in the control room. Light it, then run.", litRadio: "Down the ladder. Now." },
      ],
      atmos: { rain: 0.15, exposure: 1, saturation: 0.95, sun: 0.9 },
      mods: { maxAliveAdd: -2, pursuitAdd: -1, variants: { shield: 4 } },
      island: "near",
      scene: "sinking",
      par: [330, 480],
      debrief: "The Kittiwake is gone",
      radio: {
        intro: "Control. You kept those charges. Time to give them back. Control room, lanes, foredeck.",
        done: "Breacher is clear. The Kittiwake is gone.",
      },
    },
    {
      id: "landfall",
      area: "island",
      name: "Landfall",
      chapter: "Act V \u00B7 Fulmar Island",
      clock: "08:10",
      premise: "The Kittiwake is gone, but Fulmar Island is still signalling, and somebody there is blinking a lamp at the sea. Step onto the jetty in the quiet. The workers have their backs turned, and they are not workers. Clear the jetty, then paint the three roost masts: beach, village edge, south meadow.",
      card: "Quiet landing \u2014 clear the jetty, paint three roosts",
      tasks: [
        {
          type: "elim",
          pos: [-46, 5],
          radius: 8,
          enemies: { stevedore: 3 },
          stand: { yaw: Math.PI / 2, stevedore: [[-44.2, 3.9], [-42.8, 5.2], [-44, 6.3]] },
          watch: { gull: [[-24.5, -10], [-24.5, 20]] },
          quiet: true,
          approach: 9,
          label: "jetty",
          enterMsg: "They have not seen you",
        },
        {
          type: "recon",
          targets: [[-35, 22, 0.4], [-9, -8, 1.2], [18, 30, 2.1]],
          radio: "The jetty is ours. Three roost masts: beach, village edge, south meadow. Aim down sights and hold until each one is painted.",
        },
      ],
      atmos: { rain: 0, exposure: 1.02, saturation: 1.04, sun: 1.15, tint: [1.02, 1, 0.94] },
      mods: { postDist: 40, patrol: { hound: -1, stevedore: 1 }, waveAdd: { hound: -1, stevedore: 1 }, roles: { mechanic: 0, foreman: 0 } },
      par: [270, 390],
      debrief: "Feet on the island",
      radio: {
        intro: "Control. That is Fulmar Island. Workers on the jetty, backs turned. Look again: those are not workers. Get close, or use a quiet gun.",
        all: "The roosts are down, and that lamp is blinking again. Three short. Get back to the boat.",
        done: "Breacher is aboard. Machines do not blink lamps. Somebody is alive on that island.",
      },
    },
    {
      id: "three-short",
      area: "island",
      name: "Three Short",
      chapter: "Act V \u00B7 Fulmar Island",
      clock: "11:30",
      premise: "Three short flashes, again and again. The lamp belongs to Noor Halden, a technician and the last person on the island. Free them in the northern hut and bring them to the generator house. Hold it for a minute while they cut the island\u2019s power, then walk them to the boat.",
      card: "Rescue \u2014 free Noor, then hold the generator house",
      tasks: [
        {
          type: "hostage",
          pos: [-29, -2],
          rot: 0,
          name: "Noor",
          where: "northern hut",
          freed: "Noor: \u201CYou saw the lamp. Good. Get me to the generator house and I will switch this island off.\u201D",
          shelter: { pos: [1, 24], radius: 10, inside: [1, 26], text: "Bring Noor to the generator house" },
        },
        {
          type: "uplink",
          pos: [1, 24],
          radius: 5,
          seconds: 60,
          waveEvery: 14,
          waveSides: [[-8, 24], [10, 24]],
          mast: false,
          loud: true,
          label: "Generator house",
          short: "GH",
          reachText: "Get into the generator house",
          holdText: "Hold the generator house",
          startMsg: "Noor is on the breakers \u2014 stay in the house",
          barText: "CUTTING THE POWER",
          pausedText: "NOOR IS ALONE \u2014 GET BACK INSIDE",
          radio: "Walk Noor to the generator house. Two doors, west and east. Expect company at both.",
          awaitShelter: "Bring Noor to the generator house",
          releases: true,
          calm: 60,
        },
      ],
      atmos: { rain: 0.35, exposure: 0.92, saturation: 0.78, sun: 0.55, tint: [0.96, 0.99, 1.03] },
      mods: { patrol: { hound: -1, stevedore: 1 }, waveAdd: { hound: -1, stevedore: 1 }, roles: { mechanic: 4, foreman: 0 } },
      par: [320, 460],
      debrief: "Lights out",
      radio: {
        intro: "Control. The lamp is Noor Halden, a technician, locked in the northern hut. Get them to the generator house and they can cut the power.",
        all: "Noor is talking. The Harbormaster did not go feral by itself. This island sent it an update. Get to the boat.",
        done: "You are both off the island. Good work.",
      },
    },
    {
      id: "proving-ground",
      area: "island",
      name: "Proving Ground",
      chapter: "Act V \u00B7 Fulmar Island",
      clock: "14:20",
      premise: "Noor says the port\u2019s machines were designed and built on this island, and the next models are already walking. Two prototype alphas are on trial at the test range, and sniper drones watch it from above. Hunt both down before they go to the assembly line.",
      card: "Hunt two prototypes under the drones",
      tasks: [
        {
          type: "hunt",
          targets: [[-22, -24], [-2, -19]],
          name: "Prototype",
          goal: "Hunt the prototypes",
          escorts: ["stevedore"],
          roam: 9,
          watch: [{ type: "gull", variant: "sniper", pos: [-12, -25] }],
          radio: "",
          nextAfter: 4,
          firstLine: "One prototype down. They are letting the other one out.",
          quietLine: "One prototype down, and nobody heard it. The other one is on its way out.",
          allLine: "That was the second one. The range is quiet.",
        },
      ],
      atmos: { rain: 0, exposure: 1.7, saturation: 1.05, sun: 1.4, tint: [0.97, 1.02, 1.12] },
      mods: { postHidden: true, postDist: 30, variants: { sniper: 2 }, variantMax: { sniper: 2 }, variantZone: { sniper: "range" }, patrol: { gull: -2, hound: -2 }, waveAdd: { hound: -1, stevedore: 1 }, roles: { mechanic: 5, foreman: 0 } },
      par: [260, 380],
      debrief: "Prototypes scrapped",
      radio: {
        intro: "Control. Two prototype alphas on the test range, and drones with long guns above it. One is outside now. Stay near the walls.",
        all: "Both prototypes are scrap. Bad news from Noor: what sank with the Kittiwake was a copy. Get to the boat.",
        done: "Breacher is aboard. If that was a copy, the island can print another one. The assembly hall is next.",
      },
    },
    {
      id: "assembly-line",
      area: "island",
      name: "Assembly Line",
      chapter: "Act V \u00B7 Fulmar Island",
      clock: "18:40",
      premise: "The assembly hall is still running. Two docks inside print Riflemen, machines in work clothes that carry guns. Wreck both, then walk the Mule and its EMP charge from the village to the core in the hall.",
      card: "Wreck two docks, then escort the Mule to the core",
      tasks: [
        { type: "nests", kind: "stevedore", sites: [[8, -5, 0], [20, 3, Math.PI]], every: 9, maxOut: 2, firstLine: "One dock is scrap. The other one is still printing." },
        {
          type: "payload",
          from: [-19, 3],
          via: [[-14.75, -2], [-14, -2.2], [-8.6, -2.2]],
          to: [22.5, 0.7],
          core: [25.5, -1],
          guards: [{ type: "stevedore", role: "foreman", pos: [1.2, -1], near: 16 }],
          calm: Infinity,
          radio: "Both docks are scrap. The Mule is in the village with the EMP on its back. Walk it in through the west door. Something heavy is moving in there.",
          doneLine: "EMP away.",
          failText: "The Mule was destroyed before it reached the core",
        },
      ],
      atmos: { rain: 0, exposure: 0.85, saturation: 1.12, sun: 1, tint: [1.32, 0.86, 0.56] },
      mods: { variants: { sniper: 4 }, patrol: { hound: -1, stevedore: 1 }, waveAdd: { hound: -1, stevedore: 1 }, roles: { mechanic: 4, foreman: 0 } },
      par: [360, 520],
      debrief: "The line has stopped",
      radio: {
        intro: "Control. Noor marked two docks in the assembly hall. They print Riflemen. Wreck both, then bring the Mule up from the village.",
        all: "The core is fried and the line has stopped. Nothing new comes out of that hall. Get to the boat.",
        done: "Breacher is aboard. The hall is dark, but the mast on the headland is still sending.",
      },
    },
    {
      id: "last-signal",
      area: "island",
      name: "Last Signal",
      chapter: "Act V \u00B7 Fulmar Island",
      clock: "21:15",
      premise: "What sank with the Kittiwake was a copy. The original Harbormaster runs in the control house on the headland, right under the mast. The Heron, a crane that learned to walk, guards the works yard below, and there is no way up the cliff. Bring the Heron down, find a way, and switch the Harbormaster off.",
      card: "Bring down the Heron, shut the Harbormaster off, get out",
      tasks: [
        { type: "boss", kind: "heron", pos: [38, 12] },
        {
          type: "escape",
          pos: [28, -32],
          y: 9,
          seconds: 25,
          hold: 4,
          prop: "console",
          texts: { goal: "Shut down the Harbormaster in the control house", hold: "Shut it down", lit: "Generators overloading", bar: "Generators overloading" },
          blasts: { at: [[-6, 21], [-5.5, 27], [1, 30.5], [10, 30.5], [7.5, 19], [1, 17.5], [-2.5, 5], [-2.5, -7], [8, -12.5], [22, -12.5], [31.5, 8], [8, 11.5], [22, 11]] },
          lines: [
            { at: 0.1, text: "Breacher. The gates only stayed closed because someone told me to keep the port safe." },
            { after: 4.5, text: "There are other ports. They are louder than you think." },
          ],
          failText: "The generators took the island with them",
          radio: "That container tore loose and wedged against the cliff. Climb it. The control house is at the top, under the mast.",
          litRadio: "Its last order went to the generators, and they are overloading. Back to the boat. Now.",
        },
      ],
      atmos: { rain: 0, exposure: 0.62, saturation: 0.8, sun: 0.25, tint: [0.72, 0.84, 1.15] },
      mods: { maxAliveAdd: -2, pursuitAdd: -1 },
      par: [240, 360],
      scene: "last-signal",
      debrief: "The signal is dead",
      radio: {
        intro: "Control. One light is still on out there, and it is the one on the mast. The original runs in the control house below it. Careful in the works yard. Noor says that crane is not a crane.",
        done: "Breacher is aboard. The island is gone, and the mast went down with it. Nothing out there is sending. Come home.",
      },
    },
  ];

  for (const op of OPS) {
    const r = op.tasks.find((t) => t.type === "relays");
    op.relays = r ? r.ids : [];
    op.area = op.area || "yard";
  }
  const byId = Object.fromEntries(OPS.map((o) => [o.id, o]));
  const ALL_DONE = "That is everything. The boat is holding at the quay ladder, south end. Run.";
  const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  let current = OPS[0];
  let base = null;
  let baseRadio = null;
  let thunderT = 0;
  let timerEl = null;
  let expired = !1;

  const walkArea = (location.search.match(/[?&]walk=([\w-]+)/) || [])[1];
  const climbAsked = /[?&]climb=1(&|$)/.test(location.search);
  const fightAsked = new URLSearchParams(location.search).get("fight");
  const walkOp = {
    id: "walk",
    get name() {
      return SLAreas.get(walkArea).place;
    },
    area: walkArea,
    clock: "08:10",
    card: "Walk around \u2014 nothing to do and nothing to fight",
    tasks: [{ type: "walk", fight: fightAsked }],
    relays: [],
    mods: { patrol: { gull: -99, hound: -99 } },
    get radio() {
      return { intro: SLStevedores.roster(fightAsked).length ? "Control. Robots are moving out there." : "Control. Take a walk. Nothing is moving out there." };
    },
  };
  const walk = () => (walkArea && SLAreas.get(walkArea) ? walkOp : null);

  function placeRelays(t, area = "yard") {
    return RELAYS.filter((d) => (d.area || "yard") === area).map((d, k) => ({
      ...d,
      y: d.y || 0,
      object: t.place("relay_node", d.x, d.z, d.rot, { seed: 4 + k, id: d.letter, indoor: d.indoor }, d.y || 0),
    }));
  }

  function select(id) {
    current = walk() || byId[id] || OPS[0];
    return current;
  }

  function captureBase(n) {
    if (base) return;
    const r = n.render || {};
    base = {
      exposure: Number.isFinite(r.exposure) ? r.exposure : 1,
      sun: r.sun && Number.isFinite(r.sun.intensity) ? r.sun.intensity : null,
      rain: 0.6,
    };
    baseRadio = JSON.parse(JSON.stringify(Vu));
  }

  function settleOff(rel) {
    const u = rel.object && rel.object.userData;
    if (!u || typeof u.setState !== "function" || u.state === "cut") return;
    u.setState("cut");
    for (let i = 0; i < 80; i++) u.update(0.05);
  }

  function radioLines(op, total) {
    const endsAtExit = op.tasks.at(-1).type === "escape";
    const r = { ...baseRadio, ...(op.relays.length ? {} : { all: endsAtExit ? "" : ALL_DONE }), ...(op.radio || {}) };
    const cut = [];
    for (let k = 1; k < total; k++) {
      const left = total - k;
      cut.push(
        k === 1
          ? `One relay dark. It felt that — machines inbound. ${cap(NUM[left])} to go.`
          : left === 1
            ? `${cap(NUM[k])} dark. One left — it is throwing everything at you.`
            : `${cap(NUM[k])} dark. ${cap(NUM[left])} still live.`,
      );
    }
    r.cut = total === 3 && !op.radio ? baseRadio.cut.slice() : cut;
    return r;
  }

  function applyAtmos(n, atmos) {
    const a = { rain: base.rain, exposure: 1, saturation: 1, sun: 1, tint: [1, 1, 1], ...(atmos || {}) };
    try {
      n.ground && n.ground.setRain && n.ground.setRain(a.rain);
    } catch {}
    if (n.render) {
      n.render.exposure = base.exposure * a.exposure;
      n.render.post.tint = a.tint;
      if (n.render.sun && base.sun != null) n.render.sun.intensity = base.sun * a.sun;
    }
    return a.saturation;
  }

  function beforeReset(n, mode) {
    captureBase(n);
    const lvl = n.level;
    if (!lvl) return;
    lvl.climb?.set(current === walkOp && climbAsked);
    lvl.power?.(!0);
    lvl.core?.on();
    const all = lvl.relaysAll || lvl.objectives || [];
    expired = !1;
    thunderT = 6;
    if (mode === "holdout") {
      lvl.objectives = all.slice();
      applyAtmos(n, null);
      Object.assign(Vu, JSON.parse(JSON.stringify(baseRadio)));
      return;
    }
    const pick = current.relays.map((id) => all.find((r) => r.id === id)).filter(Boolean);
    lvl.objectives = pick;
    for (const r of all) if (!lvl.objectives.includes(r)) settleOff(r);
    Object.assign(Vu, radioLines(current, lvl.objectives.length));
  }

  function saturation(n, mode) {
    captureBase(n);
    return applyAtmos(n, mode === "holdout" ? null : current.atmos);
  }

  function addTo(obj, add) {
    if (!add) return obj;
    return Object.fromEntries(Object.keys(SLKinds).map((k) => [k, Math.max(0, (obj[k] || 0) + (add[k] || 0))]));
  }

  function only(obj, kind) {
    if (!kind) return obj;
    const { gull = 0, hound = 0, stevedore = 0 } = obj;
    const total = hound + stevedore + (kind === "gull" ? gull : Math.ceil(gull * 0.5));
    return { gull: 0, hound: 0, stevedore: 0, [kind]: total };
  }

  function applyTuning(flow, tune, mode, relayCount) {
    if (mode === "holdout") return;
    const m = current.mods || {};
    const total = Math.max(3, relayCount || current.relays.length);
    const waves = flow.waves.slice(0, total).map((w) => ({ ...w }));
    while (waves.length < total) {
      const last = waves[waves.length - 1];
      waves.push({ gull: last.gull + 1, hound: last.hound + (waves.length % 2) });
    }
    flow.waves = waves.map((w) => only(addTo(w, m.waveAdd), m.only));
    flow.patrol = only(addTo(flow.patrol, m.patrol), m.only);
    flow.maxAlive += m.maxAliveAdd || 0;
    flow.pursuitExtra = Math.max(0, flow.pursuitExtra + (m.pursuitAdd || 0));
    if (!tune) return;
    const hp = m.hpMul || 1;
    const dmg = m.dmgMul || 1;
    if (tune.gull) {
      tune.gull.hp = Math.round(tune.gull.hp * hp);
      tune.gull.boltDamage *= dmg;
    }
    if (tune.hound) {
      tune.hound.hp = Math.round(tune.hound.hp * hp);
      tune.hound.shotDamage *= dmg;
      tune.hound.lungeDamage *= dmg;
    }
    for (const role of Object.values(tune.stevedore || {})) {
      role.hp = Math.round(role.hp * hp);
      role.shotDamage *= dmg;
      role.punch && (role.punch *= dmg);
    }
  }

  function pursuitKind(roll) {
    const m = current.mods || {};
    if (m.only) return m.only;
    const kinds = Object.keys(SLKinds);
    const shares = kinds.reduce((sum, k) => sum + (m.mix?.[k] || 0), 0);
    if (shares <= 0) return roll < (m.gullShare ?? 0.6) ? "gull" : "hound";
    let left = roll * shares;
    return kinds.find((k) => (left -= m.mix[k] || 0) < 0);
  }

  function objectiveText(total) {
    return `Cut the ${NUM[total] || total} uplink relays`;
  }

  function ratingPoints(time) {
    const [fast, ok] = current.par || [270, 400];
    return time < fast ? 2 : time < ok ? 1 : 0;
  }

  function fmt(t) {
    t = Math.max(0, Math.ceil(t));
    return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  }

  let topEl = null;
  function hudTop() {
    if (topEl) return topEl;
    const ui = document.getElementById("ui");
    if (!ui) return null;
    topEl = document.createElement("div");
    topEl.className = "sl-top";
    ui.appendChild(topEl);
    return topEl;
  }

  function timer() {
    if (timerEl) return timerEl;
    const ui = hudTop();
    if (!ui) return null;
    timerEl = document.createElement("div");
    timerEl.className = "sl-timer";
    timerEl.hidden = !0;
    timerEl.innerHTML = "<span>Reboot in</span><b>00:00</b>";
    ui.appendChild(timerEl);
    return timerEl;
  }

  function update(n, dt, state, run) {
    const mission = run && run.mode !== "holdout";
    const limit = mission ? current.timeLimit || 0 : 0;
    const el = limit ? timer() : timerEl;
    const live = state === "playing" || state === "intro";
    topEl && (topEl.hidden = !live);
    if (el) {
      el.hidden = !(limit && live);
      if (limit && live) {
        const left = limit - run.time;
        el.querySelector("b").textContent = fmt(left);
        el.classList.toggle("low", left < 60);
      }
    }
    if (state !== "playing" || !mission) return null;
    const th = current.atmos && current.atmos.thunder;
    if (th) {
      thunderT -= dt;
      if (thunderT <= 0) {
        thunderT = th * (0.6 + Math.random() * 0.8);
        n.events.emit("thunder", { intensity: 0.55 + Math.random() * 0.45 });
      }
    }
    if (limit && !expired && run.time >= limit) {
      expired = !0;
      return "expired";
    }
    return null;
  }

  return {
    OPS,
    RELAYS,
    byId,
    get current() {
      return current;
    },
    get walk() {
      return walk();
    },
    get expired() {
      return expired;
    },
    select,
    placeRelays,
    beforeReset,
    saturation,
    applyTuning,
    pursuitKind,
    objectiveText,
    ratingPoints,
    update,
    fmt,
    hudTop,
    tasksOf: (op) => (op || current).tasks,
  };
})();
