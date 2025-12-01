import Renderer from "./renderer.js";
import Keyboard from "./keyboard.js";
import Speaker from "./speaker.js";
import CPU from "./cpu.js";

let renderer = null;
let keyboard = null;
let speaker = null;
let cpu = null;

let loop;

let fps = 60, fpsInterval, startTime, now, then, elapsed;

function step() {
    now = Date.now();
    elapsed = now - then;

    if (elapsed > fpsInterval) {
        cpu.cycle();
    }

    loop = requestAnimationFrame(step);
}

const button = document.getElementById("rom-select-button");

button.addEventListener("click", start);

function start() {
    const romInput = document.getElementById("rom-select");
    const colorInput = document.getElementById("pixel-color");
    const scaleInput = document.getElementById("scale-input");
    const speedInput = document.getElementById("speed-input");

    if (romInput.files.length <= 0) {
        console.warn("Pas de fichier sélectionné");
        return;
    }

    if (loop) cancelAnimationFrame(loop);

    renderer = new Renderer(scaleInput.value, colorInput.value);
    keyboard = new Keyboard();
    speaker = new Speaker();
    cpu = new CPU(renderer, keyboard, speaker, speedInput.value);

    fpsInterval = 1000 / fps;
    then = Date.now();
    startTime = then;

    cpu.loadSpritesIntoMemory();

    let selectedRom = romInput.files.item(0);
    cpu.loadRom(selectedRom);
    loop = requestAnimationFrame(step);
}
