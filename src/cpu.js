class CPU {
    constructor(renderer, keyboard, speaker) {
        this.renderer = renderer;
        this.keyboard = keyboard;
        this.speaker = speaker;

        // 4KB (4096 bytes) de mémoire
        this.memory = new Uint8Array(4096);

        // 16 registres 8-bit
        this.v = new Uint8Array(16);

        // Stocke les adresses mémoires. Initialisé à 0 puisqu'on ne stocke rien à l'initialisation.
        this.i = 0;

        // Timers
        this.delayTimer = 0;
        this. soundTimer = 0;

        // Compteur de programme. Stocke l'adresse mémoire actuellement en exécution.
        this.pc = 0x200;

        // Ne pas initialiser avec une taille pour éviter des résultats vides.
        this.stack = [];

        // Certaines instructions demandent de mettre en pause, telles que Fx0A.
        this.paused = false;

        this.speed = 10;
    }

    loadSpritesIntoMemory() {
        // Array de valeurs hex pour chaque sprites de 5 bytes.
        // Valeurs données par la référence technique.
        const sprites = [
            0xF0, 0x90, 0x90, 0x90, 0xF0, // 0
            0x20, 0x60, 0x20, 0x20, 0x70, // 1
            0xF0, 0x10, 0xF0, 0x80, 0xF0, // 2
            0xF0, 0x10, 0xF0, 0x10, 0xF0, // 3
            0x90, 0x90, 0xF0, 0x10, 0x10, // 4
            0xF0, 0x80, 0xF0, 0x10, 0xF0, // 5
            0xF0, 0x80, 0xF0, 0x90, 0xF0, // 6
            0xF0, 0x10, 0x20, 0x40, 0x40, // 7
            0xF0, 0x90, 0xF0, 0x90, 0xF0, // 8
            0xF0, 0x90, 0xF0, 0x10, 0xF0, // 9
            0xF0, 0x90, 0xF0, 0x90, 0x90, // A
            0xE0, 0x90, 0xE0, 0x90, 0xE0, // B
            0xF0, 0x80, 0x80, 0x80, 0xF0, // C
            0xE0, 0x90, 0x90, 0x90, 0xE0, // D
            0xF0, 0x80, 0xF0, 0x80, 0xF0, // E
            0xF0, 0x80, 0xF0, 0x80, 0x80  // F
        ];

        // D'après la référence technique, les sprites sont stockées dans la section interpréteur.
        for (let i = 0; i < sprites.length; i++) {
            this.memory[i] = sprites[i];
        }
    }

    reset() {
        this.renderer.clear();
        this.memory = new Uint8Array(4096);
        this.v = new Uint8Array(16);
        this.i = 0;
        this.delayTimer = 0;
        this.soundTimer = 0;
        this.pc = 0x200;
        this.paused = false;
        this.stack = [];
    }

    loadProgramIntoMemory(program) {
        this.reset();
        for (let loc = 0; loc < program.length; loc++) {
            this.memory[0x200 + loc] = program[loc];
        }
    }

    loadRom(file) {
        if (file) {
            file.arrayBuffer().then((value) => {
                this.loadProgramIntoMemory(new Uint8Array(value));
            });
        } else {
            console.warn("Failed to load rom");
        }
    //     let request = new XMLHttpRequest;
    //     let self = this;
    //
    //     // Gère la réponse reçue en envoyant (request.send()) la requête.
    //     request.onload = function () {
    //         // Si la requête a du contenu
    //         if (request.response) {
    //             // Stocke le contenu de la réponse dans un array de 8 bits.
    //             let program = new Uint8Array(request.response);
    //
    //             // Charge la ROM/Programme dans la mémoire
    //             self.loadProgramIntoMemory(program);
    //         }
    //     }
    //
    //     // Initialiser la requête GET pour récupérer la ROM depuis le dossier ROM.
    //     request.open("GET", 'roms/' + romName);
    //     request.responseType = 'arraybuffer';
    //
    //     // Envoyer la requête
    //     request.send();
    }

    cycle() {
        for (let i = 0; i < this.speed; i++) {
            if (!this.paused) {
                let opcode = (this.memory[this.pc] << 8 | this.memory[this.pc + 1]);
                this.executeInstruction(opcode);
            }
        }

        if (!this.paused) {
            this.updateTimers();
        }

        this.playSound();
        this.renderer.render();
    }

    updateTimers() {
        if (this.delayTimer > 0) {
            this.delayTimer -= 1;
        }

        if (this.soundTimer > 0) {
            this.soundTimer -= 1;
        }
    }

    playSound() {
        if (this.soundTimer > 0) {
            this.speaker.play(440);
        } else {
            this.speaker.stop();
        }
    }

    executeInstruction(opcode) {
        // Préparer le programme pour la prochaine instruction en incrémentant le PC.
        // Chaque instruction fait 2 bytes, donc il faut incrémenter par 2.
        this.pc += 2;

        let x = (opcode & 0x0F00) >> 8;

        let y = (opcode & 0x00F0) >> 4;

        switch (opcode & 0xF000) {
            case 0x0000:
                switch (opcode) {
                    case 0x00E0:
                        // Clear l'écran.
                        this.renderer.clear();
                        break;
                    case 0x00EE:
                        // Pop le dernier élément de l'array du stack et le stocker dans le PC.
                        this.pc = this.stack.pop();
                        break;
                }

                break;
            case 0x1000:
                // Définir le program counter à la valeur stocké dans nnn.
                this.pc = (opcode & 0xFFF);
                break;
            case 0x2000:
                // Push le pc sur le stack, puis remplacer la valeur du pc
                // par la valeur stockée dans nnn (comme avant).
                this.stack.push(this.pc);
                this.pc = (opcode & 0xFFF);
                break;
            case 0x3000:
                // Si la valeur du registre Vx est la même que celle dans kk,
                // on skip la prochaine instruction. (kk = 0xFF = dernier byte)
                if (this.v[x] === (opcode & 0xFF)) {
                    this.pc += 2;
                }
                break;
            case 0x4000:
                // Inverse du dernier
                if (this.v[x] !== (opcode & 0xFF)) {
                    this.pc += 2;
                }
                break;
            case 0x5000:
                // Skip la prochaine instruction si Vx est égal à Vy.
                if (this.v[x] === this.v[y]) {
                    this.pc += 2;
                }
                break;
            case 0x6000:
                // Définir la valeur de Vx à kk.
                this.v[x] = (opcode & 0xFF);
                break;
            case 0x7000:
                // Ajouter kk à Vx
                this.v[x] += (opcode & 0xFF);
                break;
            case 0x8000:
                switch (opcode & 0xF) {
                    case 0x0:
                        // Définir la valeur de Vx à Vy
                        this.v[x] = this.v[y];
                        break;
                    case 0x1:
                        // Opération OR bitwise entre Vx et Vy puis stockée dans Vx
                        this.v[x] |= this.v[y]
                        break;
                    case 0x2:
                        // Opération AND bitwise entre Vx et Vy puis stockée dans Vx
                        this.v[x] &= this.v[y]
                        break;
                    case 0x3:
                        // Opération XOR bitwise entre Vx et Vy puis stockée dans Vx
                        this.v[x] ^= this.v[y]
                        break;
                    case 0x4:
                        // Stocke l'addition de Vx et Vy dans Vx, et active le flag VF dans le cas où il y a un overflow.
                        let sum = (this.v[x] += this.v[y]);

                        this.v[0xF] = 0;

                        if (sum > 0xFF) {
                            this.v[0xF] = 1;
                        }

                        this.v[x] = sum;
                        break;
                    case 0x5:
                        // Soustrait Vy à Vx et le stocke dans Vx, et active le flag VF dans le cas où il y a un underflow.
                        this.v[0xF] = 0;

                        if (this.v[x] > this.v[y]) {
                            this.v[0xF] = 1;
                        }

                        this.v[x] -= this.v[y];
                        break;
                    case 0x6:
                        // Stocke le bit le moins signifiant de Vx dans le VF, puis pousse Vx vers la droite de 1 bit.
                        this.v[0xF] = (this.v[x] & 0x1);

                        this.v[x] >>= 1;
                        break;
                    case 0x7:
                        // Soustrait Vx à Vy, puis stocke le résultat dans Vx. Si Vx est plus grand que Vy, le flag VF est activé.
                        this.v[0xF] = 0;

                        if (this.v[y] > this.v[x]) {
                            this.v[0xF] = 1;
                        }

                        this.v[x] = this.v[y] - this.v[x];
                        break;
                    case 0xE:
                        // Stocke le bit le plus signifiant de Vx dans VF, puis déplaces Vx vers la gauche de 1 bit.
                        this.v[0xF] = (this.v[x] & 0x80);
                        this.v[x] <<= 1;
                        break;
                }

                break;
            case 0x9000:
                // Incrémente le program counter par 2 si Vx et Vy ne sont pas égaux.
                if (this.v[x] !== this.v[y]) {
                    this.pc += 2;
                }
                break;
            case 0xA000:
                // Définit la valeur de i à nnn.
                this.i = (opcode & 0xFFF);
                break;
            case 0xB000:
                // Définit le program counter à nnn + la valeur de V0
                this.pc = (opcode & 0xFFF) + this.v[0];
                break;
            case 0xC000:
                // Générer un nombre aléatoire entre 0 et 255, et faire un AND bitwise avec le Byte inférieur de l'opcode.
                let rand = Math.floor(Math.random() * 0xFF);

                this.v[x] = rand & (opcode & 0xFF);
                break;
            case 0xD000:
                // Gère le dessin et la suppression des pixels dessinés à l'écran.
                let width = 8;
                let height = (opcode & 0xF);

                this.v[0xF] = 0;

                for (let row = 0; row < height; row++) {
                    let sprite = this.memory[this.i + row];

                    for (let col = 0; col < width; col++) {
                        // Si le bit (sprite) n'est pas 0, faire le rendu ou supprimer le pixel.
                        if ((sprite & 0x80) > 0) {
                            // Si setPixel retourne 1, ce qui veut dire qu'un pixel a été supprimé, définir VF à 1.
                            if (this.renderer.setPixel(this.v[x] + col, this.v[y] + row)) {
                                this.v[0xF] = 1;
                            }
                        }

                        // Bouge le sprite à gauche de 1 bit. Va déplacer le prochain bit/col du sprite en première position.
                        // Ex. 10010000 << 1 va devenir 0010000
                        sprite <<= 1;
                    }
                }

                break;
            case 0xE000:
                switch (opcode & 0xFF) {
                    case 0x9E:
                        if (this.keyboard.isKeyPressed(this.v[x])) {
                            this.pc += 2;
                        }
                        break;
                    case 0xA1:
                        if (!this.keyboard.isKeyPressed(this.v[x])) {
                            this.pc += 2;
                        }
                        break;
                }

                break;
            case 0xF000:
                switch (opcode & 0xFF) {
                    case 0x07:
                        this.v[x] = this.delayTimer;
                        break;
                    case 0x0A:
                        this.paused = true;

                        this.keyboard.onNextKeyPress = function(key) {
                            this.v[x] = key;
                            this.paused = false;
                        }.bind(this);
                        break;
                    case 0x15:
                        this.delayTimer = this.v[x];
                        break;
                    case 0x18:
                        this.soundTimer = this.v[x];
                        break;
                    case 0x1E:
                        this.i += this.v[x];
                        break;
                    case 0x29:
                        this.i = this.v[x] * 5;
                        break;
                    case 0x33:
                        this.memory[this.i] = parseInt(this.v[x] / 100);

                        this.memory[this.i + 1] = parseInt((this.v[x] % 100) / 10);

                        this.memory[this.i + 2] = parseInt(this.v[x] % 10)
                        break;
                    case 0x55:
                        for (let registerIndex = 0; registerIndex <= x; registerIndex++) {
                            this.memory[this.i + registerIndex] = this.v[registerIndex];
                        }
                        break;
                    case 0x65:
                        for (let registerIndex = 0; registerIndex <= x; registerIndex++) {
                            this.v[registerIndex] = this.memory[this.i + registerIndex];
                        }
                        break;
                }

                break;

            default:
                throw new Error('Unknown opcode ' + opcode);
        }
    }
}

export default CPU;
