import { useState, useEffect } from "react";
import { Sparkles, Star, Loader2, RefreshCw, AlertCircle, Quote } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CommentaryData } from "../types";

interface GeminiCommentaryProps {
  menuList: string[];
  date: string;
  schoolName: string;
  mealName: string;
}

const LOADING_PHRASES = [
  "영양사 선생님의 드랍더비트 강도 측정 중...",
  "급식실 이모님의 주걱 스냅 각도 연산 중...",
  "탄수화물과 단백질의 황금 시너지 연산 중...",
  "급식 대기줄에서 새치기할 확률 시뮬레이션 중...",
  "우주 최강의 맛 꿀조합을 도출하는 중...",
  "반찬 조기 품절각 예상 시나리오 짜는 중..."
];

export default function GeminiCommentary({ menuList, date, schoolName, mealName }: GeminiCommentaryProps) {
  const [commentary, setCommentary] = useState<CommentaryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingPhraseIdx, setLoadingPhraseIdx] = useState(0);

  // Interval for changing loading phrases to keep the user engaged
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingPhraseIdx((prev) => (prev + 1) % LOADING_PHRASES.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const generateCommentary = async () => {
    if (!menuList || menuList.length === 0) return;

    setIsLoading(true);
    setError(null);
    setLoadingPhraseIdx(0);

    try {
      const response = await fetch("/api/meal/commentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          menuList,
          date,
          schoolName,
          mealName
        })
      });

      if (!response.ok) {
        throw new Error("한줄평을 생성하는 중 오류가 발생했습니다.");
      }

      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }

      setCommentary(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "한줄평 생성을 실패했습니다. 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  // Generate automatically when the menu list changes
  useEffect(() => {
    if (menuList && menuList.length > 0) {
      generateCommentary();
    } else {
      setCommentary(null);
    }
  }, [menuList, date, mealName]);

  // Vibe tag color mapper
  const getVibeStyles = (vibe: string) => {
    return "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-none shadow-sm";
  };

  return (
    <div className="glass-card rounded-[32px] sm:rounded-[40px] bubble-shadow p-6 sm:p-8 flex flex-col justify-between h-full relative overflow-hidden border-t-4 border-orange-500" id="gemini-commentary-panel">
      {/* Absolute top glow decor */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 bg-orange-100 rounded-2xl text-orange-600 border border-orange-200/30">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-800">AI 급식 한줄평 ✨</h3>
            <p className="text-[10px] sm:text-xs text-slate-500 font-medium">Gemini가 조합과 영양을 유머러스하게 해설해 줍니다</p>
          </div>
        </div>

        {commentary && !isLoading && (
          <button
            onClick={generateCommentary}
            className="p-2 bg-slate-100 hover:bg-orange-50 text-slate-500 hover:text-orange-600 border border-slate-200 hover:border-orange-200 rounded-xl transition-all"
            title="새로운 평론 생성"
            id="regenerate-commentary-button"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col justify-center min-h-[220px]">
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center text-center gap-4 py-8"
            >
              <div className="relative">
                <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
                <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-amber-500 animate-bounce" />
              </div>
              <div className="space-y-1.5">
                <p className="text-sm font-black text-orange-600">식감 가상 시뮬레이션 작동 중</p>
                <p className="text-xs text-slate-500 font-bold animate-pulse">{LOADING_PHRASES[loadingPhraseIdx]}</p>
              </div>
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center text-center gap-3 py-6 text-red-500"
            >
              <AlertCircle className="w-10 h-10" />
              <div className="space-y-1">
                <p className="text-sm font-bold">리뷰를 가져올 수 없습니다</p>
                <p className="text-xs text-slate-400">{error}</p>
              </div>
              <button
                onClick={generateCommentary}
                className="mt-2 px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-xl text-xs transition-all shadow"
              >
                다시 시도
              </button>
            </motion.div>
          ) : commentary ? (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-5 py-2"
            >
              {/* Badge & Stars */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className={`px-3 py-1.5 text-xs font-black rounded-xl border uppercase tracking-wider ${getVibeStyles(commentary.vibe)}`}>
                  #{commentary.vibe}
                </span>

                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < commentary.starRating
                          ? "text-amber-400 fill-amber-400"
                          : "text-slate-200 fill-slate-200"
                      }`}
                    />
                  ))}
                  <span className="text-xs font-black text-orange-600 ml-1">({commentary.starRating}/5)</span>
                </div>
              </div>

              {/* Commentary Quote */}
              <div className="relative bg-orange-50/40 rounded-2xl p-5 border-2 border-orange-100/40">
                <Quote className="absolute -top-3.5 -left-1.5 w-8 h-8 text-orange-200 opacity-60 transform rotate-180" />
                <p className="text-base leading-relaxed text-slate-800 font-extrabold pl-4 italic">
                  "{commentary.commentary}"
                </p>
              </div>

              {/* Best synergy combo */}
              {commentary.bestCombination && (
                <div className="bg-amber-100/40 border border-amber-200/50 p-3.5 rounded-2xl flex items-center justify-between">
                  <div className="text-xs shrink-0 font-extrabold text-orange-700">💡 이 식단의 최고 꿀조합</div>
                  <div className="text-xs font-black text-slate-800 text-right truncate pl-2">
                    {commentary.bestCombination}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-10 flex flex-col items-center gap-3 text-slate-400"
            >
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-2xl border border-slate-100 shadow-inner">
                👀
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-600">오늘의 급식을 한줄평할 준비 완료!</p>
                <p className="text-xs text-slate-500 mt-1 max-w-[240px] mx-auto">왼쪽 메뉴판에서 식단이 표기되면 Gemini가 즉시 영양사와 대화를 시작합니다.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer warning */}
      <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-400">
        <span className="font-semibold">* 재미와 입맛 돋우기용 한줄평입니다!</span>
        <span className="font-bold">Gemini 3.5 Flash</span>
      </div>
    </div>
  );
}
