import Renderer from "./renderer.js";
import Keyboard from "./keyboard.js";
import Speaker from "./speaker.js";
import CPU from "./cpu.js";

let renderer = new Renderer(10, '#C36');
let keyboard = new Keyboard();
let speaker = new Speaker();
let cpu = new CPU(renderer, keyboard, speaker);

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

    if (romInput.files.length <= 0) {
        console.warn("No file selected");
        return;
    }

    if (loop) cancelAnimationFrame(loop);

    renderer = new Renderer(scaleInput.value, colorInput.value);
    keyboard = new Keyboard();
    speaker = new Speaker();
    cpu = new CPU(renderer, keyboard, speaker);

    fpsInterval = 1000 / fps;
    then = Date.now();
    startTime = then;

    cpu.loadSpritesIntoMemory();

    let selectedRom = romInput.files.item(0);
    cpu.loadRom(selectedRom);
    loop = requestAnimationFrame(step);
}
