import { breadboard } from './breadboard.js';
import { uno, nano, esp32 } from './boards.js';
import { led, rgbLed, resistor, button, pot, ldr, buzzer } from './discrete.js';
import { hcsr04, dht11, pir, oled, lcd, relay, l298n, dcMotor, servo, ring, soil, battery } from './modules.js';

export const PARTS = {};
for (const p of [uno, nano, esp32, breadboard, led, rgbLed, resistor, button, pot, ldr, buzzer, hcsr04, dht11, pir, oled, lcd, relay, servo, dcMotor, l298n, ring, soil, battery]) PARTS[p.id] = p;
