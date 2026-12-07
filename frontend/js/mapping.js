/**
 * Resonance: 絕對音階脫出
 * 模組：硬體空間映射 (Spatial Mapping) & 音高轉換邏輯
 * 
 * 核心準則：
 * 1. 無論使用者輸入法語系為何，以實體鍵盤代碼 (event.code) 決定手指落下的物理位置與音高。
 * 2. 採用 C 大調五聲音階 (C, D, E, G, A) 遞增排列，保證任意敲擊皆和諧無刺耳音。
 * 3. Shift / 大寫自動升半音 (#)。
 */

// 實體按鍵至音階的硬體映射字典
export const KEY_MAP = {
    // === 數字排 (Digit1~Equal)：極高音 (Octave 6-8) / 音色：鐵琴/音樂盒 (Glockenspiel) ===
    'Digit1': { note: 'C6', sharp: 'C#6', row: 'number', label: '1', instrument: 'glockenspiel' },
    'Digit2': { note: 'D6', sharp: 'D#6', row: 'number', label: '2', instrument: 'glockenspiel' },
    'Digit3': { note: 'E6', sharp: 'F6',  row: 'number', label: '3', instrument: 'glockenspiel' },
    'Digit4': { note: 'G6', sharp: 'G#6', row: 'number', label: '4', instrument: 'glockenspiel' },
    'Digit5': { note: 'A6', sharp: 'A#6', row: 'number', label: '5', instrument: 'glockenspiel' },
    'Digit6': { note: 'C7', sharp: 'C#7', row: 'number', label: '6', instrument: 'glockenspiel' },
    'Digit7': { note: 'D7', sharp: 'D#7', row: 'number', label: '7', instrument: 'glockenspiel' },
    'Digit8': { note: 'E7', sharp: 'F7',  row: 'number', label: '8', instrument: 'glockenspiel' },
    'Digit9': { note: 'G7', sharp: 'G#7', row: 'number', label: '9', instrument: 'glockenspiel' },
    'Digit0': { note: 'A7', sharp: 'A#7', row: 'number', label: '0', instrument: 'glockenspiel' },
    'Minus':  { note: 'C8', sharp: 'C#8', row: 'number', label: '-', instrument: 'glockenspiel' },
    'Equal':  { note: 'D8', sharp: 'D#8', row: 'number', label: '=', instrument: 'glockenspiel' },

    // === 頂排 (KeyQ~BracketRight)：高音 (Octave 5-7) / 音色：弦樂/主奏 (Strings) ===
    'KeyQ': { note: 'C5', sharp: 'C#5', row: 'top', label: 'Q', instrument: 'strings' },
    'KeyW': { note: 'D5', sharp: 'D#5', row: 'top', label: 'W', instrument: 'strings' },
    'KeyE': { note: 'E5', sharp: 'F5',  row: 'top', label: 'E', instrument: 'strings' },
    'KeyR': { note: 'G5', sharp: 'G#5', row: 'top', label: 'R', instrument: 'strings' },
    'KeyT': { note: 'A5', sharp: 'A#5', row: 'top', label: 'T', instrument: 'strings' },
    'KeyY': { note: 'C6', sharp: 'C#6', row: 'top', label: 'Y', instrument: 'strings' },
    'KeyU': { note: 'D6', sharp: 'D#6', row: 'top', label: 'U', instrument: 'strings' },
    'KeyI': { note: 'E6', sharp: 'F6',  row: 'top', label: 'I', instrument: 'strings' },
    'KeyO': { note: 'G6', sharp: 'G#6', row: 'top', label: 'O', instrument: 'strings' },
    'KeyP': { note: 'A6', sharp: 'A#6', row: 'top', label: 'P', instrument: 'strings' },
    'BracketLeft':  { note: 'C7', sharp: 'C#7', row: 'top', label: '[', instrument: 'strings' },
    'BracketRight': { note: 'D7', sharp: 'D#7', row: 'top', label: ']', instrument: 'strings' },

    // === 中排 (KeyA~Quote)：中音 (Octave 4-6) / 音色：鋼琴/木吉他 (Piano) ===
    'KeyA': { note: 'C4', sharp: 'C#4', row: 'home', label: 'A', instrument: 'piano' },
    'KeyS': { note: 'D4', sharp: 'D#4', row: 'home', label: 'S', instrument: 'piano' },
    'KeyD': { note: 'E4', sharp: 'F4',  row: 'home', label: 'D', instrument: 'piano' },
    'KeyF': { note: 'G4', sharp: 'G#4', row: 'home', label: 'F', instrument: 'piano' },
    'KeyG': { note: 'A4', sharp: 'A#4', row: 'home', label: 'G', instrument: 'piano' },
    'KeyH': { note: 'C5', sharp: 'C#5', row: 'home', label: 'H', instrument: 'piano' },
    'KeyJ': { note: 'D5', sharp: 'D#5', row: 'home', label: 'J', instrument: 'piano' },
    'KeyK': { note: 'E5', sharp: 'F5',  row: 'home', label: 'K', instrument: 'piano' },
    'KeyL': { note: 'G5', sharp: 'G#5', row: 'home', label: 'L', instrument: 'piano' },
    'Semicolon': { note: 'A5', sharp: 'A#5', row: 'home', label: ';', instrument: 'piano' },
    'Quote':     { note: 'C6', sharp: 'C#6', row: 'home', label: "'", instrument: 'piano' },

    // === 底排 (KeyZ~Slash)：低音 (Octave 2-3) / 音色：合成貝斯/大提琴 (Synth Bass) ===
    'KeyZ': { note: 'C2', sharp: 'C#2', row: 'bottom', label: 'Z', instrument: 'bass' },
    'KeyX': { note: 'D2', sharp: 'D#2', row: 'bottom', label: 'X', instrument: 'bass' },
    'KeyC': { note: 'E2', sharp: 'F2',  row: 'bottom', label: 'C', instrument: 'bass' },
    'KeyV': { note: 'G2', sharp: 'G#2', row: 'bottom', label: 'V', instrument: 'bass' },
    'KeyB': { note: 'A2', sharp: 'A#2', row: 'bottom', label: 'B', instrument: 'bass' },
    'KeyN': { note: 'C3', sharp: 'C#3', row: 'bottom', label: 'N', instrument: 'bass' },
    'KeyM': { note: 'D3', sharp: 'D#3', row: 'bottom', label: 'M', instrument: 'bass' },
    'Comma':  { note: 'E3', sharp: 'F3',  row: 'bottom', label: ',', instrument: 'bass' },
    'Period': { note: 'G3', sharp: 'G#3', row: 'bottom', label: '.', instrument: 'bass' },
    'Slash':  { note: 'A3', sharp: 'A#3', row: 'bottom', label: '/', instrument: 'bass' }
};

/**
 * 根據實體按鍵 code 與 Shift 狀態取得對應音符與樂器資訊
 * @param {string} code - KeyboardEvent.code (例如 'KeyQ', 'Digit3')
 * @param {boolean} isShift - 是否按下 Shift 或大寫
 * @returns {object|null}
 */
export function getNoteFromCode(code, isShift = false) {
    const keyInfo = KEY_MAP[code];
    if (!keyInfo) return null;
    return {
        ...keyInfo,
        playNote: isShift ? keyInfo.sharp : keyInfo.note,
        isShift: isShift
    };
}

/**
 * 鍵盤排列結構 (用於前端虛擬鍵盤渲染與按鍵高亮特效)
 */
export const KEYBOARD_LAYOUT = [
    ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'],
    ['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight'],
    ['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon','Quote'],
    ['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma','Period','Slash']
];
