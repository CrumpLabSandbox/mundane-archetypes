// index.js — every scene by name.
import { subwaycar } from './subway.js';
import { scenes as home } from './home.js';
import { scenes as rooms } from './rooms.js';
import { scenes as transit } from './transit.js';
import { scenes as places } from './places.js';
import { scenes as shops } from './shops.js';
import { scenes as work } from './work.js';

export const SCENES = { subwaycar, ...home, ...rooms, ...transit, ...places, ...shops, ...work };
