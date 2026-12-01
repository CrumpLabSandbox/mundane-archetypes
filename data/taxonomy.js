// taxonomy.js — the Canon: twelve Orders, seventy-two Archetypes.
// rite: the fixed form of the observance. v: the drawing instruction for its plate.
export const ORDERS = [
  { n: 'I', name: 'Thresholds', sub: 'Rites of leaving and arriving', color: '#b5533c' },
  { n: 'II', name: 'Transit', sub: 'Rites of being carried', color: '#4b77a8' },
  { n: 'III', name: 'The Street', sub: 'Rites of the public way', color: '#5d6b78' },
  { n: 'IV', name: 'Provisions', sub: 'Rites of getting fed', color: '#d9a441' },
  { n: 'V', name: 'Labor', sub: 'Rites of the shift', color: '#8a8b4f' },
  { n: 'VI', name: 'Upkeep', sub: 'Rites against entropy', color: '#3f7f7a' },
  { n: 'VII', name: 'The Body', sub: 'Rites of the animal', color: '#d39a92' },
  { n: 'VIII', name: 'Kin', sub: 'Rites of looking after', color: '#c8713f' },
  { n: 'IX', name: 'Paper', sub: 'Rites of account', color: '#a9774d' },
  { n: 'X', name: 'Signals', sub: 'Rites of the small screen', color: '#6d4a63' },
  { n: 'XI', name: 'Commons', sub: 'Rites of shared ground', color: '#5c8a5a' },
  { n: 'XII', name: 'Intervals', sub: 'Rites of the in-between', color: '#2d3c58' },
];

const A = (id, name, rite, v) => ({ id, order: id.split('.')[0], name, rite, v });

export const ARCHETYPES = [
  A('I.1', 'The First Alarm', 'The device sounds. A hand finds it without the eyes. A negotiation follows, conducted in units of nine minutes.', { scene: 'bedroom', pose: 'lie', prop: 'alarm' }),
  A('I.2', 'The Pat-Down', 'At the door the hands visit the pockets in fixed order: phone, keys, wallet, card. Only then may the door close.', { scene: 'doorway', prop: 'keys' }),
  A('I.3', 'The Lock Doubt', 'Some distance from home the question arrives: did I lock it, turn it off, unplug it. The observant go back.', { scene: 'doorway', kind: 'outside', prop: 'keys' }),
  A('I.4', 'The Buzzer', 'A voice in the wall says a name, or says “delivery.” A button is held. Somewhere below, a door gives.', { scene: 'hallway', kind: 'buzzer' }),
  A('I.5', 'The Stairs', 'The flights are climbed under load. There is a rest on the third landing that is not called a rest.', { scene: 'hallway', kind: 'stairs', prop: 'groceries' }),
  A('I.6', 'The Return', 'The door closes on the city. Shoes, bag and keys go to their stations. One exhale, taken standing.', { scene: 'doorway', prop: 'tote', pose: 'bend' }),

  A('II.1', 'The Tap', 'The card or the phone is presented. The gate says GO or says nothing. The body has already started walking.', { scene: 'turnstile' }),
  A('II.2', 'The Platform Lean', 'One steps to the yellow edge and leans out to look down the tunnel for light. This has never made a train come.', { scene: 'platform', kind: 'wait', pose: 'lean' }),
  A('II.3', 'The Seat Calculus', 'On entering, one surveys: the empty seat, the reason it is empty, the pole, the door. The decision takes under two seconds.', { scene: 'subwaycar', pose: 'sit', crowd: 2 }),
  A('II.4', 'The Pole', 'A hand finds the pole among other hands. No hand touches another. The sway is absorbed at the knee.', { scene: 'subwaycar', pose: 'reach', crowd: 3 }),
  A('II.5', 'The Delay', '“We are being held momentarily by the train’s dispatcher.” The car exhales. Everyone recalculates in private.', { scene: 'subwaycar', pose: 'stand', crowd: 2 }),
  A('II.6', 'The Transfer', 'Up the stairs, along the tiled corridor, down the stairs, in step with strangers, to stand and wait again.', { scene: 'platform', kind: 'corridor', pose: 'walk', crowd: 2 }),

  A('III.1', 'The Crossing', 'At the corner one reads the traffic, not the signal. The body commits before the light permits.', { scene: 'street', kind: 'crosswalk', pose: 'walk' }),
  A('III.2', 'The Bus Stop', 'One stands where the bus is not. One checks the app, then the avenue, then the app.', { scene: 'bus', kind: 'stop' }),
  A('III.3', 'The Alternate Side', 'Twice a week the car must be elsewhere for ninety minutes. One sits in it, double-parked, until the broom has passed.', { scene: 'car', kind: 'doublepark' }),
  A('III.4', 'The Nod', 'Two people who have never spoken acknowledge years of passing one another. Chin up for peers, down for elders.', { scene: 'street', kind: 'plain', crowd: 1 }),
  A('III.5', 'The Weave', 'The sidewalk is negotiated by shoulder and eye: the slow walker, the stroller, the reader of phones, the narrowing under the scaffold.', { scene: 'street', kind: 'scaffold', pose: 'walk', crowd: 3 }),
  A('III.6', 'The Curb Find', 'An object is set out by its former owner. Passersby slow and assess. One of them carries it home.', { scene: 'street', kind: 'curb', prop: 'chair' }),

  A('IV.1', 'The Usual', 'The order is spoken in its compressed form, or not spoken at all. The counterman has already begun.', { scene: 'bodega', prop: 'sandwich' }),
  A('IV.2', 'The Line', 'One joins the end and adopts its posture. Progress is measured in half steps.', { scene: 'grocery', kind: 'checkout', crowd: 3 }),
  A('IV.3', 'The Haul', 'The bags are carried home and redistributed between the hands at each corner. The handles write on the fingers.', { scene: 'street', kind: 'plain', pose: 'walk', prop: 'groceries' }),
  A('IV.4', 'The Fridge Stare', 'The door is opened. The contents are known. One looks anyway, waiting for them to be different.', { scene: 'kitchen', kind: 'fridge' }),
  A('IV.5', 'The Reheat', 'Yesterday’s food in its container, the lid set ajar, a number entered. One stands and watches it turn.', { scene: 'kitchen', kind: 'microwave', prop: 'tupperware' }),
  A('IV.6', 'The Handoff', 'Food changes hands at a doorway. Two people say thank you at the same time.', { scene: 'bike', kind: 'handoff', prop: 'takeout' }),

  A('V.1', 'The Clock-In', 'A card, a code, a thumb, a nod to whoever is already there. The body now belongs to the hour.', { scene: 'office', kind: 'timeclock' }),
  A('V.2', 'The Opening', 'The gate goes up. Lights, register, coffee, sign. The place becomes itself again.', { scene: 'gate', kind: 'open' }),
  A('V.3', 'The Rush', 'For some part of every shift everything arrives at once. One stops thinking and becomes hands.', { scene: 'backhouse', kind: 'line', wear: 'whites' }),
  A('V.4', 'The Break', 'Fifteen minutes, or thirty unpaid. One goes to the place where breaks are taken, which is never a nice place.', { scene: 'street', kind: 'back', pose: 'lean', prop: 'coffee' }),
  A('V.5', 'The Briefing', 'People stand in a ring or sit facing a screen. The thing is said, and then said again by someone else.', { scene: 'office', kind: 'meeting', crowd: 3 }),
  A('V.6', 'The Close', 'Count the drawer, wipe it down, kill the lights, pull the gate, test the lock twice.', { scene: 'gate', kind: 'close' }),

  A('VI.1', 'The Wash', 'Sort, load, pay, wait, transfer, wait, fold. The fold is done standing, with one’s whole wardrobe in public.', { scene: 'laundromat', prop: 'basket' }),
  A('VI.2', 'The Dishes', 'Hot water, the same sponge, and the rack that is always already full.', { scene: 'kitchen', kind: 'sink', prop: 'dishes' }),
  A('VI.3', 'The Trash Night', 'Bags go to the curb on the appointed evening, tied and sorted by colour. The whole block does this together without meeting.', { scene: 'stoop', prop: 'trashbag' }),
  A('VI.4', 'The Radiator', 'The heat is in no one’s control. The window is opened in January; the unit is hauled to the sill in June.', { scene: 'window', kind: 'street' }),
  A('VI.5', 'The Leak', 'Something drips, sticks or flickers. A call is made. A pot is placed. One learns to live around it.', { scene: 'kitchen', kind: 'sink', prop: 'bucket' }),
  A('VI.6', 'The Sweep', 'A broom in spring, a hose in summer, a shovel in snow. The sidewalk in front of the door is one’s own.', { scene: 'stoop', prop: 'broom' }),

  A('VII.1', 'The Mirror', 'Each morning one faces it and makes the small corrections: teeth, hair, collar, the face to be worn outside.', { scene: 'bathroom', prop: 'toothbrush' }),
  A('VII.2', 'The Dose', 'A box with the days of the week on its lids, a glass of water, the head tipped back.', { scene: 'still', kind: 'counter', prop: 'pill' }),
  A('VII.3', 'The Chair', 'One sits, is caped, and surrenders the head or the hands to another person. Talk is optional and constant.', { scene: 'salon', kind: 'barber' }),
  A('VII.4', 'The Waiting Room', 'A clipboard, a number, a chair bolted to other chairs. A name will be called, and mispronounced.', { scene: 'waitingroom', kind: 'clinic', crowd: 2 }),
  A('VII.5', 'The Lap', 'The body is taken out and exercised: the loop, the court, the slow forms at dawn, the stairs taken on purpose.', { scene: 'park', kind: 'path', pose: 'walk' }),
  A('VII.6', 'The Ache', 'At day’s end the body submits its bill. Shoes off, a hand to the lower back, the feet put up.', { scene: 'couch', prop: 'shoes' }),

  A('VIII.1', 'The Drop-Off', 'A small hand is released at a gate. One watches the backpack until it is inside, then a moment longer.', { scene: 'school', kind: 'gate', with: ['child'] }),
  A('VIII.2', 'The Pickup', 'Adults gather at the appointed minute and scan the stream of children for the one face.', { scene: 'school', kind: 'gate', with: ['child'], crowd: 3 }),
  A('VIII.3', 'The Call Home', 'A screen held at arm’s length, a face in another time zone, the question: have you eaten.', { scene: 'phone', screen: 'video' }),
  A('VIII.4', 'The Homework Table', 'A child and a worksheet at the kitchen table. An adult nearby pretends to remember long division.', { scene: 'table', with: ['child'], prop: 'notebook' }),
  A('VIII.5', 'The Escort', 'One walks at another’s pace: to the clinic, the bank, the bench. The arm is offered, and taken or refused.', { scene: 'street', kind: 'plain', pose: 'walk', with: ['elder'] }),
  A('VIII.6', 'The Bedtime', 'Teeth, water, one more story, the light, the door left open by a negotiated width.', { scene: 'bedroom', with: ['child'], pose: 'sit', prop: 'book' }),

  A('IX.1', 'The Mailbox', 'A small key, a small door. Most of what is inside is not for anyone. It is carried upstairs regardless.', { scene: 'hallway', kind: 'mailboxes', prop: 'mail' }),
  A('IX.2', 'The Form', 'Black ink, block letters, the name as it appears on the other document. One box is always unclear.', { scene: 'table', prop: 'form' }),
  A('IX.3', 'The Hold Music', '“Your call is important to us.” The phone lies on speaker on the counter while life continues around it.', { scene: 'phone', screen: 'call' }),
  A('IX.4', 'The Rent', 'On or about the first, the largest number of the month departs: by check, money order, portal, or envelope.', { scene: 'still', kind: 'table', prop: 'envelope' }),
  A('IX.5', 'The Balance', 'Before the purchase, the glance at the number. At the machine, in the app, or by arithmetic done standing on line.', { scene: 'counter', kind: 'atm' }),
  A('IX.6', 'The Remittance', 'Money is sent to where one is from. A counter, a form, a code texted across an ocean.', { scene: 'counter', kind: 'remit', prop: 'cash' }),

  A('X.1', 'The Scroll', 'The thumb moves up, the eyes move down. Nothing is being looked for. Time is paid out in small coins.', { scene: 'couch', prop: 'phone' }),
  A('X.2', 'The Group Chat', 'Forty-one unread from the family, the building, the team. One reads all, answers with a single mark.', { scene: 'phone', screen: 'chat' }),
  A('X.3', 'The Low Battery', 'Twenty percent. One begins to ration, and to look for an outlet as for water.', { scene: 'phone', screen: 'battery' }),
  A('X.4', 'The Headphones', 'Putting them in closes a door. Taking one out is the entire greeting.', { scene: 'street', kind: 'plain', pose: 'walk', wear: 'headphones' }),
  A('X.5', 'The Photograph', 'Something is judged worth keeping: the sky over the avenue, the plate, the child. The phone goes up. Most are never looked at again.', { scene: 'phone', screen: 'photo' }),
  A('X.6', 'The Password', 'The thing one must remember in order to be oneself. Three attempts, then the reset, then the code sent to the other device.', { scene: 'phone', screen: 'password' }),

  A('XI.1', 'The Bench', 'A seat owed to no one and paid for by nothing. One sits, and is permitted to watch.', { scene: 'park', kind: 'bench', pose: 'sit' }),
  A('XI.2', 'The Stoop', 'The steps are a room with no walls. One sits on them and the block comes by to report.', { scene: 'stoop', pose: 'sit', crowd: 1 }),
  A('XI.3', 'The Dog Walk', 'The same loop, three times a day, at the animal’s pace. Other owners are known by their dogs’ names.', { scene: 'street', kind: 'plain', pose: 'walk', with: ['dog'] }),
  A('XI.4', 'The Perimeter', 'Adults ring the playground, each watching one child and all children at once.', { scene: 'playground', with: ['child'], pose: 'sit' }),
  A('XI.5', 'The Public Table', 'A table where one may sit without buying anything: in the library, in the park, in the atrium.', { scene: 'library', pose: 'sit', prop: 'laptop' }),
  A('XI.6', 'The Service', 'Once a week, or five times a day, one goes where the others go, and stands and sits when they do.', { scene: 'worship', kind: 'church', crowd: 3 }),

  A('XII.1', 'The Elevator', 'Strangers enter a small room, turn to face the door, and study the numbers together.', { scene: 'elevator', crowd: 2 }),
  A('XII.2', 'The Weather Check', 'A hand out the window, a look at what people below are wearing, then the app, which is trusted least.', { scene: 'window', kind: 'street', pose: 'stand' }),
  A('XII.3', 'The Window', 'One stands at the glass with nothing to do and watches the block conduct its business.', { scene: 'window', kind: 'fireescape', prop: 'mug' }),
  A('XII.4', 'The Standing Meal', 'Food eaten upright: over the sink, at a counter, on a corner, behind the wheel. It still counts.', { scene: 'kitchen', kind: 'counter', prop: 'plate' }),
  A('XII.5', 'The Ceiling', 'Awake at an hour with no name. The ceiling is consulted. The radiator, the neighbor and the avenue each report.', { scene: 'bedroom', pose: 'lie' }),
  A('XII.6', 'The Setting of the Alarm', 'The last act. The hour is chosen, doubted, confirmed. The sleep remaining is counted, and found short.', { scene: 'phone', screen: 'alarm' }),
];
