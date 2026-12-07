"""
Resonance (Resonance: Absolute Scale Escape)
後端服務：FastAPI + LLM 語意言靈分析器 (Gemini / OpenAI / 本地智能多國語意備用引擎)
"""

import os
import re
import json
from typing import Optional, List
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from dotenv import load_dotenv

env_path = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(env_path)

app = FastAPI(title="Resonance Game API", version="1.0.0")

# 允許跨來源請求 (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API 請求與回應資料結構
class AnalyzeRequest(BaseModel):
    text: str
    stage: int = 3
    language_hint: Optional[str] = "auto"

class AnalyzeResponse(BaseModel):
    is_valid_sentence: bool
    emotion: str  # "positive" | "negative" | "humor" | "gibberish"
    score: int    # 0 - 100
    chord_type: str # "Maj7" | "Dim7" | "Sus4" | "Dominant9" | "Neutral"
    pad_notes: List[str]
    reverb_level: float
    title: str
    critique: str
    system_override_msg: str
    ending_type: str # "bloom" | "shatter" | "easter_egg" | "retry"
    engine_used: str # "gemini" | "openai" | "local_heuristic"

PROMPT_SYSTEM = """
你是一款名為《Resonance：絕對音階脫出》的沉浸式實驗性文字音樂解謎遊戲的核心 AI「世界樹終端機」。
玩家正在世界樹枯萎的白花面前，輸入一段話試圖以其靈魂的重量喚醒終端機。

請分析玩家輸入的文字（支援全球任何語言，如中文、韓文、法文、日文、英文等）：
1. 判定是否為具有語義的真正句子（若只是隨意敲擊鍵盤如 "asdfjkl"、"qwerty"、"11111" 則視為 gibberish）。
2. 分析其深層情緒色彩：
   - "positive" (正面、溫柔、愛、希望、唯美、感恩、堅定、釋懷)
   - "negative" (絕望、哀傷、虛無、痛苦、毀滅、孤寂、黑化)
   - "humor" (無厘頭、諧音梗、搞笑彩蛋、調侃、打破第四面牆、食物/KFC、科技宅密碼如 'admin', '123456')
   - "gibberish" (無意義亂碼、字數過少無情緒、單純亂敲)
3. 根據情緒決定音樂和弦與特效：
   - positive: chord_type="Maj7", pad_notes=["C3","G3","B3","E4"], reverb=0.85, ending_type="bloom"
   - negative: chord_type="Dim7", pad_notes=["C3","Eb3","Gb3","A3"], reverb=0.95, ending_type="shatter"
   - humor: chord_type="Dominant9", pad_notes=["C3","E3","Bb3","D4"], reverb=0.6, ending_type="easter_egg"
   - gibberish: chord_type="Neutral", pad_notes=[], reverb=0.3, ending_type="retry"

請務必只回傳純 JSON，不要任何 Markdown 標記，格式如下：
{
  "is_valid_sentence": true,
  "emotion": "positive",
  "score": 95,
  "chord_type": "Maj7",
  "pad_notes": ["C3", "G3", "B3", "E4"],
  "reverb_level": 0.85,
  "title": "破曉之詠",
  "critique": "語句中寄託著無悔的溫柔，月之淚受共鳴而再次綻放純白光輝。",
  "system_override_msg": "> 系統覆寫：偵測到純粹靈魂波長，注入 Maj7 療癒和弦與深海共鳴...",
  "ending_type": "bloom"
}
"""

def local_semantic_analyzer(text: str) -> AnalyzeResponse:
    """高品質本地多國語意備用分析器，在沒有 API Key 時確保遊戲體驗完全正常"""
    clean_text = text.strip()
    if len(clean_text) < 2:
        return AnalyzeResponse(
            is_valid_sentence=False,
            emotion="gibberish",
            score=10,
            chord_type="Neutral",
            pad_notes=[],
            reverb_level=0.3,
            title="微弱雜訊",
            critique="輸入字數過於單薄，無法在世界樹終端機激起任何頻率反應。",
            system_override_msg="> 系統警告：音頻信號微弱，無法辨識靈魂共振...",
            ending_type="retry",
            engine_used="local_heuristic"
        )
    
    # 亂碼特徵檢查 (鍵盤隨機連打)
    gibberish_patterns = [
        r'^[asdfghjklqwertyuiopzxcvbnm]+$',
        r'^[0-9]+$',
        r'^[!@#$%^&*()_+=\-\[\]{};:\'",.<>/?]+$'
    ]
    is_random = any(re.match(p, clean_text.lower()) for p in gibberish_patterns) and len(clean_text) > 4
    # 重複字母判定 (如 aaaaaa, 11111)
    if len(set(clean_text)) <= 2 and len(clean_text) > 3:
        is_random = True

    if is_random:
        return AnalyzeResponse(
            is_valid_sentence=False,
            emotion="gibberish",
            score=20,
            chord_type="Neutral",
            pad_notes=[],
            reverb_level=0.3,
            title="失真亂碼",
            critique="鍵盤機械位置的單調連續撞擊，缺乏情感神經元激發。",
            system_override_msg="> 系統警報：偵測到機械性噪訊，拒絕覆寫權限...",
            ending_type="retry",
            engine_used="local_heuristic"
        )

    lower_text = clean_text.lower()

    # 幽默/彩蛋詞庫 (跨語言)
    humor_keywords = [
        "蛋撻", "肯德基", "麥當勞", "kfc", "mcdonald", "pizza", "123456", "admin", "password", "密碼",
        "hello world", "404", "bug", "我帥", "好吃", "笑死", "草", "草生", "lol", "lmao",
        "funny", "joke", "meme", "cat", "dog", "咕嚕靈波", "雞排", "珍珠奶茶", "boba"
    ]

    # 正面情感詞庫 (中文、英文、韓文、法文、日文等)
    positive_keywords = [
        "愛", "光", "溫暖", "希望", "願", "守護", "安息", "永遠", "相信", "美麗", "綻放", "重生", "微笑", "星星",
        "love", "light", "warm", "hope", "peace", "forever", "believe", "beautiful", "bloom", "star", "gentle", "heart",
        "사랑", "빛", "희망", "영원", "평화", "따뜻", "아름",
        "amour", "lumière", "espoir", "paix", "étoile", "beauté", "je t'aime", "vie",
        "amore", "luce", "speranza", "bello", "stella",
        "愛してる", "ひかり", "希望", "優しい", "美しい", "未来", "心"
    ]

    # 負面情感詞庫
    negative_keywords = [
        "死", "絕望", "毀滅", "黑暗", "虛無", "痛苦", "孤獨", "破碎", "恨", "毫無意義", "消失", "結束", "眼淚", "悲傷",
        "death", "despair", "destroy", "dark", "void", "pain", "alone", "shatter", "hate", "meaningless", "tear", "sorrow", "abyss",
        "죽음", "절망", "어둠", "고통", "혼자", "끝", "눈물",
        "mort", "désespoir", "sombre", "néant", "douleur", "seul", "fin",
        "morte", "dolore", "buio", "fine",
        "絶望", "終わり", "死", "闇", "孤独", "痛み", "滅び"
    ]

    pos_count = sum(1 for w in positive_keywords if w in lower_text or w in clean_text)
    neg_count = sum(1 for w in negative_keywords if w in lower_text or w in clean_text)
    humor_count = sum(1 for w in humor_keywords if w in lower_text or w in clean_text)

    if humor_count > 0:
        return AnalyzeResponse(
            is_valid_sentence=True,
            emotion="humor",
            score=88,
            chord_type="Dominant9",
            pad_notes=["C3", "E3", "Bb3", "D4"],
            reverb_level=0.6,
            title="幽默彩蛋・靈魂駭客",
            critique=f"終端機在廢墟中讀取到了幽默的波長「{clean_text}」，嚴肅的世界樹迴路短暫被歡愉覆寫！",
            system_override_msg="> 系統覆寫：偵測到非標準波長！解鎖隱藏彩蛋和弦 Dominant9...",
            ending_type="easter_egg",
            engine_used="local_heuristic"
        )
    elif neg_count > pos_count:
        return AnalyzeResponse(
            is_valid_sentence=True,
            emotion="negative",
            score=92,
            chord_type="Dim7",
            pad_notes=["C3", "Eb3", "Gb3", "A3"],
            reverb_level=0.95,
            title="深淵之嘆・寂滅碎裂",
            critique=f"「{clean_text}」—— 終端機記錄下了你深沉的痛楚與虛無，月之淚承受不住悲痛而碎裂化為星芒。",
            system_override_msg="> 系統覆寫：偵測到深淵絕望共鳴，注入 Dim7 減七和弦與無盡殘響...",
            ending_type="shatter",
            engine_used="local_heuristic"
        )
    elif pos_count > 0 or len(clean_text) >= 4:
        # 有正面詞或長句真話預設為希望之詠
        return AnalyzeResponse(
            is_valid_sentence=True,
            emotion="positive",
            score=96,
            chord_type="Maj7",
            pad_notes=["C3", "G3", "B3", "E4"],
            reverb_level=0.85,
            title="破曉之詠・白花共鳴",
            critique=f"「{clean_text}」—— 言語中蘊藏著純粹的靈魂溫度，枯萎的世界樹感受到了溫暖，奇蹟般綻放出純白光芒。",
            system_override_msg="> 系統覆寫：偵測到溫柔情緒，注入 Maj7 療癒和弦與深海共鳴...",
            ending_type="bloom",
            engine_used="local_heuristic"
        )
    else:
        return AnalyzeResponse(
            is_valid_sentence=True,
            emotion="positive",
            score=75,
            chord_type="Maj7",
            pad_notes=["C3", "G3", "B3", "E4"],
            reverb_level=0.8,
            title="低語之光",
            critique=f"簡單的字句「{clean_text}」引發了終端機微弱的漣漪。",
            system_override_msg="> 系統覆寫：偵測到微弱共鳴，注入和聲補足波形...",
            ending_type="bloom",
            engine_used="local_heuristic"
        )

def call_gemini_api(text: str, api_key: str) -> Optional[AnalyzeResponse]:
    try:
        from google import genai
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=f"{PROMPT_SYSTEM}\n\n玩家輸入的文字是：\n\"{text}\"",
        )
        raw_text = response.text.strip()
        # 清除可能包裹的 markdown ```json ... ```
        clean_json = re.sub(r'^```json\s*', '', raw_text)
        clean_json = re.sub(r'\s*```$', '', clean_json).strip()
        data = json.loads(clean_json)
        data["engine_used"] = "gemini"
        return AnalyzeResponse(**data)
    except Exception as e:
        print(f"[Gemini API Error, fallback to local]: {e}")
        return None

def call_openai_api(text: str, api_key: str) -> Optional[AnalyzeResponse]:
    try:
        from openai import OpenAI
        client = OpenAI(api_key=api_key)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": PROMPT_SYSTEM},
                {"role": "user", "content": f"玩家輸入的文字是：\n\"{text}\""}
            ],
            temperature=0.7,
            response_format={"type": "json_object"}
        )
        content = response.choices[0].message.content
        data = json.loads(content)
        data["engine_used"] = "openai"
        return AnalyzeResponse(**data)
    except Exception as e:
        print(f"[OpenAI API Error, fallback to local]: {e}")
        return None

@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_sentence(req: AnalyzeRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    # 1. 優先嘗試 Gemini API
    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        result = call_gemini_api(text, gemini_key)
        if result:
            return result

    # 2. 其次嘗試 OpenAI API
    openai_key = os.getenv("OPENAI_API_KEY")
    if openai_key:
        result = call_openai_api(text, openai_key)
        if result:
            return result

    # 3. 若未設定 Key 或 API 調用失敗，啟動高品質本地語意解析
    return local_semantic_analyzer(text)

@app.get("/api/health")
async def health():
    return {
        "status": "online",
        "has_gemini": bool(os.getenv("GEMINI_API_KEY")),
        "has_openai": bool(os.getenv("OPENAI_API_KEY"))
    }

# 將前端目錄作為靜態檔案服務 (支援直接單一服務執行)
frontend_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")
if os.path.exists(frontend_dir):
    app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    print(f"啟動《Resonance：絕對音階脫出》伺服器：http://localhost:{port}")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
