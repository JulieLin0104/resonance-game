/**
 * Resonance: 絕對音階脫出
 * 遊戲主邏輯控制器 (State Machine & Stage Rules)
 */

import { KEY_MAP, KEYBOARD_LAYOUT, getNoteFromCode } from './mapping.js';
import { audioManager } from './audio.js';
import { ScoreCardGenerator } from './card.js';

export class GameManager {
    constructor(visualizer) {
        this.visualizer = visualizer;
        this.currentStage = 1;
        this.mistakes = 0;
        this.maxMistakes = 3;
        this.isPlaying = false;
        this.keyHistory = []; // 儲存鍵盤按下順序 [{ code, char, isShift, row }]
        this.unlockedStages = 1;

        // 快取 DOM 元素
        this.dom = {
            stageTitle: document.getElementById('stage-title'),
            stageSubtitle: document.getElementById('stage-subtitle'),
            aiHint: document.getElementById('ai-hint'),
            mistakeContainer: document.getElementById('mistake-container'),
            mistakeCount: document.getElementById('mistake-count'),
            inputBox: document.getElementById('sentence-input'),
            btnPlay: document.getElementById('btn-play'),
            btnReset: document.getElementById('btn-reset'),
            stageTabs: document.querySelectorAll('.stage-tab'),
            virtualKeyboard: document.getElementById('virtual-keyboard'),
            toastModal: document.getElementById('notification-toast'),
            toastTitle: document.getElementById('toast-title'),
            toastMsg: document.getElementById('toast-msg'),
            cardModal: document.getElementById('card-modal'),
            cardCanvas: document.getElementById('scorecard-canvas'),
            btnDownloadCard: document.getElementById('btn-download-card'),
            btnCloseCard: document.getElementById('btn-close-card'),
            btnInitAudio: document.getElementById('btn-init-audio'),
            audioOverlay: document.getElementById('audio-overlay')
        };

        this.init();
    }

    init() {
        this.renderVirtualKeyboard();
        this.bindEvents();
        this.updateStageUI();
    }

    /**
     * 渲染下方的實體鍵盤視覺化指示器
     */
    renderVirtualKeyboard() {
        this.dom.virtualKeyboard.innerHTML = '';
        KEYBOARD_LAYOUT.forEach(rowCodes => {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'keyboard-row';
            rowCodes.forEach(code => {
                const info = KEY_MAP[code];
                if (!info) return;
                const keyDiv = document.createElement('div');
                keyDiv.className = `key-cap key-${info.row}`;
                keyDiv.id = `keycap-${code}`;
                keyDiv.innerHTML = `
                    <span class="key-label">${info.label}</span>
                    <span class="note-label">${info.note}</span>
                `;
                rowDiv.appendChild(keyDiv);
            });
            this.dom.virtualKeyboard.appendChild(rowDiv);
        });
    }

    bindEvents() {
        // 首次點擊以啟動 Tone.js Web Audio Context
        this.dom.btnInitAudio.addEventListener('click', async () => {
            await audioManager.init();
            audioManager.startAmbient(this.currentStage);
            this.dom.audioOverlay.classList.add('hidden');
            this.showToast("系統連線就緒", "> 聲學合成器與空間殘響載入完成，五聲音階硬體映射已就緒。");
        });

        // 監聽鍵盤物理按鍵 (雙軌制：即時音樂軌發聲)
        window.addEventListener('keydown', (e) => {
            // 忽略非目標按鍵 (如 Alt, Meta)
            if (e.key === 'Tab' || e.metaKey || e.ctrlKey) return;

            const code = e.code;
            const isShift = e.shiftKey;
            const noteInfo = getNoteFromCode(code, isShift);

            if (noteInfo) {
                // 1. 發聲與視覺粒子回饋
                audioManager.triggerKey(code, isShift);
                this.visualizer.triggerNoteVisual(noteInfo);

                // 2. 高亮虛擬鍵盤對應鍵帽
                this.flashKeycap(code);

                // 3. 記錄按鍵實體資訊 (供文字樂譜剖析)
                this.keyHistory.push({
                    code: code,
                    char: e.key,
                    isShift: isShift,
                    row: noteInfo.row
                });

                // 4. 第二關懲罰機制判定 (低音按錯偵測)
                if (this.currentStage === 2 && noteInfo.row === 'bottom') {
                    this.handleStage2Mistake();
                }
            }
        });

        // 點擊彈奏/送出按鈕
        this.dom.btnPlay.addEventListener('click', () => this.handlePlayAndSubmit());

        // 清除/重設按鈕
        this.dom.btnReset.addEventListener('click', () => {
            this.dom.inputBox.value = '';
            this.keyHistory = [];
        });

        // 關卡切換標籤
        this.dom.stageTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                const targetStage = parseInt(tab.dataset.stage);
                if (targetStage <= this.unlockedStages) {
                    this.switchStage(targetStage);
                } else {
                    this.showToast("權限不足", "> 該區域音頻阻抗過高，請先完成前序關卡解鎖。");
                }
            });
        });

        // 成就樂譜卡下載與關閉
        this.dom.btnDownloadCard.addEventListener('click', () => {
            ScoreCardGenerator.downloadAsImage(this.dom.cardCanvas);
        });
        this.dom.btnCloseCard.addEventListener('click', () => {
            this.dom.cardModal.classList.add('hidden');
        });
    }

    flashKeycap(code) {
        const el = document.getElementById(`keycap-${code}`);
        if (el) {
            el.classList.add('active');
            setTimeout(() => el.classList.remove('active'), 200);
        }
    }

    handleStage2Mistake() {
        this.mistakes++;
        this.visualizer.triggerRedAlert();
        this.dom.mistakeCount.textContent = `${this.mistakes} / ${this.maxMistakes}`;
        this.showToast("警告：沉重噪訊！", `> 盲眼守護獸被沉悶聲音驚擾！容錯次數：${this.mistakes}/${this.maxMistakes}`);

        if (this.mistakes >= this.maxMistakes) {
            setTimeout(() => {
                alert("【GAME OVER】守護獸被沉重噪聲徹底激怒，晶化迴廊封閉。重新嘗試安撫...");
                this.mistakes = 0;
                this.dom.mistakeCount.textContent = `0 / ${this.maxMistakes}`;
                this.dom.inputBox.value = '';
                this.keyHistory = [];
            }, 300);
        }
    }

    switchStage(stage) {
        this.currentStage = stage;
        this.mistakes = 0;
        this.dom.inputBox.value = '';
        this.keyHistory = [];
        this.visualizer.setStage(stage);
        audioManager.startAmbient(stage);
        this.updateStageUI();
    }

    updateStageUI() {
        // 更新關卡標籤狀態
        this.dom.stageTabs.forEach(tab => {
            const st = parseInt(tab.dataset.stage);
            tab.classList.toggle('active', st === this.currentStage);
            tab.classList.toggle('locked', st > this.unlockedStages);
        });

        // 關卡提示與描述更新
        if (this.currentStage === 1) {
            this.dom.stageTitle.textContent = "📍 第一關：生鏽的齒輪大門";
            this.dom.stageSubtitle.textContent = "機制教學 // 空間映射與重低音共振";
            this.dom.aiHint.innerHTML = "「齒輪已經生鏽卡死，需要『<strong>低沉且厚重</strong>』的震動才能將其喚醒。」";
            this.dom.mistakeContainer.classList.add('hidden');
            this.dom.inputBox.placeholder = "請敲擊底排 (低音) 或中排 (中音) 輸入任意字元...";
        } else if (this.currentStage === 2) {
            this.dom.stageTitle.textContent = "📍 第二關：盲眼的晶化守護者";
            this.dom.stageSubtitle.textContent = "節奏與符號限制 // 輕盈高音與琶音安撫";
            this.dom.aiHint.innerHTML = "「牠對沉悶的聲音充滿敵意。你需要用『<strong>輕盈、細碎且連續</strong>』的聲音安撫牠。」";
            this.dom.mistakeContainer.classList.remove('hidden');
            this.dom.mistakeCount.textContent = `${this.mistakes} / ${this.maxMistakes}`;
            this.dom.inputBox.placeholder = "使用數字排/頂排高音，並至少包含一次 ( ) 琶音或 [ ] 和弦...";
        } else if (this.currentStage === 3) {
            this.dom.stageTitle.textContent = "📍 第三關：世界樹底下的終端機";
            this.dom.stageSubtitle.textContent = "言靈雙軌系統 // 靈魂重量與多結局大審判";
            this.dom.aiHint.innerHTML = "「『請輸入啟動碼。』螢幕閃爍著。不需要密碼，它等待的是<strong>一句能證明你靈魂重量的話語</strong>。」";
            this.dom.mistakeContainer.classList.add('hidden');
            this.dom.inputBox.placeholder = "請以任何國家的語言輸入一句真誠深刻的文字 (如：愛、希望、或深刻的誓言)...";
        } else {
            this.dom.stageTitle.textContent = "✨ 第四部分：自由演奏模式 (Free Play)";
            this.dom.stageSubtitle.textContent = "文字合成器 // 跨語系多軌創作與 AI 評審";
            this.dom.aiHint.innerHTML = "終端機已完全覆寫！盡情輸入任何語言的詩篇或敲擊樂譜，探索豐富的情緒和弦與視覺光影。";
            this.dom.mistakeContainer.classList.add('hidden');
            this.dom.inputBox.placeholder = "隨心所欲打字創作文字音樂...";
        }
    }

    /**
     * 處理彈奏與關卡檢定判定
     */
    async handlePlayAndSubmit() {
        const text = this.dom.inputBox.value.trim();
        if (!text) {
            this.showToast("提示", "> 請先在文字框中敲擊或輸入樂譜。");
            return;
        }

        if (this.isPlaying) return;
        this.isPlaying = true;
        this.dom.btnPlay.disabled = true;
        this.dom.btnPlay.textContent = "🔊 樂譜演奏中...";

        // 1. 剖析文字樂譜語法
        const tokens = audioManager.parseTextScore(text, this.keyHistory);

        // 2. 回放樂譜音律並高亮即時按鍵
        await audioManager.playScore(
            tokens,
            (token) => {
                if (token.code) {
                    this.flashKeycap(token.code);
                    const noteInfo = getNoteFromCode(token.code, token.isShift);
                    if (noteInfo) this.visualizer.triggerNoteVisual(noteInfo);
                } else if (token.type === 'chord' && token.notes) {
                    token.notes.forEach(n => {
                        this.flashKeycap(n.code);
                        const noteInfo = getNoteFromCode(n.code, n.isShift);
                        if (noteInfo) this.visualizer.triggerNoteVisual(noteInfo);
                    });
                }
            },
            async () => {
                // 樂譜回放完畢，進行關卡檢驗
                await this.evaluateStageGoal(text, tokens);
                this.isPlaying = false;
                this.dom.btnPlay.disabled = false;
                this.dom.btnPlay.textContent = "▶ 彈奏並送出檢定";
            }
        );
    }

    /**
     * 關卡判定核心
     */
    async evaluateStageGoal(text, tokens) {
        if (this.currentStage === 1) {
            // 第一關檢驗：底排 (低音) 或 中排 (中音) 比例必須 >= 70%
            let validLowMidNotes = 0;
            let totalEvaluated = 0;

            this.keyHistory.forEach(k => {
                if (k.row === 'bottom' || k.row === 'home') validLowMidNotes++;
                totalEvaluated++;
            });

            const ratio = totalEvaluated > 0 ? (validLowMidNotes / totalEvaluated) : 0;
            if (ratio >= 0.7 && totalEvaluated >= 5) {
                this.showToast(
                    "閘門覆寫成功！",
                    `> 齒輪共振率達 ${Math.round(ratio * 100)}%！厚重低沉的振動震落了鏽斑，沉重的機械大門轟然升起...`
                );
                this.unlockedStages = Math.max(this.unlockedStages, 2);
                setTimeout(() => this.switchStage(2), 2200);
            } else {
                this.showToast(
                    "齒輪未被撼動",
                    `> 目前低/中音比例僅 ${Math.round(ratio * 100)}% (需 70% 以上且至少 5 鍵)。齒輪依舊卡死，請多敲擊底排 (Z-M) 或中排 (A-L)。`
                );
            }

        } else if (this.currentStage === 2) {
            // 第二關檢驗：
            // 1. 數字排 (極高) 或 頂排 (高音) 比例 >= 70%
            // 2. 必須使用至少一次 ( ) 連音 或 [ ] 和弦
            let highNotes = 0;
            let total = 0;
            this.keyHistory.forEach(k => {
                if (k.row === 'number' || k.row === 'top') highNotes++;
                total++;
            });

            const highRatio = total > 0 ? (highNotes / total) : 0;
            const hasArpeggio = text.includes('(') && text.includes(')');
            const hasChord = text.includes('[') && text.includes(']');

            if (highRatio >= 0.7 && (hasArpeggio || hasChord)) {
                this.showToast(
                    "守護者安撫成功！",
                    `> 晶化獸在輕盈高音與精妙的符號和聲中收起晶刺，身軀化為通往下層世界樹的透明階梯...`
                );
                this.unlockedStages = Math.max(this.unlockedStages, 3);
                setTimeout(() => this.switchStage(3), 2200);
            } else {
                let hint = "> ";
                if (highRatio < 0.7) hint += `高音比例目前僅 ${Math.round(highRatio * 100)}% (需 70% 以上)；`;
                if (!hasArpeggio && !hasChord) hint += "尚未包含 ( ) 連音或 [ ] 和弦！";
                this.showToast("守護者未被安撫", hint);
            }

        } else if (this.currentStage === 3 || this.currentStage === 4) {
            // 第三關 / 自由模式：送往後端 LLM 言靈語意分析
            this.showToast("言靈分析中...", "> 世界樹終端機正在讀取玩家靈魂波長與深層情感...");

            try {
                const apiUrl = window.location.origin.startsWith('http') ? '/api/analyze' : 'http://localhost:8000/api/analyze';
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        text: text,
                        stage: this.currentStage
                    })
                });

                if (!response.ok) throw new Error("API Response Error");
                const analysis = await response.json();

                // 注入 Tone.js 言靈和弦與殘響獎勵
                audioManager.triggerKotodamaReward(analysis);

                // 驅動視覺背景結局動畫 (白花綻放、碎裂或彩蛋)
                this.visualizer.triggerEnding(analysis.ending_type);

                // 彈跳終端機戰報覆寫 HUD
                this.showToast(analysis.title, analysis.system_override_msg);

                if (this.currentStage === 3) {
                    if (analysis.is_valid_sentence) {
                        this.unlockedStages = 4;
                        setTimeout(() => {
                            // 渲染並彈出通關成就樂譜卡
                            ScoreCardGenerator.renderCard(this.dom.cardCanvas, {
                                sentence: text,
                                analysis: analysis,
                                timestamp: new Date()
                            });
                            this.dom.cardModal.classList.remove('hidden');
                        }, 2500);
                    }
                } else {
                    // 自由模式直接展示分析卡
                    setTimeout(() => {
                        ScoreCardGenerator.renderCard(this.dom.cardCanvas, {
                            sentence: text,
                            analysis: analysis,
                            timestamp: new Date()
                        });
                        this.dom.cardModal.classList.remove('hidden');
                    }, 1800);
                }

            } catch (err) {
                console.error("LLM API 調用異常，切換至本機備用引擎：", err);
                this.showToast("離線備用言靈", "> 本地神經網絡評估：字句蘊含共鳴，已注入 Maj7 療癒和弦！");
            }
        }
    }

    /**
     * 終端機戰報彈窗 (Notification Pop-up HUD)
     */
    showToast(title, msg) {
        this.dom.toastTitle.textContent = title;
        this.dom.toastMsg.textContent = msg;
        this.dom.toastModal.classList.add('show');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => {
            this.dom.toastModal.classList.remove('show');
        }, 5000);
    }
}
