/* assets/js/script.js
   Starfield dengan bintang, twinkle, dan galaksi/nebula halus.
   - Responsive terhadap resize
   - Mendukung devicePixelRatio untuk tajam di layar tinggi-dpi
   - Parallax ringan berdasarkan mouse movement / device tilt
   - Hemat performa: jumlah bintang menyesuaikan ukuran layar
*/

(() => {
    // === DOM INIT ===
    const canvas = document.getElementById('starfield');
    if (!canvas) return; // Keluar jika canvas tidak ditemukan
    const ctx = canvas.getContext('2d', { alpha: true });

    // === CONFIGURATION ===
    const SETTINGS = {
        baseStars: 220, // jumlah dasar untuk layar 1080p (akan scaling)
        galaxyCount: 3, // jumlah 'nebula/galaxy' lembut
        twinkleSpeed: 0.02, // kecepatan twinkle
        cometChance: 0.003, // peluang munculnya komet per frame
        parallaxStrength: 0.002, // seberapa kuat efek parallax
        maxStarSize: 2.5 // ukuran maksimum star
    };

    // === STATE VARIABLES ===
    let width = 0;
    let height = 0;
    let dpr = Math.max(1, window.devicePixelRatio || 1);
    let stars = [];
    let galaxies = [];
    let comets = [];
    let pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let last = performance.now();

    // Helper: Random number generator
    function rand(min = 0, max = 1) {
        return Math.random() * (max - min) + min;
    }

    // Helper: Color conversion
    const hsla = (h, s, l, a) => `hsla(${h}, ${s}%, ${l}%, ${a})`;
    const rgba = (r, g, b, a) => `rgba(${r}, ${g}, ${b}, ${a})`;

    // === OBJECT CREATION FUNCTIONS ===
    function createStar() {
        const size = rand(0.5, SETTINGS.maxStarSize);
        const depth = rand(0.1, 1.0); // Untuk parallax
        return {
            x: rand(0, width),
            y: rand(0, height),
            size: size,
            depth: depth,
            baseAlpha: rand(0.3, 0.8) * depth,
            currentAlpha: 0,
            twinkle: rand(0, Math.PI * 2),
            twinkleSpeed: SETTINGS.twinkleSpeed * rand(0.8, 1.2),
            colorShift: rand(-15, 15), // Untuk variasi warna biru/putih
            vx: rand(-0.5, 0.5) * 0.05 * depth, // Subtle movement
            vy: rand(-0.5, 0.5) * 0.05 * depth,
            renderX: 0,
            renderY: 0
        };
    }

    function createGalaxy() {
        return {
            x: rand(0, width),
            y: rand(0, height),
            radius: rand(150, 450),
            hue: rand(200, 280),
            alpha: rand(0.05, 0.15),
            drift: rand(-0.02, 0.02)
        };
    }

    function createComet() {
        const startEdge = Math.random() < 0.5 ? 0 : width;
        const startY = rand(0, height);
        const angle = startEdge === 0 ? rand(-20, 20) : rand(160, 200); // Sudut tembak
        const speed = rand(1500, 3000); // Kecepatan pixel/detik
        const rad = angle * (Math.PI / 180);

        return {
            x: startEdge,
            y: startY,
            vx: Math.cos(rad) * speed,
            vy: Math.sin(rad) * speed,
            hue: rand(250, 300),
            alpha: 1.0,
            len: rand(80, 150)
        };
    }

    // === CORE FUNCTIONS ===

    // 1. Resize dan Canvas Setup
    function resize() {
        dpr = Math.max(1, window.devicePixelRatio || 1);
        width = Math.max(300, window.innerWidth);
        height = Math.max(300, window.innerHeight);
        
        // Atur ukuran CSS
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        
        // Atur resolusi Canvas (menggunakan DPR)
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        
        // Skala context agar menggambar 1x resolusi CSS
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        
        initScene();
    }

    // 2. Inisialisasi Objek Bintang dan Galaksi
    function initScene() {
        stars = [];
        galaxies = [];
        comets = [];

        // Hitung penskalaan bintang berdasarkan area layar relatif terhadap 1080p
        const scale = (width * height) / (1920 * 1080);
        const targetStars = Math.round(SETTINGS.baseStars * Math.max(0.5, scale));

        for (let i = 0; i < targetStars; i++) {
            stars.push(createStar());
        }
        for (let i = 0; i < SETTINGS.galaxyCount; i++) {
            galaxies.push(createGalaxy());
        }
    }

    // 3. Update Logika per Frame
    function update(dt) {
        // Pointer lerp untuk smooth parallax (0.08 adalah faktor smoothing)
        pointer.x += (pointer.tx - pointer.x) * 0.08;
        pointer.y += (pointer.ty - pointer.y) * 0.08;

        // Normalkan movement rate (dt * 60 frame/detik)
        const normalizedMovement = dt * 60; 

        // Update stars
        for (let s of stars) {
            // Twinkle calculation
            s.twinkle += s.twinkleSpeed * dt;
            const tw = (Math.sin(s.twinkle) * 0.5 + 0.5); 

            // Subtle movement
            s.x += s.vx * normalizedMovement;
            s.y += s.vy * normalizedMovement;

            // Parallax offset
            const px = (pointer.x - width / 2) * (s.depth * SETTINGS.parallaxStrength);
            const py = (pointer.y - height / 2) * (s.depth * SETTINGS.parallaxStrength);

            s.renderX = s.x + px;
            s.renderY = s.y + py;

            // Wrap-around logic
            if (s.x < -50) s.x = width + 50;
            if (s.x > width + 50) s.x = -50;
            if (s.y > height + 50) s.y = -50;
            if (s.y < -50) s.y = height + 50;

            s.currentAlpha = s.baseAlpha * (0.6 + 0.4 * tw);
        }

        // Update galaxies
        for (let g of galaxies) {
            g.x += g.drift * dt * 10;
            if (g.x < -g.radius) g.x = width + g.radius;
            if (g.x > width + g.radius) g.x = -g.radius;
        }

        // Update comets & cleanup
        for (let i = comets.length - 1; i >= 0; i--) {
            const c = comets[i];
            c.x += c.vx * dt;
            c.y += c.vy * dt;
            c.len *= 0.995;
            c.alpha *= 0.997;
            if (c.x < -200 || c.x > width + 200 || c.alpha < 0.02) {
                comets.splice(i, 1);
            }
        }

        // Spawn comet
        if (Math.random() < SETTINGS.cometChance) {
            comets.push(createComet());
        }
    }

    // 4. Main Draw Function
    function draw() {
        // Draw background gradient
        const g = ctx.createLinearGradient(0, 0, 0, height);
        g.addColorStop(0, '#020417');
        g.addColorStop(1, '#04061a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);

        // Draw galaxies (gunakan 'lighter' untuk efek glow)
        for (let g of galaxies) {
            const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.radius);
            grad.addColorStop(0, hsla(g.hue, 70, 60, g.alpha));
            grad.addColorStop(0.25, hsla(g.hue + 20, 70, 45, g.alpha * 0.7));
            grad.addColorStop(0.6, hsla(g.hue + 50, 70, 30, g.alpha * 0.25));
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalCompositeOperation = 'source-over';
        }

        // Draw stars (dengan glow dan core)
        for (let s of stars) {
            const r = Math.max(0.2, s.size);
            const alpha = Math.max(0, Math.min(1, s.currentAlpha));
            const grad = ctx.createRadialGradient(s.renderX, s.renderY, 0, s.renderX, s.renderY, r * 6);
            const hue = 200 + s.colorShift;
            
            // Outer Glow
            grad.addColorStop(0, rgba(255,255,255, alpha));
            grad.addColorStop(0.2, hsla(hue, 90, 70, alpha * 0.6));
            grad.addColorStop(0.7, rgba(0,0,0,0));
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(s.renderX, s.renderY, r * 6, 0, Math.PI * 2);
            ctx.fill();

            // Inner Core
            ctx.fillStyle = rgba(255,255,255, alpha);
            ctx.beginPath();
            ctx.arc(s.renderX, s.renderY, r * 0.9, 0, Math.PI * 2);
            ctx.fill();
        }

        // Draw comets (streaks)
        for (let c of comets) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            
            // Core streak
            ctx.strokeStyle = hsla(c.hue, 90, 70, c.alpha);
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(c.x - (c.vx * 0.4 * c.len/150), c.y - (c.vy * 0.4 * c.len/150));
            ctx.stroke();
            
            // Tail gradient (gunakan ellipse untuk bentuk yang lebih lembut)
            const tailLen = c.len * 0.005; // Mengubah panjang menjadi kecil untuk efek core
            const tailGrad = ctx.createLinearGradient(c.x, c.y, c.x - c.vx * tailLen, c.y - c.vy * tailLen);
            tailGrad.addColorStop(0, hsla(c.hue, 90, 70, c.alpha * 0.9));
            tailGrad.addColorStop(1, rgba(255,255,255,0));
            
            // Menggambar ekor utama
            ctx.fillStyle = tailGrad;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            // Ini adalah visualisasi streak, bukan ellipse yang tepat
            ctx.lineTo(c.x - c.vx * 0.05, c.y - c.vy * 0.05); 
            ctx.lineTo(c.x - c.vx * 0.2, c.y - c.vy * 0.2); 
            ctx.closePath();
            // Lebih baik menggunakan garis yang tebal dan memudar
            
            ctx.lineWidth = 5 + c.len * 0.05;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y);
            ctx.lineTo(c.x - c.vx * 0.1, c.y - c.vy * 0.1);
            ctx.stroke();

            ctx.restore();
        }
    }

    // 5. Main Loop (Menggunakan requestAnimationFrame)
    function loop(now) {
        const dt = Math.min(1, (now - last) / 1000); // Hitung delta time & clamp
        last = now;
        update(dt);
        draw();
        requestAnimationFrame(loop);
    }

    // === EVENT LISTENERS (Untuk Responsivitas & Parallax) ===
    window.addEventListener('resize', resize);

    // Mouse & Touch Parallax
    window.addEventListener('mousemove', (e) => {
        pointer.tx = e.clientX;
        pointer.ty = e.clientY;
    });
    window.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) {
            pointer.tx = e.touches[0].clientX;
            pointer.ty = e.touches[0].clientY;
        }
    }, { passive: true });

    // Device Orientation (untuk Mobile Parallax)
    window.addEventListener('deviceorientation', (ev) => {
        if (ev.gamma === null) return;
        
        // Peta gamma (-90 ke 90) ke lebar
        const nx = (ev.gamma + 90) / 180 * width; 
        // Peta beta (-180 ke 180) ke tinggi (diasumsikan perangkat dipegang tegak)
        const ny = (ev.beta + 180) / 360 * height; 
        
        pointer.tx = nx;
        pointer.ty = ny;
    });

    // === INITIALIZATION ===
    resize();
    requestAnimationFrame(loop);
})();