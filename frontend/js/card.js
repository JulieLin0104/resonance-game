/**
 * Resonance: 絕對音階脫出
 * 專屬言靈樂譜卡生成器 (Social Export Scorecard)
 * 利用 HTML5 Canvas 渲染極具質感的結算成就卡，支援一鍵匯出/下載 PNG
 */

export class ScoreCardGenerator {
    /**
     * 繪製樂譜成就卡並繪入目標 canvas
     * @param {HTMLCanvasElement} canvas - 目標 Canvas
     * @param {object} data - 結算資料 { sentence, analysis, score, timestamp }
     */
    static renderCard(canvas, data) {
        const width = 800;
        const height = 1000;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        // 1. 背景漸層與科技邊框
        const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
        bgGrad.addColorStop(0, '#090d16');
        bgGrad.addColorStop(0.5, '#111827');
        bgGrad.addColorStop(1, '#05070c');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // 典雅外邊框與四角光標
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 2;
        ctx.strokeRect(30, 30, width - 60, height - 60);

        // 內襯金線
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.lineWidth = 1;
        ctx.strokeRect(40, 40, width - 80, height - 80);

        // 2. 標題區
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.letterSpacing = '4px';
        ctx.fillText("TERMINAL AUDIO ARCHIVE // RESONANCE", 60, 85);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 32px "Noto Sans TC", sans-serif';
        ctx.letterSpacing = '2px';
        ctx.fillText("《絕對音階脫出》靈魂言靈譜", 60, 130);

        // 分隔飾線
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.beginPath();
        ctx.moveTo(60, 155);
        ctx.lineTo(width - 60, 155);
        ctx.stroke();

        // 3. 玩家終極真話句子展示區 (Kotodama Highlight Box)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fillRect(60, 180, width - 120, 150);
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.3)';
        ctx.strokeRect(60, 180, width - 120, 150);

        ctx.fillStyle = '#64748b';
        ctx.font = '14px monospace';
        ctx.fillText("// RESONATED PHRASE (玩家言靈句子)", 80, 210);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 26px "Noto Sans TC", sans-serif';
        const userText = data.sentence || "Je t'aime";
        this.wrapText(ctx, `「 ${userText} 」`, 80, 255, width - 160, 36);

        // 4. AI 戰報評語與成就標題
        const analysis = data.analysis || {};
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 24px "Noto Sans TC", sans-serif';
        ctx.fillText(`【 ${analysis.title || "破曉之詠"} 】`, 60, 380);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '17px "Noto Sans TC", sans-serif';
        const critiqueText = analysis.critique || "語音共振純淨，世界樹之芽感召而重綻光明。";
        this.wrapText(ctx, critiqueText, 60, 420, width - 120, 28);

        // 5. 聲學數值儀表板 (Acoustic Parameters)
        const paramY = 530;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.6)';
        ctx.fillRect(60, paramY, width - 120, 160);
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.3)';
        ctx.strokeRect(60, paramY, width - 120, 160);

        const params = [
            { label: "靈魂共鳴評分", val: `${analysis.score || 95} / 100`, color: '#38bdf8' },
            { label: "言靈情緒色彩", val: (analysis.emotion || "positive").toUpperCase(), color: '#34d399' },
            { label: "觸發和弦類型", val: analysis.chord_type || "Maj7 (大七和弦)", color: '#f472b6' },
            { label: "殘響深度 (Wet)", val: `${Math.round((analysis.reverb_level || 0.85) * 100)}% Epic Reverb`, color: '#fbbf24' }
        ];

        params.forEach((p, idx) => {
            const px = 90 + (idx % 2) * 330;
            const py = paramY + 45 + Math.floor(idx / 2) * 65;

            ctx.fillStyle = '#94a3b8';
            ctx.font = '13px monospace';
            ctx.fillText(p.label, px, py);

            ctx.fillStyle = p.color;
            ctx.font = 'bold 20px monospace';
            ctx.fillText(p.val, px, py + 26);
        });

        // 6. 音波擬真圖案 (Simulated Frequency Stamp)
        const waveY = 740;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 60; x <= width - 60; x += 6) {
            const progress = (x - 60) / (width - 120);
            const amp = Math.sin(progress * Math.PI * 6) * Math.sin(progress * Math.PI) * 25;
            if (x === 60) ctx.moveTo(x, waveY + amp);
            else ctx.lineTo(x, waveY + amp);
        }
        ctx.stroke();

        // 7. 科技印章 (Cyberpunk Stamp)
        ctx.save();
        ctx.translate(width - 160, 850);
        ctx.rotate(-0.15);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.lineWidth = 3;
        ctx.strokeRect(-60, -25, 120, 50);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.8)';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText("OVERRIDDEN", 0, 5);
        ctx.restore();

        // 8. 頁尾認證資訊
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748b';
        ctx.font = '12px monospace';
        const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
        ctx.fillText(`AUTHENTICATED BY: RESONANCE TERMINAL // TIME: ${dateStr}`, 60, 930);
        ctx.fillText("PHYSICAL HARDWARE MAPPING // C PENTATONIC PROTOCOL VERIFIED", 60, 950);
    }

    /**
     * 自動多行斷行封裝
     */
    static wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split('');
        let line = '';
        let currentY = y;

        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n];
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                ctx.fillText(line, x, currentY);
                line = words[n];
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, currentY);
    }

    /**
     * 一鍵下載樂譜卡為 PNG 圖片
     */
    static downloadAsImage(canvas, filename = 'Resonance_ScoreCard.png') {
        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
}
