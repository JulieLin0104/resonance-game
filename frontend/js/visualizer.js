/**
 * Resonance: 絕對音階脫出
 * 視覺回饋引擎：動態情境畫面、音波可視化 (Audio Visualizer) 與粒子光柱系統
 */

export class Visualizer {
    constructor(canvas, audioManager) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.audioManager = audioManager;

        this.stage = 1;
        this.endingState = null; // 'bloom' | 'shatter' | 'easter_egg'
        this.particles = [];
        this.shockwaves = [];
        this.gearRotation = 0;
        this.crystalPulse = 0;
        this.flowerBloomProgress = 0; // 0 to 1
        this.isRedFlashing = false;
        this.redFlashAlpha = 0;

        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.animate = this.animate.bind(this);
        requestAnimationFrame(this.animate);
    }

    resize() {
        this.width = this.canvas.parentElement.clientWidth || window.innerWidth;
        this.height = this.canvas.parentElement.clientHeight || 450;
        this.canvas.width = this.width * window.devicePixelRatio;
        this.canvas.height = this.height * window.devicePixelRatio;
        this.ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    }

    setStage(stage) {
        this.stage = stage;
        this.endingState = null;
        this.flowerBloomProgress = 0;
    }

    triggerNoteVisual(noteData) {
        // 依音階排數發射不同色彩與高度的粒子光柱
        const colors = {
            number: '#38bdf8', // 鐵琴冰藍
            top: '#c084fc',    // 弦樂高雅紫
            home: '#fbbf24',   // 鋼琴溫暖金黃
            bottom: '#f43f5e'  // 貝斯熱烈赤紅
        };
        const color = colors[noteData.row] || '#38bdf8';

        // 產生垂直下落式粒子光柱
        const colCount = 8;
        const xPos = (Math.random() * 0.8 + 0.1) * this.width;
        for (let i = 0; i < colCount; i++) {
            this.particles.push({
                x: xPos + (Math.random() - 0.5) * 40,
                y: this.height * 0.85,
                vx: (Math.random() - 0.5) * 2,
                vy: -(Math.random() * 6 + 3),
                alpha: 1,
                size: Math.random() * 4 + 2,
                color: color,
                decay: 0.02 + Math.random() * 0.02
            });
        }

        // 產生音波擴散光環 (Shockwave)
        this.shockwaves.push({
            x: xPos,
            y: this.height * 0.85,
            radius: 5,
            maxRadius: 70,
            alpha: 0.8,
            color: color
        });
    }

    triggerRedAlert() {
        this.isRedFlashing = true;
        this.redFlashAlpha = 0.55;
    }

    triggerEnding(endingType) {
        this.endingState = endingType;
        if (endingType === 'bloom') {
            this.flowerBloomProgress = 0;
        }
    }

    animate() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // 1. 繪製關卡動態情境背景
        this.drawSceneBackground();

        // 2. 繪製音訊實時波形與頻譜 (Tone.js Analyser)
        this.drawWaveform();

        // 3. 繪製下落式粒子光柱與音波環
        this.drawParticlesAndWaves();

        // 4. 繪製錯誤警告紅閃特效 (第二關懲罰)
        if (this.redFlashAlpha > 0) {
            this.ctx.fillStyle = `rgba(239, 68, 68, ${this.redFlashAlpha})`;
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.redFlashAlpha = Math.max(0, this.redFlashAlpha - 0.03);
        }

        requestAnimationFrame(this.animate);
    }

    drawSceneBackground() {
        const w = this.width;
        const h = this.height;

        if (this.stage === 1) {
            // === 第一關：生鏽的齒輪大門 (暗褐、青銅機械、生鏽咬合齒輪) ===
            const grad = this.ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#0d0a09');
            grad.addColorStop(1, '#241a15');
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(0, 0, w, h);

            this.gearRotation += 0.005;
            this.drawGear(w * 0.3, h * 0.45, 90, 12, this.gearRotation, '#78350f', '#451a03');
            this.drawGear(w * 0.3 + 130, h * 0.45 + 50, 60, 8, -this.gearRotation * 1.5, '#92400e', '#78350f');
            this.drawGear(w * 0.75, h * 0.35, 110, 14, this.gearRotation * 0.8, '#522b10', '#321607');

            // 地底水滴漣漪
            this.ctx.fillStyle = 'rgba(217, 119, 6, 0.15)';
            this.ctx.fillText("生鏽的古代閘門：齒輪卡死，等待低音厚重震動...", w * 0.05, 30);

        } else if (this.stage === 2) {
            // === 第二關：盲眼的晶化守護者 (發光晶簇、晶獸虛影、紫藍輝光) ===
            const grad = this.ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#050814');
            grad.addColorStop(1, '#0f172a');
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(0, 0, w, h);

            this.crystalPulse += 0.03;
            const pulse = (Math.sin(this.crystalPulse) + 1) * 0.5;

            // 繪製背景發光晶簇柱
            this.drawCrystals(w * 0.15, h * 0.7, 40, 140, '#38bdf8', pulse);
            this.drawCrystals(w * 0.85, h * 0.75, 45, 160, '#818cf8', pulse);
            this.drawCrystals(w * 0.75, h * 0.85, 30, 110, '#c084fc', pulse);

            // 盲眼守護獸剪影與發光的晶石額心
            const beastX = w * 0.5;
            const beastY = h * 0.45;
            this.ctx.save();
            this.ctx.shadowBlur = 25 * pulse;
            this.ctx.shadowColor = '#38bdf8';
            this.ctx.fillStyle = `rgba(56, 189, 248, ${0.4 + pulse * 0.4})`;
            this.ctx.beginPath();
            this.ctx.arc(beastX, beastY, 18, 0, Math.PI * 2);
            this.ctx.fill();

            // 守護者身軀弧光
            this.ctx.strokeStyle = `rgba(168, 85, 247, ${0.3 + pulse * 0.3})`;
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.arc(beastX, beastY + 30, 70, Math.PI * 0.8, Math.PI * 0.2);
            this.ctx.stroke();
            this.ctx.restore();

        } else if (this.stage === 3) {
            // === 第三關：世界樹底下的終端機 (巨大白花「月之淚」、終端線路) ===
            const grad = this.ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#030712');
            grad.addColorStop(1, '#0b0f19');
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(0, 0, w, h);

            // 終端機電路根系
            this.drawCyberRoots(w, h);

            // 月之淚 (White Flower) 動態
            this.drawMoonTearFlower(w * 0.5, h * 0.45);

        } else {
            // === 自由演奏模式：宇宙合成霓虹 ===
            const grad = this.ctx.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, '#090514');
            grad.addColorStop(1, '#1e1138');
            this.ctx.fillStyle = grad;
            this.ctx.fillRect(0, 0, w, h);

            // 霓虹星塵
            this.ctx.fillStyle = 'rgba(236, 72, 153, 0.2)';
            this.ctx.font = '14px monospace';
            this.ctx.fillText("✨ 自由演奏模式 (Free Play)：文字合成器已解鎖", w * 0.05, 30);
        }
    }

    drawGear(cx, cy, radius, teeth, angle, colorFill, colorStroke) {
        const step = (Math.PI * 2) / teeth;
        this.ctx.save();
        this.ctx.translate(cx, cy);
        this.ctx.rotate(angle);
        this.ctx.fillStyle = colorFill;
        this.ctx.strokeStyle = colorStroke;
        this.ctx.lineWidth = 4;

        this.ctx.beginPath();
        for (let i = 0; i < teeth; i++) {
            const a = i * step;
            const r1 = radius;
            const r2 = radius + 15;
            this.ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
            this.ctx.lineTo(Math.cos(a + step * 0.25) * r2, Math.sin(a + step * 0.25) * r2);
            this.ctx.lineTo(Math.cos(a + step * 0.5) * r2, Math.sin(a + step * 0.5) * r2);
            this.ctx.lineTo(Math.cos(a + step * 0.75) * r1, Math.sin(a + step * 0.75) * r1);
        }
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        // 齒輪中心空洞
        this.ctx.beginPath();
        this.ctx.arc(0, 0, radius * 0.35, 0, Math.PI * 2);
        this.ctx.fillStyle = '#0f0a07';
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.restore();
    }

    drawCrystals(baseX, baseY, width, height, color, pulse) {
        this.ctx.save();
        this.ctx.shadowBlur = 20 * pulse;
        this.ctx.shadowColor = color;
        this.ctx.fillStyle = color;
        this.ctx.globalAlpha = 0.5 + pulse * 0.4;

        this.ctx.beginPath();
        this.ctx.moveTo(baseX - width / 2, baseY);
        this.ctx.lineTo(baseX - width / 4, baseY - height * 0.6);
        this.ctx.lineTo(baseX, baseY - height);
        this.ctx.lineTo(baseX + width / 4, baseY - height * 0.6);
        this.ctx.lineTo(baseX + width / 2, baseY);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.restore();
    }

    drawCyberRoots(w, h) {
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        this.ctx.lineWidth = 1.5;

        // 終端機線路網
        for (let i = 0; i < 5; i++) {
            const startX = w * (0.1 + i * 0.2);
            this.ctx.beginPath();
            this.ctx.moveTo(startX, h);
            this.ctx.lineTo(startX + 20, h * 0.7);
            this.ctx.lineTo(w * 0.5, h * 0.55);
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    drawMoonTearFlower(cx, cy) {
        this.ctx.save();
        let petals = 6;
        let bloomScale = 1.0;

        if (this.endingState === 'bloom') {
            this.flowerBloomProgress = Math.min(1.0, this.flowerBloomProgress + 0.015);
            bloomScale = 1.0 + this.flowerBloomProgress * 0.6;
            this.ctx.shadowBlur = 40 * this.flowerBloomProgress;
            this.ctx.shadowColor = '#fef08a'; // 金白溫暖綻放
        } else if (this.endingState === 'shatter') {
            this.flowerBloomProgress = Math.min(1.0, this.flowerBloomProgress + 0.02);
            this.ctx.shadowBlur = 30;
            this.ctx.shadowColor = '#f43f5e'; // 碎裂紅光
        }

        // 繪製六瓣月之淚花瓣
        for (let i = 0; i < petals; i++) {
            const angle = (i * Math.PI * 2) / petals;
            this.ctx.save();
            this.ctx.translate(cx, cy);
            this.ctx.rotate(angle);

            if (this.endingState === 'shatter') {
                // 碎裂時花瓣向外四散飄離
                const offset = this.flowerBloomProgress * 70;
                this.ctx.translate(0, -offset);
                this.ctx.rotate(this.flowerBloomProgress * 2);
                this.ctx.fillStyle = `rgba(244, 63, 94, ${1 - this.flowerBloomProgress * 0.8})`;
            } else if (this.endingState === 'bloom') {
                this.ctx.fillStyle = `rgba(254, 240, 138, ${0.7 + this.flowerBloomProgress * 0.3})`;
            } else {
                // 初始枯萎微光花瓣
                this.ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
            }

            this.ctx.beginPath();
            this.ctx.ellipse(0, -35 * bloomScale, 14 * bloomScale, 30 * bloomScale, 0, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }

        // 花蕊發光核
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, 10 * bloomScale, 0, Math.PI * 2);
        this.ctx.fillStyle = this.endingState === 'bloom' ? '#fef08a' : (this.endingState === 'shatter' ? '#f43f5e' : '#94a3b8');
        this.ctx.fill();
        this.ctx.restore();
    }

    drawWaveform() {
        if (!this.audioManager || !this.audioManager.analyser) return;

        const values = this.audioManager.analyser.getValue();
        const w = this.width;
        const h = this.height;
        const baseline = h * 0.88;

        this.ctx.save();
        this.ctx.lineWidth = 2.5;

        // 依關卡選擇波形漸層色彩
        const grad = this.ctx.createLinearGradient(0, baseline - 50, 0, baseline + 50);
        if (this.stage === 1) {
            grad.addColorStop(0, '#f59e0b');
            grad.addColorStop(1, '#d97706');
        } else if (this.stage === 2) {
            grad.addColorStop(0, '#38bdf8');
            grad.addColorStop(1, '#818cf8');
        } else if (this.stage === 3) {
            grad.addColorStop(0, '#fef08a');
            grad.addColorStop(1, '#38bdf8');
        } else {
            grad.addColorStop(0, '#ec4899');
            grad.addColorStop(1, '#8b5cf6');
        }

        this.ctx.strokeStyle = grad;
        this.ctx.shadowBlur = 10;
        this.ctx.shadowColor = grad;

        this.ctx.beginPath();
        const sliceWidth = w / values.length;
        let x = 0;

        for (let i = 0; i < values.length; i++) {
            const v = values[i];
            const y = baseline + v * 55;

            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
            x += sliceWidth;
        }
        this.ctx.stroke();
        this.ctx.restore();
    }

    drawParticlesAndWaves() {
        // 更新光環 shockwaves
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            const sw = this.shockwaves[i];
            sw.radius += 2.5;
            sw.alpha -= 0.03;

            if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
                this.shockwaves.splice(i, 1);
                continue;
            }

            this.ctx.save();
            this.ctx.strokeStyle = sw.color;
            this.ctx.globalAlpha = sw.alpha;
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.ellipse(sw.x, sw.y, sw.radius, sw.radius * 0.35, 0, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.restore();
        }

        // 更新粒子 particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
                this.particles.splice(i, 1);
                continue;
            }

            this.ctx.save();
            this.ctx.fillStyle = p.color;
            this.ctx.globalAlpha = p.alpha;
            this.ctx.shadowBlur = 8;
            this.ctx.shadowColor = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }
}
