class Renderer {
    /**
     * Initialise le renderer de l'émulateur avec un écran de 64x32.
     * @param scale Le multiplicateur de taille pour l'écran.
     * @param color La couleur des pixels
     */
    constructor(scale, color = '#000') {
        this.cols = 64;
        this.rows = 32;
        this.color = color;

        this.scale = scale;

        this.canvas = document.querySelector('canvas');
        this.ctx = this.canvas.getContext('2d');

        this.canvas.width = this.cols * this.scale;
        this.canvas.height = this.rows * this.scale;

        this.display = new Array(this.cols * this.rows)
    }

    /**
     * Inverse un pixel à la position donnée.
     * @param x La coordonnée X.
     * @param y La coordonnée Y.
     * @returns {boolean} Si un pixel a été éteint ou non.
     */
    setPixel(x, y) {
        if (x > this.cols) {
            x -= this.cols;
        } else if (x < 0) {
            x += this.cols;
        }

        if (y > this.rows) {
            y -= this.rows;
        } else if (y < 0) {
            y += this.cols;
        }

        let pixelLoc = x + (y * this.cols)

        this.display[pixelLoc] ^= 1;

        return !this.display[pixelLoc];
    }

    clear() {
        this.display = new Array(this.cols * this.rows)
    }

    render() {
        // Clear le canvas chaque cycle
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Boucler dans l'array de pixels
        for (let i = 0; i < this.cols * this.rows; i++) {
            // Récupère la position X en fonction de `i`
            let x = (i % this.cols) * this.scale;
            // Même chose pour la position Y
            let y = Math.floor(i / this.cols) * this.scale;

            // Si la valeur à la coordonnée = 1, dessiner un pixel
            if (this.display[i]) {
                this.ctx.fillStyle = this.color;

                this.ctx.fillRect(x, y, this.scale, this.scale);
            }
        }
    }

    testRender() {
        this.setPixel(0, 0);
        this.setPixel(5, 2);
    }
}

export default Renderer;
