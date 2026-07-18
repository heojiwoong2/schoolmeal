import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY is not defined. Gemini features will be limited.");
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// 1. NEIS API: Search for schools
app.get("/api/school/search", async (req, res) => {
  try {
    const { keyword } = req.query;
    if (!keyword || typeof keyword !== "string") {
      res.status(400).json({ error: "검색어를 입력해 주세요." });
      return;
    }

    const url = `https://open.neis.go.kr/hub/schoolInfo?Type=json&pIndex=1&pSize=20&SCHUL_NM=${encodeURIComponent(keyword)}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`NEIS API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Check NEIS response structure
    if (!data.schoolInfo) {
      // If there's an error message or empty result
      const head = data.RESULT;
      if (head && head.CODE !== "INFO-0000") {
        res.json({ schools: [] });
        return;
      }
      res.json({ schools: [] });
      return;
    }

    const schools = data.schoolInfo[1].row.map((school: any) => ({
      officeCode: school.ATPT_OFCDC_SC_CODE,
      officeName: school.ATPT_OFCDC_SC_NM,
      schoolCode: school.SD_SCHUL_CODE,
      schoolName: school.SCHUL_NM,
      schoolLocation: school.ORG_RDNMA
    }));

    res.json({ schools });
  } catch (error: any) {
    console.error("School search failed:", error);
    res.status(500).json({ error: "학교 검색 중 오류가 발생했습니다.", details: error.message });
  }
});

// 2. NEIS API: Get meals
app.get("/api/school/meal", async (req, res) => {
  try {
    const { officeCode, schoolCode, date } = req.query;
    if (!officeCode || !schoolCode || !date) {
      res.status(400).json({ error: "필수 파라미터가 누락되었습니다. (officeCode, schoolCode, date)" });
      return;
    }

    const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${date}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`NEIS API error: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.mealServiceDietInfo) {
      res.json({ meals: [] });
      return;
    }

    const rawMeals = data.mealServiceDietInfo[1].row;
    const meals = rawMeals.map((meal: any) => {
      // Clean up dish names: NEIS dishes usually contain codes/allergies in parentheses (e.g., "쌀밥(5)" or "김치찌개(5.6.9)")
      // Clean those up for a nicer user experience, but preserve original if needed
      const rawDDISH = meal.DDISH_NM || "";
      const dishes = rawDDISH
        .split("<br/>")
        .map((dish: string) => {
          const cleanName = dish.replace(/\([0-9.]+\)/g, "").trim();
          return cleanName;
        })
        .filter((dish: string) => dish.length > 0);

      return {
        mealCode: meal.MMEAL_SC_CODE, // 1: 조식, 2: 중식, 3: 석식
        mealName: meal.MMEAL_SC_NM,
        dishes,
        rawDishes: rawDDISH,
        calories: meal.CAL_INFO,
        nutrition: meal.NTR_INFO ? meal.NTR_INFO.split("<br/>").filter(Boolean) : [],
        origins: meal.ORPLC_INFO ? meal.ORPLC_INFO.split("<br/>").filter(Boolean) : []
      };
    });

    res.json({ meals });
  } catch (error: any) {
    console.error("Meal fetch failed:", error);
    res.status(500).json({ error: "급식 데이터를 가져오는 중 오류가 발생했습니다.", details: error.message });
  }
});

// 3. Gemini API: Generate witty one-line commentary
app.post("/api/meal/commentary", async (req, res) => {
  try {
    const { menuList, date, schoolName, mealName } = req.body;
    if (!menuList || !Array.isArray(menuList) || menuList.length === 0) {
      res.status(400).json({ error: "메뉴 목록이 비어 있거나 올바르지 않습니다." });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Return a fallback witty commentary if API key is missing, so the app still functions
      res.json({
        commentary: "앗! 영양사 선생님의 히든 레시피가 너무 환상적이라 AI가 감탄하여 말을 잃었습니다! (Gemini API 키를 등록해 주세요)",
        vibe: "비밀스러운 맛의 마법",
        starRating: 5,
        bestCombination: `${menuList[0] || "메인 메뉴"} + 김치`
      });
      return;
    }

    const menuString = menuList.join(", ");
    const formattedDate = date ? `${date.substring(0, 4)}년 ${date.substring(4, 6)}월 ${date.substring(6, 8)}일` : "오늘";
    const prompt = `너는 대한민국 학교 급식에 진심인 초중고등학생들의 급식 맛 평가단 대표이자, 아주 유머러스하고 트렌디한 급식 평론가야.
학교: ${schoolName || "학교"}
날짜: ${formattedDate}
급식 구분: ${mealName || "급식"}
제공된 메뉴 목록: ${menuString}

위 메뉴들의 맛 시너지와 조합을 기가 막히게 분석해서, 요즘 학생들이 공감할 수 있는 쾌활하고 센스 넘치는 '재미있는 급식 한줄평'을 작성해줘.
예를 들면:
- "오늘은 탄수화물 대축제 날! 떡볶이에 튀김 조합은 오후 수업을 견디게 해주는 유일한 생명줄입니다."
- "갈비찜에 흰쌀밥? 이건 무조건 두 번 식판 채워야 하는 급식실 조기 품절 각입니다!"
- "닭갈비와 김가루밥의 만남, 영양사 선생님의 드랍더비트는 오늘도 완벽했습니다."

반드시 다음 JSON 형식에 정확히 맞춰서 응답해 줘:
{
  "commentary": "요즘 급식 유행어와 드립을 섞은, 유쾌하고 센스 넘치는 한줄평 (60자 내외 한국어)",
  "vibe": "이 급식의 전체적인 분위기를 3~6글자로 나타낸 위트 있는 명칭 (예: 탄수화물파티, 고기수혈의날, 꿀조합대폭발, 3그릇쌉가능)",
  "starRating": 1에서 5까지의 숫자 (메뉴 시너지에 따른 주관적인 별점 점수)",
  "bestCombination": "메뉴 중 가장 잘 어울리는 환상의 꿀조합 두 개 선택 (예: 돼지갈비찜 + 배추김치)"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            commentary: { type: Type.STRING, description: "Witty and humorous one-line review about the school meal" },
            vibe: { type: Type.STRING, description: "Humorous 3-6 character tag representing the vibe of the meal" },
            starRating: { type: Type.INTEGER, description: " Humorous subjective rating out of 5" },
            bestCombination: { type: Type.STRING, description: "The best combination of 2 items in the menu" }
          },
          required: ["commentary", "vibe", "starRating", "bestCombination"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response from Gemini API");
    }

    const cleanJson = JSON.parse(resultText.trim());
    res.json(cleanJson);
  } catch (error: any) {
    console.error("Gemini commentary generation failed:", error);
    res.status(500).json({ error: "메뉴 분석 및 한줄평 생성 중 오류가 발생했습니다.", details: error.message });
  }
});

// Serve frontend assets in production/development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Express + Vite backend running on http://localhost:${PORT}`);
  });
}

startServer();
