import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, Apple, Globe2, ChevronDown, ChevronUp, Clock, HelpCircle, Utensils } from "lucide-react";
import { Meal } from "../types";

interface MealDisplayProps {
  meals: Meal[];
  selectedMealCode: string;
  onSelectMealCode: (code: string) => void;
}

export default function MealDisplay({ meals, selectedMealCode, onSelectMealCode }: MealDisplayProps) {
  const [showDetails, setShowDetails] = useState(false);

  // If there are meals and the currently selected code is not in the list, auto-select the first available
  useEffect(() => {
    if (meals.length > 0) {
      const codes = meals.map(m => m.mealCode);
      if (!codes.includes(selectedMealCode)) {
        // Try to pick Lunch (2) first, otherwise first available
        const hasLunch = codes.includes("2");
        if (hasLunch) {
          onSelectMealCode("2");
        } else {
          onSelectMealCode(meals[0].mealCode);
        }
      }
    }
  }, [meals, selectedMealCode, onSelectMealCode]);

  if (meals.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-8 shadow-md text-center py-16 flex flex-col items-center justify-center gap-4" id="meal-display-empty">
        <div className="w-16 h-16 bg-gray-50 border border-gray-100 rounded-2xl flex items-center justify-center text-3xl">
          😴
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-800 mb-1">오늘은 급식 정보가 없어요!</h3>
          <p className="text-gray-500 text-xs max-w-xs mx-auto">
            주말, 공휴일 혹은 방학 기간이거나 학교 측에서 등록한 식단표가 없을 수 있습니다. 다른 날짜를 선택해 보세요!
          </p>
        </div>
      </div>
    );
  }

  // Find currently selected meal or fallback
  const currentMeal = meals.find(m => m.mealCode === selectedMealCode) || meals[0];

  return (
    <div className="glass-card rounded-[32px] sm:rounded-[40px] bubble-shadow p-6 sm:p-8 flex flex-col h-full" id="meal-display-panel">
      {/* Tabs */}
      <div className="flex bg-slate-100/60 p-1.5 rounded-2xl border border-slate-200/40 mb-6">
        {["1", "2", "3"].map((code) => {
          const mealName = code === "1" ? "조식 🌅" : code === "2" ? "중식 ☀️" : "석식 🌙";
          const mealExists = meals.some(m => m.mealCode === code);
          const isSelected = selectedMealCode === code;

          return (
            <button
              key={code}
              disabled={!mealExists}
              onClick={() => onSelectMealCode(code)}
              className={`flex-1 py-3 text-xs sm:text-sm font-extrabold rounded-xl transition-all ${
                isSelected
                  ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md scale-[1.03]"
                  : mealExists
                  ? "text-slate-700 hover:bg-white/60 active:scale-95"
                  : "text-slate-300 cursor-not-allowed opacity-40"
              }`}
            >
              {mealName}
            </button>
          );
        })}
      </div>

      {/* Main Meal Info */}
      <div className="flex-1 flex flex-col justify-between">
        <div>
          {/* Calorie Card */}
          <div className="flex items-center justify-between bg-orange-50 border-2 border-orange-100 p-4 rounded-2xl mb-5">
            <div className="flex items-center gap-2 text-sm text-orange-700 font-extrabold">
              <Utensils className="w-5 h-5 text-orange-500" />
              <span>{currentMeal.mealName} 정석 식단표</span>
            </div>
            {currentMeal.calories && (
              <div className="flex items-center gap-1 text-xs bg-orange-500 text-white px-3 py-1 rounded-full font-black shadow-sm">
                <Flame className="w-3.5 h-3.5 animate-pulse fill-white" />
                <span>{currentMeal.calories}</span>
              </div>
            )}
          </div>

          {/* Dishes List */}
          <div className="space-y-3 mb-6" id="meal-dishes-list">
            {currentMeal.dishes.map((dish, index) => {
              // Highlight item if it's generally a main/delicious dish (meat, cheese, fish, etc.)
              const isMainDish = /고기|갈비|까스|카츠|치킨|돈육|닭|오리|불고기|찌개|스파게티|피자|햄버그|스테이크|소고기/i.test(dish);
              
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                    isMainDish 
                      ? "bg-white border-2 border-orange-200 shadow-sm hover:scale-[1.01]" 
                      : "bg-slate-50/80 hover:bg-white border-slate-100 hover:border-orange-100"
                  }`}
                >
                  <div className={`menu-item-dot shrink-0 ${isMainDish ? "animate-pulse ring-4 ring-orange-100" : ""}`} />
                  <span className={`text-base font-extrabold ${isMainDish ? "text-orange-600 font-black" : "text-slate-700"}`}>
                    {dish}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Nutritional & Origin details */}
        <div className="border-t border-slate-200/60 pt-4 mt-auto">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full flex items-center justify-between text-xs font-extrabold text-slate-500 hover:text-slate-700 transition-all py-1.5"
          >
            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" />
              영양성분 및 원산지 정보
            </span>
            {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          <AnimatePresence>
            {showDetails && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden mt-3 space-y-4"
              >
                {/* Nutrition info */}
                {currentMeal.nutrition && currentMeal.nutrition.length > 0 && (
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs font-black text-slate-600 mb-2.5">
                      <Apple className="w-4 h-4 text-emerald-500" />
                      <span>주요 영양소</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {currentMeal.nutrition.map((nut, index) => (
                        <span key={index} className="text-[10px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-slate-600 font-bold">
                          {nut}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Origin info */}
                {currentMeal.origins && currentMeal.origins.length > 0 && (
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs font-black text-slate-600 mb-2.5">
                      <Globe2 className="w-4 h-4 text-blue-500" />
                      <span>원산지 표시</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {currentMeal.origins.map((orig, index) => (
                        <span key={index} className="text-[10px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-slate-600 font-bold">
                          {orig}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
