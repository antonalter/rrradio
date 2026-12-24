/* rrradio · the metro plan and how it grows (no DOM: runs in the page, the extension and Node).
   The plan (Anton, variant A, 24.12.2026): one line of seven stations with Union Sq in the middle, and rings round it. A ring is a
   depth: Union Sq is Core, Global and Library lie on ring 1 (Orbit), Lakefield and Powerhouse on ring 2 (Drift), Arrivals and Deepot
   on ring 3 (Void). The left half of a ring belongs to the left station, the right half to the right one, and its small stations
   stand on that half, chosen beforehand by their tags; Union Sq's own stand on the street through the centre. All of them are on
   the plan from the start; they open one by one from what the listener keeps, the first within the first few tracks. */
(function (root) {
  'use strict';
  const HUB = 'taste', CENTRE = 'club', LINE = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste'], RING = LINE;
  const LEVEL = { club: 0, global: 1, clock: 1, tube: 2, cellar: 2, fresh: 3, taste: 3 }, SIDE = { fresh: -1, tube: -1, global: -1, club: 0, clock: 1, cellar: 1, taste: 1 }, DEPTH = ['Core', 'Orbit', 'Drift', 'Void'];
  /* station colours: hue, saturation, lightness on dark; a light page takes off 30 */
  /* the colour of a station is the colour of its ring (rrcolor.js) */
  const col = k => root.RRColor.level(LEVEL[k]);

  /* the small stations of each big one, from the nearest to the farthest. Tags stay inside the station's own frame (STATIONS.md); the test checks it */
  const PLACES = {
    fresh: [
      ['gate-a', 'Night Flight', 'new club records, straight from the pressing plant', ['techno', 'house', 'electro', 'breakbeat', 'bass music']],
      ['gate-b', 'Red-Eye', 'new guitars that kept somebody awake', ['post-punk', 'shoegaze', 'indie rock', 'noise rock', 'art rock']],
      ['window', 'Window Seat', 'new songs by one person and a view', ['singer-songwriter', 'folk', 'indie folk', 'americana']],
      ['dutyfree', 'Duty Free', 'new pop, slightly cheaper up here', ['pop', 'indie pop', 'art pop', 'electropop', 'r&b']],
      ['gate-c', 'Soft Landing', 'new and quiet, for the last twenty minutes of a flight', ['ambient', 'modern classical', 'jazz', 'ambient jazz']],
      ['cabin', 'Overnight Bag', 'new rap and beats, one bag only', ['hip hop', 'hip-hop', 'rap', 'abstract hip-hop', 'boom bap']],
      ['layover', 'Layover', 'new dub and downtempo between two flights', ['dub', 'downtempo', 'trip-hop', 'reggae']],
      ['gate-d', 'Long Haul', 'new records from far away', ['afrobeat', 'highlife', 'cumbia', 'global', 'latin']],
      ['cargo', 'Cargo', 'new bass, too heavy for the cabin', ['drum and bass', 'dubstep', 'jungle', 'uk garage', 'grime']],
      ['transit', 'Transit', 'reissues changing planes', ['reissue', 'archival', 'compilation']],
      ['turbulence', 'Turbulence', 'new noise, fasten your seat belts', ['noise', 'industrial', 'drone', 'experimental', 'power electronics']],
      ['customs', 'Customs', 'new metal, detected at the gate', ['metal', 'black metal', 'doom metal', 'hardcore', 'punk']],
      ['walkway', 'Moving Walkway', 'for the way to work, everything on it came out this season', [], { mix: { 'fresh/dutyfree': 3, 'fresh/gate-a': 2, 'fresh/gate-b': 2, 'fresh/cabin': 2, 'fresh/layover': 1 }, gate: { bpm: [95, 135], energy: [0.45, 0.9] } }],
      ['mirrors', 'Gate Mirrors', 'for getting ready, one last look before boarding', [], { mix: { 'fresh/dutyfree': 3, 'fresh/gate-a': 3, 'fresh/gate-d': 2 }, gate: { bpm: [100, 130], energy: [0.5, 0.95], dance: [0.6, 1] } }]
    ],
    /* Global is a round fair of countries: every place is one of them, or a few that share a music */
    global: [
      ['tropic', 'Tropic Passage', 'Brazil, from samba to the strange end of tropicália', ['tropicália', 'mpb', 'samba', 'brazilian']],
      ['lagos', 'Lagos Arcade', 'Nigeria and Ghana, long afrobeat and highlife, nobody in a hurry', ['afrobeat', 'highlife', 'juju', 'afro-funk']],
      ['kissa', 'Kissa', 'Japan, a listening bar the size of a cupboard', ['city pop', 'japanese jazz', 'kayokyoku', 'japanese']],
      ['malecon', 'Malecón', 'Cuba, son and boogaloo along the sea wall', ['son', 'salsa', 'boogaloo', 'latin jazz', 'cuban', 'bolero']],
      ['cumbia', 'Cumbia Crossing', 'Colombia and Peru, accordions and slow tape', ['cumbia', 'chicha', 'cumbia rebajada', 'champeta']],
      ['kinshasa', 'Kinshasa Dancing', 'Congo, rumba and soukous, guitars until morning', ['soukous', 'congolese rumba', 'rumba', 'african']],
      ['bosphorus', 'Bosphorus Stairs', 'Turkey, Anatolian rock, fuzz and saz', ['anatolian rock', 'turkish psychedelic', 'turkish', 'arabesque']],
      ['addis', 'Addis Terrace', 'Ethiopia, horns and five-note scales, late afternoon', ['ethio-jazz', 'ethiopian', 'tizita']],
      ['balkan', 'Balkan Halt', 'Romania, Serbia, Bulgaria, brass and women’s choirs', ['balkan', 'balkan brass', 'bulgarian', 'romani', 'klezmer']],
      ['cairo', 'Cairo Roof', 'Egypt and Syria, strings, belly guitars and dabke above the traffic', ['arabic', 'dabke', 'egyptian', 'tarab', 'shaabi']],
      ['monsoon', 'Monsoon Hall', 'India and Pakistan, film strings and qawwali while it rains', ['bollywood', 'qawwali', 'indian', 'hindustani', 'ghazal']],
      ['maghreb', 'Maghreb Court', 'Morocco, Algeria, Tunisia, gnawa, rai and chaabi round the fountain', ['rai', 'raï', 'chaabi', 'gnawa', 'maghreb', 'moroccan', 'algerian']],
      ['gong', 'Gong Yard', 'Indonesia and old courts of Asia, gamelan, metal in the open air', ['gamelan', 'gagaku', 'guqin', 'court music']],
      ['sahara', 'Sahara Halt', 'Mali and Niger, desert blues, one guitar line to the horizon', ['desert blues', 'tuareg', 'tishoumaren', 'malian', 'mande']],
      ['tango', 'Milonga Corner', 'Argentina, tango, two steps and a pause', ['tango', 'nuevo tango', 'argentine']],
      ['fado', 'Fado Steps', 'Portugal and Cape Verde, fado and morna down to the harbour', ['fado', 'morna', 'coladeira']],
      ['flamenco', 'White Cave', 'Spain, flamenco in a whitewashed cave', ['flamenco', 'cante jondo']],
      ['rebetiko', 'Hash Pier', 'Greece, rebetiko, the port after midnight', ['rebetiko', 'laïko', 'greek']],
      ['tehran', 'Tehran Garden', 'Iran, water channels, poems and an electric band', ['persian', 'iranian']],
      ['caucasus', 'Long Feast', 'Georgia and Armenia, three voices, a duduk, a table without end', ['georgian', 'armenian', 'duduk']],
      ['joburg', 'Joburg Rank', 'South Africa, mbaqanga and maskandi between the minibuses', ['mbaqanga', 'maskandi', 'kwaito', 'south african']],
      ['mekong', 'Mekong Ferry', 'Cambodia, Thailand, Laos, molam and lost rock on a ferry', ['cambodian', 'molam', 'mor lam', 'luk thung', 'khmer']],
      ['zinc', 'Zinc Counter', 'France, chanson and yé-yé at the bar', ['chanson', 'yé-yé', 'french']],
      ['plaza', 'Plaza of Trumpets', 'Mexico, ranchera and son jarocho round the bandstand', ['ranchera', 'mariachi', 'son jarocho', 'norteño', 'mexican']],
      ['calypso', 'Calypso Yard', 'Trinidad, Haiti, Guadeloupe, steel pans in a back yard', ['calypso', 'zouk', 'kompa', 'compas', 'soca']],
      ['seoul', 'Seoul Underpass', 'Korea, court zithers, trot and fuzz below eight lanes', ['korean', 'trot', 'gugak', 'pansori']],
      ['jaffa', 'Port Warehouse', 'Israel and Yemen, songs that came by ship', ['israeli', 'mizrahi', 'yemenite', 'ladino']],
      ['market', 'Market Kitchen', 'for cooking, whatever was fresh this morning', [], { mix: { 'global/lagos': 2, 'global/malecon': 3, 'global/tropic': 3, 'global/cumbia': 2, 'global/zinc': 1 }, gate: { bpm: [85, 130], energy: [0.35, 0.85] } }]
    ],
    club: [
      ['jacks', 'Jack’s', 'deep and soulful house, Chicago first', ['deep house', 'chicago house', 'house', 'outsider house']],
      ['mirror', 'Mirror Hall', 'disco, boogie and Italians in white suits', ['italo disco', 'disco', 'boogie', 'nu disco', 'hi-nrg']],
      ['terrace', 'White Terrace', 'balearic, the sun is always about to rise', ['balearic', 'lo-fi house', 'progressive house']],
      ['silvercity', 'Silvercity', 'a glass tower with a groove laboratory inside', ['leftfield', 'minimal', 'tech house']],
      ['acid', 'Acid Stairs', 'one small box, every possible squelch', ['acid house', 'acid', 'acid techno']],
      ['wire', 'Wire Street', 'electro, everything under low voltage', ['electro', 'electro-funk', 'miami bass', 'freestyle']],
      ['echo', 'Echo Shaft', 'dub techno, mostly the space between hits', ['dub techno', 'detroit techno']],
      ['pressure', 'Pressure Yard', 'breaks, jungle and two-step under the arches', ['jungle', 'drum and bass', 'breakbeat', 'breaks', 'uk garage', '2-step']],
      ['sub', 'Sub Level', 'dubstep and grime below the street', ['dubstep', 'grime', 'uk bass', 'bass music']],
      ['dungeon', 'Dungeon', 'cold minimal, body music behind the side door', ['ebm', 'industrial techno', 'new beat', 'minimal techno']],
      ['hangar', 'Hangar', 'hard techno and rave, no chairs', ['hard techno', 'hardcore techno', 'rave', 'techno']],
      ['footbridge', 'Footbridge', '160 beats a minute, crossed on foot', ['footwork', 'juke', 'ghetto house', 'ghettotech']],
      ['kiosk', 'Sunday Kiosk', 'afro house and amapiano, a log drum under the awning', ['afro house', 'amapiano', 'gqom', 'afro tech']],
      ['overpass', 'Speed Overpass', 'speed garage and bassline, the road above hums along', ['speed garage', 'bassline']],
      ['press', 'Press Shop', 'hardgroove and schranz, one stroke every half second', ['schranz', 'hardgroove', 'tribal techno']],
      ['lens', 'Lens Shop', 'microhouse, grooves the size of a screw', ['microhouse', 'deep tech']],
      ['parking', 'Level Minus Three', 'gabber and hardcore in a car park, the ramps shake', ['gabber', 'happy hardcore', 'hardstyle']],
      ['flat', 'Third-Floor Flat', 'a party in somebody’s flat, the neighbours came too', [], { mix: { 'club/mirror': 3, 'club/jacks': 3, 'club/kiosk': 2, 'taste/soul': 2, 'global/lagos': 1 }, gate: { bpm: [105, 128], energy: [0.55, 0.95], dance: [0.65, 1] } }],
      ['embankment', 'Embankment Run', 'for running, along the river and back', [], { mix: { 'club/hangar': 2, 'club/wire': 2, 'club/pressure': 2, 'club/overpass': 2, 'club/acid': 1 }, gate: { bpm: [150, 180], half: 1, energy: [0.7, 1] } }],
      ['laundry', 'Launderette', 'for housework, forty minutes a wash', [], { mix: { 'club/mirror': 3, 'taste/soul': 3, 'global/malecon': 2, 'taste/sugar': 1 }, gate: { bpm: [100, 130], energy: [0.5, 0.9] } }]
    ],
    cellar: [
      ['dynamo', 'Dynamo', 'minimal synth, driven by one belt', ['minimal synth']],
      ['control', 'Control Room', 'early machines and people in lab coats', ['electroacoustic', 'electro-acoustic']],
      ['turbine', 'Turbine Hall', 'industrial, at full load', ['industrial', 'post-industrial', 'industrial music']],
      ['tape', 'Tape Room', 'musique concrète, scissors and glue', ['musique concrete', 'musique concrète', 'tape music', 'acousmatic', 'acousmatic music', 'tape loop']],
      ['cooling', 'Cooling Tower', 'dark ambient that takes an hour to fall', ['dark ambient', 'isolationism', 'dark drone']],
      ['yard', 'Night Yard', 'field recordings after the last shift', ['field recordings']],
      ['cutup', 'Cut-Up Desk', 'collage, other people’s sounds in a new order', ['sound collage', 'plunderphonics']],
      ['cable', 'Long Cable', 'one drone from here to the horizon', ['drone']],
      ['rust', 'Rust Gallery', 'sound art, some of it barely audible', ['sound art', 'lowercase']],
      ['choir', 'Boiler Choir', 'low voices and slow drums from the pipes', ['ritual ambient', 'martial industrial']],
      ['furnace', 'Arc Furnace', 'power electronics at 1600 degrees', ['power electronics', 'death industrial']],
      ['fuse', 'Fuse Box', 'noise, please mind your fingers', ['noise', 'harsh noise', 'japanoise', 'noise music']],
      ['coal', 'Coal Bunker', 'drone metal and sludge, shovelled slowly', ['drone metal', 'sludge metal', 'funeral doom']],
      ['relay', 'Relay Room', 'rhythmic noise, a wall of switches that found a beat', ['rhythmic noise', 'power noise', 'technoid']],
      ['short', 'Short Circuit', 'breakcore, the fuses gave up', ['breakcore', 'digital hardcore', 'speedcore']],
      ['crypt', 'Boiler Crypt', 'dungeon synth, candles between the pipes', ['dungeon synth', 'winter synth']],
      ['bench', 'Test Bench', 'free improvisation, every part is taken off and tried', ['free improvisation', 'eai', 'onkyo']],
      ['patch', 'Patch Bay', 'modular synthesis, a thousand short cables', ['modular synth', 'modular synthesis', 'early electronic']],
      ['shaft', 'Lift Shaft', 'deconstructed club, the floor is missing', ['deconstructed club', 'post-club']],
      ['coldstore', 'Cold Store', 'witch house and dark electro, you can see your breath', ['witch house', 'dark electro', 'aggrotech']],
      ['nightshift', 'Night Shift', 'for the hours when you are the only one awake, at a game or a machine', [], { mix: { 'cellar/cooling': 3, 'cellar/relay': 2, 'club/dungeon': 2, 'club/echo': 2, 'cellar/dynamo': 1 }, gate: { energy: [0.3, 0.8], inst: 0.6 } }]
    ],
    tube: [
      ['boathouse', 'Boathouse', 'acid folk, damp wood, one lamp', ['psychedelic folk', 'acid folk', 'psych folk', 'freak folk', 'folk']],
      ['pier', 'North Pier', 'post-punk and coldwave, facing the wind', ['post-punk', 'coldwave', 'minimal wave', 'new wave']],
      ['jangle', 'Jangle Jetty', 'twelve strings and a raincoat', ['jangle pop', 'c86', 'britpop', 'indie']],
      ['lido', 'Acid Lido', 'psychedelic rock from the sunny side', ['psychedelic rock', 'acid rock', 'psychedelic', 'psych', 'sunshine pop']],
      ['reeds', 'The Reeds', 'home recordings with birds in them', ['lo-fi', 'singer-songwriter', 'folk rock']],
      ['fog', 'Fog Signal', 'shoegaze and dream pop, visibility four metres', ['shoegaze', 'dream pop']],
      ['barge', 'Blues Barge', 'blues rock, loaded to the waterline', ['blues rock', 'classic rock', 'rock']],
      ['baroque', 'Baroque Boats', 'harpsichords on a rowing boat', ['baroque pop', 'art rock']],
      ['garage9', 'Garage No. 9', 'three chords, one of them stolen', ['garage rock', 'garage', 'proto-punk', 'punk', 'punk rock']],
      ['slow', 'Slow Water', 'slowcore and post-rock, it takes the time it takes', ['slowcore', 'post-rock']],
      ['lock', 'Canterbury Lock', 'odd time signatures and good tea', ['canterbury scene', 'progressive rock']],
      ['quay', 'Stone Quay', 'stoner rock, tied to something heavy', ['stoner rock', 'heavy psych', 'hard rock']],
      ['weir', 'The Weir', 'no wave and noise rock going over the edge', ['no wave', 'art punk', 'noise rock', 'experimental rock']],
      ['motorik', 'Motorik Mile', 'krautrock on a perfectly straight road', ['krautrock', 'space rock', 'zeuhl']],
      ['flannel', 'Rain Shelter', 'grunge, wet wool and a borrowed guitar', ['grunge', 'alternative rock']],
      ['college', 'College Boats', 'indie rock, rowed by eight', ['indie rock', 'college rock', 'noise pop']],
      ['slipway', 'Surf Slip', 'surf rock on a lake without waves', ['surf rock', 'surf', 'rockabilly']],
      ['knots', 'Knot Board', 'math rock and emo, tied and untied', ['math rock', 'emo', 'midwest emo']],
      ['croft', 'Croft Landing', 'british and celtic folk, peat smoke across the water', ['british folk', 'celtic', 'irish folk']],
      ['quarry', 'The Quarry', 'hardcore punk, thrown in from the edge', ['hardcore punk', 'post-hardcore']],
      ['shoreroad', 'Shore Road', 'for driving, one hand on the wheel, the lake on the left', [], { mix: { 'tube/motorik': 3, 'tube/college': 2, 'tube/lido': 2, 'tube/barge': 2, 'tube/pier': 1 }, gate: { bpm: [95, 150], energy: [0.45, 0.9] } }],
      ['towpath', 'Towpath', 'for walking, at the speed of a horse and a barge', [], { mix: { 'tube/boathouse': 3, 'tube/reeds': 3, 'tube/croft': 2, 'tube/jangle': 2, 'tube/slow': 1 }, gate: { bpm: [85, 125], energy: [0.15, 0.6] } }]
    ],
    clock: [
      ['reading', 'Reading Room', 'solo piano, page after page', ['modern classical', 'neoclassical', 'solo piano', 'piano', 'minimalism']],
      ['courtyard', 'Courtyard', 'nylon strings and bossa in the shade', ['bossa nova', 'fingerstyle', 'guitar', 'acoustic']],
      ['desk', 'Night Desk', 'cool jazz under one green lamp', ['cool jazz', 'ambient jazz', 'chamber jazz', 'ecm', 'jazz']],
      ['film', 'Film Room', 'library music and scores without their films', ['library music', 'soundtrack', 'film score']],
      ['archive', 'Archive', 'ambient from the lower shelves', ['ambient', 'field recordings', 'fourth world', 'ambient electronic']],
      ['chamber', 'Chamber Hall', 'strings, nobody coughs', ['chamber music', 'contemporary classical', 'classical']],
      ['stacks', 'Modal Stacks', 'spiritual jazz, shelved by scale', ['spiritual jazz', 'modal jazz', 'avant-garde jazz']],
      ['garden', 'Winter Garden', 'Japanese environmental music, glass roof', ['kankyō ongaku', 'environmental', 'japanese ambient', 'new age']],
      ['raga', 'Raga Room', 'one scale, one afternoon', ['raga', 'hindustani classical', 'kora', 'harp']],
      ['micro', 'Micro Room', 'clicks, cuts and dust under a magnifying glass', ['microsound', 'glitch', 'clicks and cuts', 'lowercase']],
      ['dome', 'Planetarium', 'space ambient under a painted sky', ['space ambient', 'drone', 'tribal ambient']],
      ['choir', 'Choir Stalls', 'early music and chant, the ceiling sings back', ['early music', 'gregorian chant', 'choral', 'renaissance']],
      ['organ', 'Organ Loft', 'pipes from the floor to the roof, one breath each', ['organ', 'pipe organ']],
      ['oud', 'Oud Cabinet', 'oud, ney and maqam behind carved doors', ['oud', 'maqam', 'persian classical', 'taqsim']],
      ['sleep', 'Night Shelf', 'for falling asleep, the lamps go out one by one', [], { mix: { 'clock/archive': 4, 'clock/dome': 2, 'clock/garden': 2, 'clock/reading': 2, 'cellar/cable': 1 }, gate: { energy: [0, 0.28], loud: [-60, -14], inst: 0.7 } }],
      ['cell', 'Silent Cell', 'for meditation, a room with one chair', [], { mix: { 'clock/garden': 3, 'clock/raga': 3, 'clock/organ': 2, 'clock/archive': 2, 'global/gong': 1 }, gate: { energy: [0, 0.35], inst: 0.6 } }],
      ['longtable', 'Long Table', 'for work and study, everybody else is reading too', [], { mix: { 'clock/reading': 3, 'clock/film': 2, 'clock/desk': 2, 'clock/micro': 1, 'taste/lofi': 2 }, gate: { energy: [0.08, 0.5], inst: 0.6 } }],
      ['terminal', 'Terminal Room', 'for writing code, green letters and no words', [], { mix: { 'club/echo': 3, 'club/lens': 2, 'taste/glass': 2, 'clock/dome': 2, 'clock/micro': 1 }, gate: { bpm: [90, 132], energy: [0.25, 0.75], inst: 0.7 } }],
      ['gym', 'Basement Gym', 'for training, under the book stacks, nobody whispers here', [], { mix: { 'club/hangar': 3, 'club/press': 2, 'club/pressure': 2, 'taste/trap': 2, 'taste/breaks': 1 }, gate: { bpm: [120, 150], energy: [0.7, 1] } }],
      ['mats', 'Mat Room', 'for yoga and stretching, sun on the floorboards', [], { mix: { 'clock/garden': 3, 'clock/courtyard': 2, 'clock/raga': 2, 'taste/smoke': 1, 'clock/archive': 2 }, gate: { bpm: [60, 110], energy: [0.05, 0.45] } }]
    ],
    /* Deepot takes what no other station has room for */
    taste: [
      ['soul', 'Soul Shed', 'soul and funk, still warm', ['soul', 'funk', 'gospel', 'northern soul']],
      ['breaks', 'Beat Depot', 'hip-hop, sampled on the premises', ['hip hop', 'hip-hop', 'rap', 'boom bap', 'abstract hip-hop', 'instrumental hip-hop']],
      ['siding', 'Dub Siding', 'reggae and dub, echo included', ['dub', 'reggae', 'roots reggae', 'dancehall']],
      ['smoke', 'Smoke Carriage', 'trip-hop and downtempo, windows open', ['trip-hop', 'downtempo', 'chillout']],
      ['fusion', 'Fusion Works', 'jazz-funk, all gears turning', ['jazz-funk', 'fusion', 'free jazz']],
      ['velvet', 'Velvet Car', 'r&b on soft seats', ['r&b', 'neo-soul', 'rnb']],
      ['glass', 'Glass Car', 'idm, every wheel in its own time', ['idm', 'glitch', 'braindance', 'electronica']],
      ['sugar', 'Sugar Wagon', 'pop, unwrapped', ['pop', 'synth-pop', 'synthpop', 'indie pop', 'electropop', 'art pop']],
      ['turntable', 'Blues Turntable', 'blues, turning slowly', ['blues', 'delta blues', 'electric blues']],
      ['freight', 'Slow Freight', 'country and americana, two hundred wagons long', ['country', 'americana', 'bluegrass', 'indie folk']],
      ['nightcar', 'Night Car', 'darkwave and gothic rock, curtains drawn', ['darkwave', 'gothic rock', 'deathrock']],
      ['heavy', 'Heavy Goods', 'metal, over the weight limit', ['metal', 'heavy metal', 'doom metal', 'black metal', 'death metal', 'thrash metal']],
      ['lofi', 'Pencil Car', 'lo-fi beats, a window seat with homework', ['lo-fi hip hop', 'lofi hip hop', 'lo-fi beats', 'chillhop']],
      ['hyper', 'Neon Bubble', 'hyperpop, everything shines too much', ['hyperpop', 'pc music', 'bubblegum bass']],
      ['aurora', 'Aurora Hall', 'trance, lights that never quite arrive', ['trance', 'goa trance', 'psytrance', 'progressive trance']],
      ['melodic', 'Long Fade', 'melodic house and techno, a sunset that lasts all evening', ['melodic techno', 'melodic house', 'organic house']],
      ['latin', 'Hot Platform', 'reggaeton and latin pop, the doors stay open', ['reggaeton', 'latin pop', 'dembow']],
      ['trap', 'Tinted Glass', 'trap and drill, engines running', ['trap', 'drill', 'uk drill', 'cloud rap']],
      ['idol', 'Idol Car', 'k-pop and j-pop, rehearsed to the millimetre', ['k-pop', 'j-pop']],
      ['danfo', 'Yellow Bus', 'afrobeats, eighteen seats, thirty people', ['afrobeats', 'afropop', 'alté']],
      ['midnight', 'Midnight Coupé', 'synthwave and vaporwave, a night drive on rails', ['synthwave', 'vaporwave', 'chillwave']],
      ['arcade', 'Coin Car', 'game music and chiptune, one more coin', ['video game music', 'chiptune', 'chiptunes']],
      ['loft', 'West Loft', 'broken beat and nu jazz, rehearsal with the window open', ['broken beat', 'bruk', 'nu jazz']],
      ['steam', 'Steam Car', 'for unwinding, tiles, fog and warm water', [], { mix: { 'taste/smoke': 3, 'taste/velvet': 2, 'taste/siding': 2, 'club/terrace': 2, 'clock/garden': 1 }, gate: { bpm: [65, 115], energy: [0.1, 0.55] } }]
    ]
  };
  /* who to start with: a planted stop plays these at once, and a track whose tags nobody knows still finds its place by the artist */
  const HANDS = {   /* by hand */
    'global/addis': 'Mulatu Astatke|Hailu Mergia|Getatchew Mekurya|Mahmoud Ahmed|Tlahoun Gèssèssè|Emahoy Tsegué-Maryam Guèbrou|Girma Bèyènè|Alèmayèhu Eshèté',
    'global/lagos': 'Fela Kuti|Tony Allen|Ebo Taylor|King Sunny Adé|Orlando Julius|Pat Thomas|Orchestre Poly-Rythmo de Cotonou|Gyedu-Blay Ambolley',
    'global/bosphorus': 'Barış Manço|Selda Bağcan|Erkin Koray|Moğollar|Cem Karaca|Altın Gün|Edip Akbayram|3 Hürel|Gaye Su Akyol',
    'global/kissa': 'Haruomi Hosono|Ryo Fukui|Taeko Ohnuki|Tatsuro Yamashita|Minako Yoshida|Hiroshi Suzuki|Masayoshi Takanaka|Anri',
    'global/gong': 'Gamelan Semar Pegulingan|Gamelan Sekar Jaya|Lou Harrison|Wu Man|Tokyo Gakuso|Reigakusha',
    'global/tropic': 'Os Mutantes|Tom Zé|Gal Costa|Jorge Ben|Caetano Veloso|Novos Baianos|Arthur Verocai|Marcos Valle|Azymuth',
    'global/cumbia': 'Los Mirlos|Juaneco y Su Combo|Los Destellos|Andrés Landero|Lisandro Meza|Los Wembler\'s de Iquitos|Celso Piña|Meridian Brothers|Son Palenque',
    'club/jacks': 'Larry Heard|Mr. Fingers|Moodymann|Theo Parrish|Ron Trent|Marshall Jefferson|Kerri Chandler|Frankie Knuckles|Glenn Underground',
    'club/dungeon': 'Front 242|Nitzer Ebb|DAF|Terence Fixmer|Broken English Club|Phase Fatale|Silent Servant|Ancient Methods|Surgeon|Regis',
    'club/silvercity': 'Ricardo Villalobos|Leftfield|Akufen|Luomo|Petre Inspirescu|Isolée|Matthew Herbert',
    'club/acid': 'Phuture|DJ Pierre|Plastikman|Hardfloor|Tin Man|Bam Bam|Sleezy D.',
    'club/pressure': 'Goldie|LTJ Bukem|Photek|Dillinja|El-B|Source Direct|Digital Mystikz|MJ Cole|Tessela|Special Request',
    'club/mirror': 'Giorgio Moroder|Alexander Robotnick|Patrick Cowley|Klein & M.B.O.|Lindstrøm|Todd Terje|Cerrone|Leroy Burgess',
    'club/echo': 'Basic Channel|Maurizio|Deepchord|Echospace|Monolake|Robert Hood|Rod Modell|Fluxion|Vladislav Delay|Porter Ricks',
    'club/footbridge': 'DJ Rashad|RP Boo|DJ Spinn|Jlin|Traxman|DJ Nate|DJ Deeon|DJ Assault|DJ Manny',
    'cellar/tape': 'Pierre Schaeffer|Pierre Henry|Bernard Parmegiani|Luc Ferrari|Éliane Radigue|Beatriz Ferreyra|François Bayle|Lionel Marchetti',
    'cellar/turbine': 'Throbbing Gristle|SPK|Einstürzende Neubauten|Test Dept|Cabaret Voltaire|Esplendor Geométrico|Nurse with Wound|Coil|Zoviet France',
    'cellar/cooling': 'Lustmord|Thomas Köner|Atrium Carceri|Deathprod|raison d\'être|Kevin Drumm|Kali Malone|Phill Niblock',
    'cellar/fuse': 'Merzbow|Masonna|Whitehouse|Prurient|Incapacitants|Hijokaidan|Wolf Eyes|Pharmakon|Puce Mary',
    'cellar/choir': 'In Slaughter Natives|Arcana|Ordo Rosarius Equilibrio|Laibach|Sephiroth|Desiderii Marginis',
    'cellar/control': 'Daphne Oram|Delia Derbyshire|Laurie Spiegel|Tod Dockstader|Morton Subotnick|Karlheinz Stockhausen|Iannis Xenakis|Oskar Sala',
    'tube/boathouse': 'Vashti Bunyan|Comus|The Incredible String Band|Linda Perhacs|Pentangle|Espers|Bridget St John|Sibylle Baier|Mark Fry',
    'tube/pier': 'The Sound|Asylum Party|Trisomie 21|Clan of Xymox|The Chameleons|Lebanon Hanover|Martin Dupont|Kas Product|Josef K',
    'tube/fog': 'Slowdive|Bark Psychosis|Cocteau Twins|Pale Saints|Codeine|Low|A.R. Kane|Drop Nineteens|Flying Saucer Attack',
    'tube/motorik': 'Neu!|Can|Harmonia|La Düsseldorf|Amon Düül II|Ash Ra Tempel|Magma|Agitation Free|Michael Rother',
    'tube/garage9': 'The Sonics|The Monks|The Seeds|The Stooges|The Gories|Dead Moon|Los Saicos|The Saints|Thee Oh Sees',
    'tube/weir': 'Teenage Jesus and the Jerks|James Chance & The Contortions|Swans|This Heat|Glenn Branca|Live Skull',
    'tube/lido': 'The 13th Floor Elevators|The United States of America|Silver Apples|The Pretty Things|Strawberry Alarm Clock|Kaleidoscope|The Zombies|White Noise',
    'clock/reading': 'Erik Satie|Philip Glass|Nils Frahm|Hania Rani|Federico Mompou|Hans Otte|Harold Budd|Dustin O\'Halloran|Goldmund',
    'clock/micro': 'Ryoji Ikeda|Alva Noto|Oval|Taylor Deupree|Microstoria|Jan Jelinek|Fennesz|Frank Bretschneider|Pole',
    'clock/desk': 'Bill Evans|Chet Baker|Jimmy Giuffre|Keith Jarrett|Jan Garbarek|Paul Desmond|Ahmad Jamal|Tord Gustavsen Trio|Alice Coltrane',
    'clock/archive': 'Brian Eno|Jon Hassell|Stars of the Lid|Chris Watson|Biosphere|William Basinski|Laraaji|Loscil|Hiroshi Yoshimura',
    'clock/garden': 'Hiroshi Yoshimura|Midori Takada|Satoshi Ashikawa|Yoshio Ojima|Takashi Kokubo|Inoyama Land|Susumu Yokota|Haruomi Hosono',
    'clock/courtyard': 'João Gilberto|Luiz Bonfá|Baden Powell|John Fahey|Leo Kottke|José González|Laurindo Almeida|Bola Sete|Robbie Basho',
    'clock/film': 'Piero Umiliani|Bruno Nicolai|Ennio Morricone|Piero Piccioni|Sven Libaek|Janko Nilović|Basil Kirchin|Alessandro Alessandroni|David Shire',
    'global/cairo': 'Omar Khorshid|Omar Souleyman|Umm Kulthum|Fairuz|Abdel Halim Hafez|Ahmed Adaweyah|Mohamed Abdel Wahab|Ihsan Al-Munzer',
    'global/maghreb': 'Cheikha Rimitti|Ahmed Fakroun|Maalem Mahmoud Gania|Nass El Ghiwane|Dahmane El Harrachi|Khaled|Rachid Taha|Innov Gnawa',
    'global/sahara': 'Tinariwen|Bombino|Mdou Moctar|Ali Farka Touré|Les Filles de Illighadad|Tamikrest|Group Inerane|Songhoy Blues',
    'global/kinshasa': 'Franco|TPOK Jazz|Tabu Ley Rochereau|Docteur Nico|Kanda Bongo Man|Papa Wemba|Zaïko Langa Langa|Konono Nº1',
    'global/balkan': 'Taraf de Haïdouks|Fanfare Ciocărlia|Boban Marković Orkestar|Le Mystère des Voix Bulgares|Goran Bregović|Ivo Papasov|Esma Redžepova|Šaban Bajramović',
    'global/monsoon': 'R. D. Burman|Asha Bhosle|Nusrat Fateh Ali Khan|Kalyanji-Anandji|Charanjit Singh|Ananda Shankar|Bappi Lahiri',
    'global/malecon': 'Buena Vista Social Club|Joe Cuba|Ray Barretto|Willie Colón|Beny Moré|Mongo Santamaría|Eddie Palmieri',
    'club/wire': 'Drexciya|Cybotron|Egyptian Lover|Dopplereffekt|The Other People Place|Newcleus|DMX Krew|Helena Hauff',
    'club/sub': 'Burial|Skream|Benga|Mala|Kode9|Wiley|Loefah|Coki',
    'club/terrace': 'José Padilla|A Man Called Adam|DJ Seinfeld|Chris Coco|Sueño Latino|Mark Barrott|Ross From Friends',
    'club/hangar': 'Jeff Mills|The Prodigy|Altern-8|Joey Beltram|Blawan|DVS1|Rebekah|Speedy J',
    'cellar/dynamo': 'Oppenheimer Analysis|Absolute Body Control|Deux|Bourbonese Qualk|Xeno & Oaklander|Linear Movement',
    'cellar/cable': 'Éliane Radigue|Phill Niblock|Earth|Sunn O)))|Tony Conrad|Catherine Christer Hennix|La Monte Young',
    'cellar/cutup': 'John Oswald|Negativland|People Like Us|The Caretaker|Philip Jeck|Otomo Yoshihide',
    'cellar/furnace': 'Genocide Organ|Consumer Electronics|Ramleh|Brighter Death Now|Con-Dom|Anenzephalia',
    'cellar/yard': 'Chris Watson|Jana Winderen|Francisco López|Annea Lockwood|BJ Nilsen|Hildegard Westerkamp',
    'cellar/rust': 'Alvin Lucier|Christina Kubisch|Steve Roden|Bernhard Günter|Rolf Julius|Akio Suzuki',
    'tube/jangle': 'The Byrds|Felt|The Pastels|Orange Juice|The Go-Betweens|Pulp|The Field Mice',
    'tube/slow': 'Galaxie 500|Duster|Red House Painters|Talk Talk|Tortoise|Mogwai|Bedhead',
    'tube/baroque': 'The Left Banke|Scott Walker|Roxy Music|Brian Eno|Sparks|John Cale|The Zombies',
    'tube/barge': 'Cream|Peter Green|Taste|The Groundhogs|Captain Beefheart|Creedence Clearwater Revival',
    'tube/lock': 'Soft Machine|Caravan|Hatfield and the North|Robert Wyatt|Gong|Matching Mole|King Crimson',
    'tube/quay': 'Kyuss|Sleep|Blue Cheer|Black Sabbath|Fu Manchu|Colour Haze|Leaf Hound',
    'tube/reeds': 'Daniel Johnston|Guided by Voices|The Microphones|Nick Drake|Bill Fay|Cate Le Bon|Jessica Pratt',
    'clock/stacks': 'Pharoah Sanders|Alice Coltrane|Yusef Lateef|Don Cherry|McCoy Tyner|Dorothy Ashby',
    'clock/chamber': 'Arvo Pärt|Kronos Quartet|Claude Debussy|Maurice Ravel|Morton Feldman|György Ligeti',
    'clock/raga': 'Ravi Shankar|Nikhil Banerjee|Toumani Diabaté|Hariprasad Chaurasia|Ali Akbar Khan|Ballaké Sissoko',
    'clock/dome': 'Steve Roach|Tangerine Dream|Klaus Schulze|Robert Rich|Vidna Obmana|Global Communication',
    'taste/soul': 'Curtis Mayfield|Aretha Franklin|Bill Withers|Sly & The Family Stone|Betty Davis|Marvin Gaye|The Meters',
    'taste/breaks': 'J Dilla|Madlib|MF DOOM|A Tribe Called Quest|DJ Premier|cLOUDDEAD|Company Flow',
    'taste/siding': 'King Tubby|Lee "Scratch" Perry|Augustus Pablo|Scientist|Burning Spear|The Congos|Mad Professor',
    'taste/smoke': 'Portishead|Massive Attack|Tricky|Nightmares on Wax|Kruder & Dorfmeister|Boards of Canada',
    'taste/fusion': 'Herbie Hancock|Roy Ayers|Weather Report|Donald Byrd|Mahavishnu Orchestra|Ornette Coleman|Lonnie Liston Smith',
    'taste/velvet': "Erykah Badu|D'Angelo|Sade|Aaliyah|SZA|Solange|Kelela",
    'taste/glass': 'Aphex Twin|Autechre|Squarepusher|µ-Ziq|Plaid|Oval|Mouse on Mars',
    'taste/sugar': 'Kate Bush|Pet Shop Boys|Robyn|Yellow Magic Orchestra|Saint Etienne|Stereolab',
    'taste/turntable': 'Robert Johnson|Skip James|Howlin’ Wolf|John Lee Hooker|Muddy Waters|R.L. Burnside|Junior Kimbrough',
    'taste/freight': 'Townes Van Zandt|Gillian Welch|Johnny Cash|Emmylou Harris|Lambchop|Karen Dalton',
    'taste/nightcar': 'Siouxsie and the Banshees|Bauhaus|Boy Harsher|Christian Death|The Cure|She Past Away',
    'taste/heavy': 'Black Sabbath|Candlemass|Darkthrone|Electric Wizard|Death|Bolt Thrower|Boris',
    'club/kiosk': 'Black Coffee|Kabza De Small|DJ Maphorisa|Culoe De Song|DJ Lag|Osunlade|Themba|Vigro Deep|Manoo',
    'club/overpass': 'Todd Edwards|Armand Van Helden|187 Lockdown|Double 99|Interplanetary Criminal|DJ Q|Tuff Jam|Sammy Virji',
    'club/press': 'Chris Liebing|Mark Broom|Ben Sims|DJ Rush|Umek|Marco Carola|The Advent|Adam Beyer|Gaetano Parisio',
    'club/lens': 'Isolée|Akufen|Jan Jelinek|Ricardo Villalobos|MyMy|Matthew Herbert|Farben|Zip',
    'club/parking': 'Rotterdam Terror Corps|Neophyte|DJ Paul Elstak|The Mover|Marc Acardipane|Angerfist|Human Resource|Euromasters',
    'cellar/coal': 'Sunn O)))|Earth|Khanate|Boris|Nadja|Skepticism|Corrupted|The Body',
    'cellar/relay': 'Winterkälte|Converter|Imminent Starvation|Esplendor Geométrico|Sonar|Noisex|Orphx|Synapscape',
    'cellar/short': 'Venetian Snares|Atari Teenage Riot|Bong-Ra|Alec Empire|Igorrr|Enduser|Sickboy|Rotator',
    'cellar/crypt': 'Mortiis|Depressive Silence|Old Tower|Lunar Womb|Secret Stairways|Fief|Erang|Thangorodrim',
    'cellar/bench': 'Derek Bailey|Evan Parker|AMM|Keith Rowe|Peter Brötzmann|Toshimaru Nakamura|John Butcher|Fred Frith',
    'cellar/patch': 'Morton Subotnick|Suzanne Ciani|Caterina Barbieri|Keith Fullerton Whitman|Alessandro Cortini|Kaitlyn Aurelia Smith|Richard Teitelbaum|Pauline Oliveros',
    'cellar/shaft': 'Arca|Lotic|Amnesia Scanner|Chino Amobi|Rabit|Elysia Crampton|Ziúr|M.E.S.H.',
    'cellar/coldstore': 'Salem|Crim3s|White Ring|oOoOO|Ritualz|Balam Acab|Mater Suspiria Vision|Holy Other|Clams Casino',
    'tube/flannel': 'Mudhoney|Nirvana|Soundgarden|Screaming Trees|Melvins|Alice in Chains|Mother Love Bone|Tad|L7',
    'tube/college': 'Pavement|Yo La Tengo|Built to Spill|Dinosaur Jr.|Sebadoh|The Breeders|Pixies|Big Thief|Alvvays',
    'tube/slipway': 'Dick Dale|The Ventures|Link Wray|The Trashmen|Man or Astro-man?|The Cramps|The Surfaris|La Luz',
    'tube/knots': 'American Football|Don Caballero|Slint|Cap’n Jazz|Polvo|toe|Sunny Day Real Estate|Hella',
    'tube/croft': 'Anne Briggs|Shirley Collins|Planxty|The Bothy Band|Fairport Convention|Lankum|Dick Gaughan|Martin Carthy',
    'tube/quarry': 'Black Flag|Minor Threat|Bad Brains|Fugazi|Hüsker Dü|At the Drive-In|Drive Like Jehu|Discharge',
    'clock/choir': 'Hildegard von Bingen|The Tallis Scholars|Thomas Tallis|Josquin des Prez|Giovanni Pierluigi da Palestrina|The Hilliard Ensemble|Pérotin|William Byrd',
    'clock/organ': 'Kali Malone|Sarah Davachi|Olivier Messiaen|Ellen Arkbro|Charlemagne Palestine|Áine O’Dwyer|Dieterich Buxtehude|Anna von Hausswolff',
    'clock/oud': 'Anouar Brahem|Munir Bashir|Rabih Abou-Khalil|Hamza El Din|Kudsi Erguner|Kayhan Kalhor|Mohammad-Reza Shajarian|Dhafer Youssef',
    'global/tango': 'Astor Piazzolla|Carlos Gardel|Aníbal Troilo|Osvaldo Pugliese|Juan D’Arienzo|Carlos Di Sarli|Roberto Goyeneche',
    'global/fado': 'Amália Rodrigues|Cesária Évora|Carlos Paredes|Bana|Mariza|Bulimundo|Alfredo Marceneiro|Lura',
    'global/flamenco': 'Camarón de la Isla|Paco de Lucía|Enrique Morente|Las Grecas|Tomatito|Carmen Linares|Estrella Morente|Sabicas',
    'global/rebetiko': 'Markos Vamvakaris|Vassilis Tsitsanis|Roza Eskenazi|Sotiria Bellou|Manolis Chiotis|Rita Abatzi|Stelios Kazantzidis',
    'global/tehran': 'Googoosh|Kourosh Yaghmaei|Hossein Alizadeh|Faramarz Aslani|Marjan|Mohsen Namjoo|Hayedeh',
    'global/caucasus': 'Djivan Gasparyan|Hamlet Gonashvili|Rustavi Choir|Ensemble Basiani|Levon Minassian|Tigran Hamasyan|Trio Mandili',
    'global/joburg': 'Mahlathini and the Mahotella Queens|Hugh Masekela|Miriam Makeba|Ladysmith Black Mambazo|Brenda Fassie|Phuzekhemisi|Abdullah Ibrahim|Soul Brothers',
    'global/mekong': 'Sinn Sisamouth|Ros Serey Sothea|Dengue Fever|Pan Ron|Dao Bandon|Khun Narin|The Paradise Bangkok Molam International Band|Yol Aularong',
    'global/zinc': 'Serge Gainsbourg|Françoise Hardy|Jacques Brel|Brigitte Fontaine|Barbara|France Gall|Jacques Dutronc|Édith Piaf',
    'global/plaza': 'Chavela Vargas|José Alfredo Jiménez|Lila Downs|Vicente Fernández|Lola Beltrán|Mariachi Vargas de Tecalitlán|Son de Madera',
    'global/calypso': 'Mighty Sparrow|Lord Kitchener|Kassav’|Tabou Combo|Calypso Rose|Coupé Cloué|David Rudder|Trinidad Steel Drum Band',
    'global/seoul': 'Shin Joong Hyun|Kim Jung Mi|San Ul Lim|Jambinai|Park Jiha|SsingSsing|Leenalchi|Black String',
    'global/jaffa': 'Ofra Haza|Zohar Argov|Yemen Blues|Ahuva Ozeri|The Idan Raichel Project|A-WA|Aris San|Yasmin Levy',
    'taste/lofi': 'Nujabes|J Dilla|Jinsang|Tomppabeats|Idealism|Knxwledge|Fat Jon|Philanthrope',
    'taste/hyper': 'SOPHIE|A. G. Cook|100 gecs|Hannah Diamond|Charli xcx|GFOTY|Danny L Harle|underscores',
    'taste/aurora': 'Paul van Dyk|Age of Love|Astral Projection|Jam & Spoon|Robert Miles|Hallucinogen|Man With No Name|BT',
    'taste/melodic': 'Stephan Bodzin|Âme|Dixon|Mind Against|Tale of Us|Gui Boratto|Rüfüs Du Sol|Lane 8',
    'taste/latin': 'Daddy Yankee|Tego Calderón|Ivy Queen|Bad Bunny|Rosalía|El Alfa|Karol G|Plan B',
    'taste/trap': 'Gucci Mane|Yung Lean|Chief Keef|Three 6 Mafia|Headie One|Future|Playboi Carti|Bladee',
    'taste/idol': 'Red Velvet|f(x)|Perfume|Hikaru Utada|NewJeans|SHINee|Kyary Pamyu Pamyu|LOONA',
    'taste/danfo': 'Burna Boy|Wizkid|Tems|Rema|Asake|Cruel Santino|Tiwa Savage|D’banj',
    'taste/midnight': 'Kavinsky|Com Truise|Macintosh Plus|Perturbator|Washed Out|Saint Pepsi|Carpenter Brut|The Midnight',
    'taste/arcade': 'Yuzo Koshiro|Koji Kondo|Nobuo Uematsu|David Wise|Anamanaguchi|Disasterpeace|Hirokazu Tanaka|C418',
    'taste/loft': '4hero|Kaidi Tatham|Dego|Jazzanova|Bugz in the Attic|Yussef Dayes|Nubya Garcia|The Cinematic Orchestra',
    'fresh/gate-a': '', 'fresh/gate-b': '', 'fresh/gate-c': '', 'fresh/gate-d': '', 'fresh/transit': ''
  };
  const BY = {}; for (const k of RING) for (const [id, name, idea, tags, more] of PLACES[k]) BY[k + '/' + id] = { id: k + '/' + id, parent: k, name, idea, tags, ...more };
  /* a station for a moment (sleep, work, running …) has no genre of its own: it is a mix of other small stations with a sound gate. mix: small station → share */
  const isMix = id => !!(BY[id] && BY[id].mix), from = mix => { const out = []; for (let i = 0; i < 12; i++) for (const m in mix) { const a = (HANDS[m] || '').split('|').filter(Boolean)[i]; if (a && !out.includes(a)) out.push(a) } return out };
  const key = a => String(a || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/^the /, '').trim();
  const hands = id => isMix(id) ? from(BY[id].mix) : (HANDS[id] || '').split('|').filter(Boolean), WHO = {}; for (const id in HANDS) hands(id).forEach(a => { const k = key(a); (WHO[k] = WHO[k] || []).push(id) });
  const place = id => BY[id] || null;
  /* where a small station stands: up or down from the line (they take turns), which one from the line, and how far out, 0 … 1 */
  const spot = id => { const [k, w] = String(id).split('/'), L = PLACES[k] || [], i = L.findIndex(p => p[0] === w); return i < 0 ? null : { up: i % 2 ? 1 : -1, i: i >> 1, n: Math.ceil(L.length / 2) } };
  const out = id => { const s = spot(id); return s ? (s.i + 1) / s.n : 0 };

  const R = { love: 3, focus: 2, done: 1, skip: -.7, vibe: -1.5, ban: -3 };   /* what an action is worth */
  /* the first small station opens after two artists you stayed with, the next ones ask for a little more each time. gap in days */
  const STEPS = [{ score: 3.5, artists: 2, days: 1, gap: 0 }, { score: 6, artists: 3, days: 1, gap: .02 }, { score: 7, artists: 3, days: 1, gap: .3 }, { score: 8, artists: 4, days: 2, gap: 1 }, { score: 10, artists: 5, days: 2, gap: 1 }];
  const RULES = { half: 30, cap: 99, sleep: 1, wake: 5, rest: 28, keepFirst: false };   /* keepFirst: the first stop never sleeps (Anton, 23.12.2026: without Deepot the first one stays open for good) */

  /* which place an action belongs to: the station's own places first; in Deepot everything counts, so all branches are asked */
  function match(ev) {
    if (String(ev.st || '').includes('/') && place(ev.st)) return ev.st;   /* played at the stop itself: it counts there, whatever the tags say */
    const k = String(ev.st || '').split('/')[0], tags = (ev.tags || []).map(t => String(t).toLowerCase()), pool = k === HUB ? [HUB, ...LINE.filter(r => r !== 'fresh' && r !== HUB)] : PLACES[k] ? [k] : [];
    let best = null, top = 0;
    for (const p of pool) for (const [id, , , T] of PLACES[p]) { let s = 0; tags.forEach((t, i) => { if (T.includes(t)) s += 1 / (1 + i * .5) }); if (s > top) { top = s; best = p + '/' + id } }
    if (best) return best;
    const by = (WHO[key(ev.artist)] || []).find(id => pool.includes(id.split('/')[0])); if (by) return by;
return null;
  }

  /* events: [{ t: day (a number, fractions allowed), st: station, do: love|focus|done|skip|vibe|ban|plant, artist, title, tags, id (plant: the place) }]
     → { stops: {station: [open, oldest first]}, works: {station: [growing, nearest first]}, depot: [asleep], log: [{t, what, id}] }
     rules.from: what freeze() made of older events, so that a long life does not mean a long list */
  function grow(events, now, rules, end) {
    const C = Object.assign({}, RULES, rules), P = new Map(), log = []; let lastOpen = -1e9, day = null, first = null;
    const F = C.from; if (F) { lastOpen = F.last == null ? -1e9 : F.last; day = F.day; first = F.first; log.push(...F.log); for (const q of F.places) { const b = place(q.id); if (b) P.set(q.id, { ...b, ...q, by: new Map(q.by), days: new Set(q.days) }) } }
    const get = id => { let p = P.get(id); if (!p) { const b = place(id); if (!b) return null; P.set(id, p = { ...b, heat: 0, at: 0, kept: 0, by: new Map(), days: new Set(), state: 'works', opened: null, planted: false }) } return p };
    const heat = (p, t) => p.heat * Math.pow(.5, Math.max(0, t - p.at) / C.half);
    const step = () => { let n = 0; P.forEach(p => { if (p.opened != null && !p.planted) n++ }); return STEPS[Math.min(n, STEPS.length - 1)] };
    const ready = (p, t, S) => heat(p, t) >= S.score && p.by.size >= S.artists && p.days.size >= S.days;
    const stays = p => C.keepFirst && p.id === first;
    const awake = k => [...P.values()].filter(p => p.parent === k && p.state === 'open');
    const nap = (p, t) => { p.state = 'asleep'; p.slept = t; log.push({ t, what: 'asleep', id: p.id }) };
    const open = (p, t, what) => {
      const full = awake(p.parent); if (full.length >= C.cap) { const cold = full.filter(q => t - q.opened >= 7 && !stays(q)).sort((a, b) => heat(a, t) - heat(b, t))[0]; if (!cold || (what === 'open' && heat(cold, t) > heat(p, t))) return false; nap(cold, t) }
      p.state = 'open'; p.opened = t; first = first || p.id; log.push({ t, what, id: p.id }); return true };
    function sprout(t) { const S = step(); if (t - lastOpen < S.gap) return; for (const p of [...P.values()].filter(p => p.state === 'works' && ready(p, t, S)).sort((a, b) => heat(b, t) - heat(a, t))) if (open(p, t, 'open')) { lastOpen = t; break } }   /* one at a time: an opening is an event */
    function night(t) {   /* once a day: tired stops go to sleep */
      for (const p of P.values()) if (p.state === 'open' && !stays(p) && heat(p, t) < C.sleep && t - p.opened >= C.rest) nap(p, t);
      for (const p of P.values()) if (p.state === 'asleep' && heat(p, t) >= C.wake && t - p.slept >= 1) open(p, t, 'awake');
      sprout(t);
    }
    const tick = t => { const d = Math.floor(t); if (day === null) day = d; while (day < d) night(++day) };
    for (const e of [...events].sort((a, b) => a.t - b.t)) {
      if (e.t > now) break; tick(e.t);
      if (e.do === 'plant') { const p = get(e.id); if (p && p.state !== 'open') { p.heat = Math.max(heat(p, e.t), 10); p.at = e.t; if (open(p, e.t, 'plant')) p.planted = true } continue }
      const w = R[e.do]; if (!w) continue; const id = match(e), p = id && get(id); if (!p) continue;
      p.heat = Math.max(0, heat(p, e.t) + w); p.at = e.t;
      if (w > 0) { p.kept++; p.days.add(Math.floor(e.t)); if (e.artist) p.by.set(e.artist, (p.by.get(e.artist) || 0) + w) }
      else if (e.do === 'ban' && e.artist) p.by.delete(e.artist);
      if (w > 0) sprout(e.t);
    }
    if (end) return { last: lastOpen < 0 ? null : lastOpen, day, first, log: log.slice(-12), places: [...P.values()].map(p => ({ id: p.id, heat: p.heat, at: p.at, kept: p.kept, by: [...p.by].sort((a, b) => b[1] - a[1]).slice(0, 24), days: [...p.days].slice(-6), state: p.state, opened: p.opened, planted: p.planted, slept: p.slept })) };
    tick(now); if (day !== null) sprout(now); const N = step();
    const view = p => ({ id: p.id, parent: p.parent, name: p.name, idea: p.idea, tags: p.tags, planted: p.planted, opened: p.opened, heat: heat(p, now), kept: p.kept, artists: [...p.by].sort((a, b) => b[1] - a[1]).map(x => x[0]),
      progress: Math.min(1, heat(p, now) / N.score, p.by.size / N.artists, p.days.size / N.days) });
    const out = { stops: {}, works: {}, depot: [], log, first };
    for (const k of RING) {
      out.stops[k] = awake(k).sort((a, b) => a.opened - b.opened).map(view);
      out.works[k] = [...P.values()].filter(p => p.parent === k && p.state === 'works').map(view).filter(p => p.progress >= .15).sort((a, b) => b.progress - a.progress).slice(0, 3);
    }
    out.depot = [...P.values()].filter(p => p.state === 'asleep').sort((a, b) => b.slept - a.slept).map(view); return out;
  }

  /* the state after the last of these events, small enough to keep: grow(later, now, {from}) goes on from there */
  const freeze = (events, rules) => grow(events, Infinity, rules, true);

  /* what the queue needs to play a micro-station: the parent's frame stays in force, these only narrow it */
  /* a moment's mix crosses the stations, so there the parent's frame is off (free) and the tags of the mix and its sound gate take over:
     gate: bpm, energy, dance, loud = [from, to]; half: half the tempo counts too; inst: at least this instrumental */
  const frame = s => { const b = BY[s.id] || s; return { station: s.parent, any: b.mix ? [...new Set(Object.keys(b.mix).flatMap(m => BY[m].tags))] : s.tags.slice(), own: (s.artists || []).slice(0, 12), hands: hands(s.id), fresh: .6, ...(b.mix && { mix: b.mix, gate: b.gate, free: true }) } };

  /* the way from one place to another: along the arc to the big station, along the line, out along the other arc. Between the two
     halves of one ring the train stays on the ring and goes over the top */
  function route(a, b) {
    const pa = String(a).split('/')[0], pb = String(b).split('/')[0], stops = [a], legs = []; if (a === b) return { stops, legs, changes: 0 };
    const step = (to, line) => { const from = stops[stops.length - 1]; if (from === to) return; stops.push(to); const l = legs[legs.length - 1]; if (l && l.line === line) l.to = to; else legs.push({ line, from, to }) };
    const arc = k => LEVEL[k] ? 'ring ' + LEVEL[k] : 'club street', ma = a !== pa, mb = b !== pb;
    if (pa === pb) step(b, arc(pa));
    else if (LEVEL[pa] === LEVEL[pb] && ma && mb) step(b, arc(pa));
    else { if (ma) step(pa, arc(pa)); const i = LINE.indexOf(pa), j = LINE.indexOf(pb), d = Math.sign(j - i); for (let q = i + d; q !== j + d; q += d) step(LINE[q], 'line'); if (mb) step(b, arc(pb)) }
    return { stops, legs, changes: Math.max(0, legs.length - 1) };
  }

  const API = { HUB, CENTRE, LINE, RING, LEVEL, SIDE, DEPTH, col, PLACES, STEPS, RULES, spot, out, place, hands, isMix, match, grow, freeze, frame, route };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.RRGrow = API;
})(typeof globalThis === 'object' ? globalThis : this);
