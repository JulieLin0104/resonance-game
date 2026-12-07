/**
 * Resonance: 絕對音階脫出
 * 音訊核心引擎 (Tone.js 封裝)
 * 
 * 功能：
 * 1. 4 大音階軌道合成器：鐵琴/音樂盒 (極高音)、弦樂 (高音)、鋼琴 (中音)、合成貝斯 (低音)
 * 2. 空間殘響 (Reverb) 與延遲 (Delay) 效果鏈
 * 3. 動態環境底噪產生器 (Procedural Ambient Generator)
 * 4. 言靈和弦 Pad 合成器 (Maj7, Dim7, Sus4 等)
 * 5. 即時發聲 (Realtime Keydown) 與文字樂譜語法剖析播放器 (Score Sequencer)
 */

import { getNoteFromCode } from './mapping.js';

class AudioManager {
    constructor() {
        this.isInitialized = false;
        this.isMuted = false;
        this.currentStage = 1;

        // 合成器與效果器容器
        this.synths = {};
        this.effects = {};
        this.ambient = {
            noise: null,
            filter: null,
            drone: null,
            dripInterval: null,
            timer: null
        };

        // 即時音頻分析器 (提供給視覺化波形繪製)
        this.analyser = null;
    }

    /**
     * 初始化 Tone.js 音訊環境 (需玩家首次點擊觸發以符合瀏覽器自動播放政策)
     */
    async init() {
        if (this.isInitialized) return;

        await Tone.start();
        Tone.context.lookAhead = 0.05; // 降低延遲，確保即時打字手感

        // 1. 建立效果鏈 (Effects Chain)
        this.effects.reverb = new Tone.Reverb({
            decay: 3.5,
            preDelay: 0.01,
            wet: 0.35
        }).toDestination();
        await this.effects.reverb.generate();

        this.effects.delay = new Tone.FeedbackDelay({
            delayTime: "8n.",
            feedback: 0.2,
            wet: 0.15
        }).connect(this.effects.reverb);

        // 主壓限器防止音量過大破音
        this.effects.limiter = new Tone.Limiter(-2).connect(this.effects.delay);

        // 波形與頻譜分析器 (用於 Canvas 視覺化)
        this.analyser = new Tone.Analyser('waveform', 256);
        this.fftAnalyser = new Tone.Analyser('fft', 64);
        this.effects.limiter.connect(this.analyser);
        this.effects.limiter.connect(this.fftAnalyser);

        // 2. 建立 4 大音階樂器合成器

        // 數字排：鐵琴/音樂盒 (Glockenspiel) - 極高音
        this.synths.glockenspiel = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "sine" },
            envelope: { attack: 0.002, decay: 0.45, sustain: 0.05, release: 0.6 }
        }).connect(this.effects.limiter);
        this.synths.glockenspiel.volume.value = -6;

        // 頂排：弦樂/主奏 (Strings) - 高音
        this.synths.strings = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "triangle8" },
            envelope: { attack: 0.04, decay: 0.5, sustain: 0.3, release: 0.8 }
        }).connect(this.effects.limiter);
        this.synths.strings.volume.value = -8;

        // 中排：鋼琴/木吉他 (Piano) - 中音
        this.synths.piano = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "triangle" },
            envelope: { attack: 0.005, decay: 0.8, sustain: 0.15, release: 0.9 }
        }).connect(this.effects.limiter);
        this.synths.piano.volume.value = -4;

        // 底排：合成貝斯/大提琴 (Synth Bass) - 低音
        this.synths.bass = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "sawtooth" },
            envelope: { attack: 0.01, decay: 0.4, sustain: 0.25, release: 0.5 }
        }).connect(this.effects.limiter);
        this.synths.bass.volume.value = -3;

        // 言靈背景長音鋪底 Pad 合成器 (Kotodama Ambient Pad)
        this.synths.pad = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "fatcustom", partials: [0.8, 0.4, 0.2], spread: 30, count: 3 },
            envelope: { attack: 1.2, decay: 2.0, sustain: 0.8, release: 3.5 }
        }).connect(this.effects.reverb);
        this.synths.pad.volume.value = -10;

        this.isInitialized = true;
        console.log("Tone.js Audio Engine Ready!");
    }

    /**
     * 即時按下按鍵發聲
     * @param {string} code - event.code
     * @param {boolean} isShift - Shift鍵狀態
     */
    triggerKey(code, isShift = false) {
        if (!this.isInitialized) return null;
        const keyInfo = getNoteFromCode(code, isShift);
        if (!keyInfo) return null;

        const synth = this.synths[keyInfo.instrument];
        if (synth) {
            synth.triggerAttackRelease(keyInfo.playNote, "8n", undefined, 0.85);
        }
        return keyInfo;
    }

    /**
     * 動態環境底噪控制 (Procedural Ambient Generator)
     * 各關卡營造特定廢墟氛圍
     */
    startAmbient(stage) {
        if (!this.isInitialized) return;
        this.stopAmbient();
        this.currentStage = stage;

        if (stage === 1) {
            // 第一關：幽暗地下道 (微弱機械轟鳴 + 滴水聲)
            const noise = new Tone.Noise("brown");
            const filter = new Tone.Filter(90, "lowpass");
            noise.connect(filter);
            filter.toDestination();
            noise.volume.value = -24;
            noise.start();

            // 水滴合成器
            const dripSynth = new Tone.Synth({
                oscillator: { type: "sine" },
                envelope: { attack: 0.001, decay: 0.15, sustain: 0, release: 0.15 }
            }).connect(this.effects.reverb);
            dripSynth.volume.value = -14;

            this.ambient.dripInterval = setInterval(() => {
                if (Math.random() > 0.45) {
                    const dripNotes = ["C6", "G6", "A6", "C7"];
                    const randomNote = dripNotes[Math.floor(Math.random() * dripNotes.length)];
                    dripSynth.triggerAttackRelease(randomNote, "32n");
                }
            }, 1800);

            this.ambient.noise = noise;
            this.ambient.filter = filter;
            this.ambient.dripSynth = dripSynth;

        } else if (stage === 2) {
            // 第二關：發光水晶迴廊 (水晶摩擦低鳴 + 晶瑩頻譜光澤)
            const noise = new Tone.Noise("pink");
            const filter = new Tone.Filter({
                frequency: 1800,
                type: "bandpass",
                Q: 4.5
            });
            noise.connect(filter);
            filter.toDestination();
            noise.volume.value = -26;
            noise.start();

            // 水晶光澤微弱弦音
            const crystalDrone = new Tone.Synth({
                oscillator: { type: "sine" },
                envelope: { attack: 2.0, decay: 1.0, sustain: 1.0, release: 2.0 }
            }).connect(this.effects.reverb);
            crystalDrone.volume.value = -22;
            crystalDrone.triggerAttack("E6");

            this.ambient.noise = noise;
            this.ambient.filter = filter;
            this.ambient.drone = crystalDrone;

        } else if (stage === 3) {
            // 第三關：世界樹底下的終端機 (深層地底風聲 + 432Hz 靈魂微光低音)
            const noise = new Tone.Noise("pink");
            const filter = new Tone.Filter(240, "lowpass");
            noise.connect(filter);
            filter.toDestination();
            noise.volume.value = -25;
            noise.start();

            const etherDrone = new Tone.Synth({
                oscillator: { type: "triangle" },
                envelope: { attack: 3.0, decay: 1.0, sustain: 1.0, release: 3.0 }
            }).connect(this.effects.reverb);
            etherDrone.volume.value = -20;
            etherDrone.triggerAttack("A2"); // 沉穩基底音

            this.ambient.noise = noise;
            this.ambient.filter = filter;
            this.ambient.drone = etherDrone;

        } else {
            // 自由演奏模式：純淨空靈宇宙底噪
            const noise = new Tone.Noise("pink");
            const filter = new Tone.Filter(350, "lowpass");
            noise.connect(filter);
            filter.toDestination();
            noise.volume.value = -28;
            noise.start();

            this.ambient.noise = noise;
            this.ambient.filter = filter;
        }
    }

    stopAmbient() {
        if (this.ambient.noise) {
            this.ambient.noise.stop();
            this.ambient.noise.dispose();
            this.ambient.noise = null;
        }
        if (this.ambient.filter) {
            this.ambient.filter.dispose();
            this.ambient.filter = null;
        }
        if (this.ambient.drone) {
            this.ambient.drone.triggerRelease();
            setTimeout(() => {
                if (this.ambient.drone) {
                    this.ambient.drone.dispose();
                    this.ambient.drone = null;
                }
            }, 3000);
        }
        if (this.ambient.dripInterval) {
            clearInterval(this.ambient.dripInterval);
            this.ambient.dripInterval = null;
        }
        if (this.ambient.dripSynth) {
            this.ambient.dripSynth.dispose();
            this.ambient.dripSynth = null;
        }
    }

    /**
     * 言靈和弦與特效注入 (Kotodama Reward)
     * @param {object} analysis - LLM 回傳的語意分析成果
     */
    triggerKotodamaReward(analysis) {
        if (!this.isInitialized) return;

        // 調整深海殘響濕度
        const targetWet = analysis.reverb_level || 0.8;
        this.effects.reverb.wet.rampTo(targetWet, 1.2);

        // 播放情緒專屬鋪底 Pad 和弦
        if (analysis.pad_notes && analysis.pad_notes.length > 0) {
            this.synths.pad.triggerAttackRelease(analysis.pad_notes, "4m", undefined, 0.7);
        }

        // 若是正面情感，在上方疊加輕柔星芒琶音
        if (analysis.emotion === 'positive') {
            const sparkles = ["C6", "E6", "G6", "B6", "C7"];
            sparkles.forEach((n, idx) => {
                setTimeout(() => {
                    this.synths.glockenspiel.triggerAttackRelease(n, "16n", undefined, 0.6);
                }, idx * 160 + 300);
            });
        }
    }

    /**
     * 文字樂譜語法剖析器 (Syntax Parser)
     * 支援：
     * - 連續字元：單音
     * - 空白鍵：休止符 (rest)
     * - ( abc )：連音 / 琶音 (Arpeggio)
     * - [ abc ]：手動和弦 (Chord)
     * - 大寫 / Shift：升半音 (#)
     * 
     * @param {string} rawText - 玩家文字輸入
     * @param {Array} keyEvents - 伴隨的實體按鍵事件陣列 [{ code, char, isShift }]
     * @returns {Array} 剖析後的事件流
     */
    parseTextScore(rawText, keyEvents = []) {
        const tokens = [];
        let i = 0;
        let eventIdx = 0;

        // 建立字元索引對應鍵盤 code 的快取
        const charKeyMap = keyEvents.map(e => ({
            char: e.char,
            code: e.code,
            isShift: e.isShift
        }));

        while (i < rawText.length) {
            const ch = rawText[i];

            if (ch === ' ') {
                // 空白鍵：休止符
                tokens.push({ type: 'rest', duration: 0.25 });
                i++;
            } else if (ch === '(') {
                // 圓括號：琶音 (Arpeggio)
                let group = [];
                i++;
                while (i < rawText.length && rawText[i] !== ')') {
                    const subCh = rawText[i];
                    if (subCh !== ' ') {
                        const noteData = this._findNoteForChar(subCh, eventIdx, charKeyMap);
                        if (noteData) group.push(noteData);
                    }
                    i++;
                    eventIdx++;
                }
                if (i < rawText.length && rawText[i] === ')') i++; // 跳過 ')'
                if (group.length > 0) {
                    tokens.push({ type: 'arpeggio', notes: group });
                }
            } else if (ch === '[') {
                // 方括號：同時發聲和弦 (Chord)
                let group = [];
                i++;
                while (i < rawText.length && rawText[i] !== ']') {
                    const subCh = rawText[i];
                    if (subCh !== ' ') {
                        const noteData = this._findNoteForChar(subCh, eventIdx, charKeyMap);
                        if (noteData) group.push(noteData);
                    }
                    i++;
                    eventIdx++;
                }
                if (i < rawText.length && rawText[i] === ']') i++; // 跳過 ']'
                if (group.length > 0) {
                    tokens.push({ type: 'chord', notes: group });
                }
            } else {
                // 一般單音
                const noteData = this._findNoteForChar(ch, eventIdx, charKeyMap);
                if (noteData) {
                    tokens.push({ type: 'single', ...noteData, duration: 0.22 });
                }
                i++;
                eventIdx++;
            }
        }

        return tokens;
    }

    _findNoteForChar(char, targetIdx, charKeyMap) {
        // 優先從打字歷史取得精準的實體 code
        const matched = charKeyMap[targetIdx];
        let code = matched ? matched.code : null;
        let isShift = matched ? matched.isShift : (char !== char.toLowerCase());

        // 若無實體 code 快取 (例如貼上的文字)，以字元 ASCII 雜湊散列落至合法按鍵
        if (!code) {
            const validCodes = [
                'KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL',
                'KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP',
                'KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM'
            ];
            const codeIndex = Math.abs(char.charCodeAt(0)) % validCodes.length;
            code = validCodes[codeIndex];
        }

        const noteInfo = getNoteFromCode(code, isShift);
        if (!noteInfo) return null;
        return {
            char: char,
            code: code,
            playNote: noteInfo.playNote,
            instrument: noteInfo.instrument,
            row: noteInfo.row
        };
    }

    /**
     * 依節奏回放整首文字樂譜
     * @param {Array} tokens - 由 parseTextScore 產生的語法標元
     * @param {Function} onNotePlay - 每個音符發聲時的回呼 (更新前端按鍵閃爍)
     * @param {Function} onFinish - 播放完畢回呼
     */
    async playScore(tokens, onNotePlay = null, onFinish = null) {
        if (!this.isInitialized || !tokens.length) {
            if (onFinish) onFinish();
            return;
        }

        let currentTime = Tone.now() + 0.05;

        for (const token of tokens) {
            if (token.type === 'rest') {
                currentTime += token.duration;
            } else if (token.type === 'single') {
                const synth = this.synths[token.instrument];
                if (synth) {
                    synth.triggerAttackRelease(token.playNote, "8n", currentTime, 0.85);
                }
                if (onNotePlay) {
                    Tone.Draw.schedule(() => onNotePlay(token), currentTime);
                }
                currentTime += token.duration;
            } else if (token.type === 'chord') {
                // 和弦：同一時間點觸發括號內所有音符
                token.notes.forEach(noteData => {
                    const synth = this.synths[noteData.instrument];
                    if (synth) {
                        synth.triggerAttackRelease(noteData.playNote, "4n", currentTime, 0.75);
                    }
                });
                if (onNotePlay) {
                    Tone.Draw.schedule(() => onNotePlay(token), currentTime);
                }
                currentTime += 0.35; // 和弦給予更長延展時間
            } else if (token.type === 'arpeggio') {
                // 琶音：在極短時間內快速連續發聲 (如 60ms 階梯)
                const step = 0.07;
                token.notes.forEach((noteData, idx) => {
                    const noteTime = currentTime + idx * step;
                    const synth = this.synths[noteData.instrument];
                    if (synth) {
                        synth.triggerAttackRelease(noteData.playNote, "16n", noteTime, 0.8);
                    }
                    if (onNotePlay) {
                        Tone.Draw.schedule(() => onNotePlay({ ...noteData, type: 'single' }), noteTime);
                    }
                });
                currentTime += token.notes.length * step + 0.15;
            }
        }

        // 於音軌播放完畢時觸發結束回呼
        Tone.Draw.schedule(() => {
            if (onFinish) onFinish();
        }, currentTime + 0.3);
    }
}

export const audioManager = new AudioManager();
