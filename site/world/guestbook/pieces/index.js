// The tray: the knick-knacks a visitor can leave (Ben's 19 from the knick-knack rounds, in his order,
// sketches/sections/guestbook/knick-knacks/tray.json). Each model is import-free (the kit is passed
// in), so the world, the admin app and the tests share them.
import lantern from './lantern.js';
import flag from './flag.js';
import boat from './boat.js';
import cairn from './cairn.js';
import umbrella from './umbrella.js';
import pumpkin from './pumpkin.js';
import birdhouse from './birdhouse.js';
import windmill from './windmill.js';
import dovecote from './dovecote.js';
import duck from './duck.js';
import crab from './crab.js';
import crane from './crane.js';
import hourglass from './hourglass.js';
import pinwheel from './pinwheel.js';
import candle from './candle.js';
import snake from './snake.js';
import picnic from './picnic.js';
import mushroom from './mushroom.js';
import floppy from './floppy.js';

export const TRAY = [lantern, flag, boat, cairn, umbrella, pumpkin, birdhouse, windmill, dovecote, duck, crab, crane, hourglass, pinwheel, candle, snake, picnic, mushroom, floppy];
const BY_ID = Object.fromEntries(TRAY.map((m) => [m.id, m]));
/** A piece's model by id, or undefined. */
export const model = (id) => BY_ID[id];
/** The secret piece: not in the tray until the visitor finds the way in. */
export const SECRET = 'snake';
