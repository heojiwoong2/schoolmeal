import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Calendar, School as SchoolIcon, RotateCcw, ChevronLeft, ChevronRight, HelpCircle, GraduationCap } from "lucide-react";
import { School, Meal } from "./types";
import SchoolSearch from "./components/SchoolSearch";
import MealDisplay from "./components/MealDisplay";
import GeminiCommentary from "./components/GeminiCommentary";

// Helper function to format Date object to YYYYMMDD
const formatToYYYYMMDD = (date: Date): string => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
};

// Helper function to format Date to beautiful Korean string (e.g. "7월 17일 (금)")
const formatToKoreanDate = (date: Date): string => {
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const mm = date.getMonth() + 1;
  const dd = date.getDate();
  const day = days[date.getDay()];
  return `${mm}월 ${dd}일 (${day})`;
};

// Helper to get 7 days starting from a base date
const getWeeklyDays = (baseDate: Date): Date[] => {
  const days: Date[] = [];
  // Start from 3 days ago to 3 days ahead to center the selected date
  for (let i = -3; i <= 3; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    days.push(d);
  }
  return days;
};

export default function App() {
  const [selectedSchool, setSelectedSchool] = useState<School | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [meals, setMeals] = useState<Meal[]>([]);
  const [selectedMealCode, setSelectedMealCode] = useState<string>("2"); // Defaults to Lunch (중식)
  const [isLoadingMeals, setIsLoadingMeals] = useState(false);
  const [mealFetchError, setMealFetchError] = useState<string | null>(null);

  // Load school from localStorage on mount
  useEffect(() => {
    const savedSchool = localStorage.getItem("saved_school");
    if (savedSchool) {
      try {
        setSelectedSchool(JSON.parse(savedSchool));
      } catch (e) {
        console.error("Failed to parse saved school", e);
      }
    }
  }, []);

  // Fetch meals when selectedSchool or selectedDate changes
  useEffect(() => {
    if (!selectedSchool) return;

    const fetchMeals = async () => {
      setIsLoadingMeals(true);
      setMealFetchError(null);
      const dateStr = formatToYYYYMMDD(selectedDate);

      try {
        const response = await fetch(
          `/api/school/meal?officeCode=${selectedSchool.officeCode}&schoolCode=${selectedSchool.schoolCode}&date=${dateStr}`
        );
        if (!response.ok) {
          throw new Error("급식 정보를 가져오지 못했습니다.");
        }
        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }
        setMeals(data.meals || []);
      } catch (err: any) {
        console.error(err);
        setMealFetchError(err.message || "급식 정보 조회에 실패했습니다.");
        setMeals([]);
      } finally {
        setIsLoadingMeals(false);
      }
    };

    fetchMeals();
  }, [selectedSchool, selectedDate]);

  const handleSelectSchool = (school: School) => {
    setSelectedSchool(school);
    localStorage.setItem("saved_school", JSON.stringify(school));
  };

  const handleResetSchool = () => {
    setSelectedSchool(null);
    localStorage.removeItem("saved_school");
    setMeals([]);
  };

  const navigateDays = (amount: number) => {
    const nextDate = new Date(selectedDate);
    nextDate.setDate(selectedDate.getDate() + amount);
    setSelectedDate(nextDate);
  };

  const handleDateInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      setSelectedDate(new Date(e.target.value));
    }
  };

  const weeklyDays = getWeeklyDays(selectedDate);

  // Get current active meal dishes for Gemini input
  const activeMeal = meals.find((m) => m.mealCode === selectedMealCode) || meals[0];
  const activeMenuList = activeMeal ? activeMeal.dishes : [];

  return (
    <div className="min-h-screen vibrant-gradient text-slate-800 flex flex-col font-sans relative overflow-x-hidden" id="app-root">
      {/* Top Header */}
      <header className="backdrop-blur-md bg-white/40 border-b border-white/25 sticky top-0 z-10 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl drop-shadow-md animate-pulse">🍽️</span>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none mb-1">나이스 급식 X Gemini</h1>
              <p className="text-[10px] sm:text-xs text-slate-700 font-extrabold uppercase tracking-wider opacity-85">스마트 AI 식단 평론기</p>
            </div>
          </div>

          {selectedSchool && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2 bg-white/95 border-2 border-orange-100 pl-4 pr-3 py-2 rounded-2xl text-xs sm:text-sm shadow-sm"
            >
              <div className="flex items-center gap-1.5 font-extrabold text-slate-800">
                <SchoolIcon className="w-4 h-4 text-orange-500" />
                <span className="truncate max-w-[120px] sm:max-w-[180px]">{selectedSchool.schoolName}</span>
              </div>
              <button
                onClick={handleResetSchool}
                className="p-1.5 hover:bg-orange-50 hover:text-orange-600 rounded-xl text-slate-400 transition-all ml-1 border border-transparent hover:border-orange-100"
                title="학교 변경"
                id="change-school-button"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          {!selectedSchool ? (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <SchoolSearch onSelectSchool={handleSelectSchool} />
            </motion.div>
          ) : (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
              className="space-y-6"
            >
              {/* Controller Block (Date picker, Weekly day bar) */}
              <div className="glass-card rounded-[32px] sm:rounded-[40px] bubble-shadow p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  {/* Big Date Display & Selector */}
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => navigateDays(-1)}
                      className="p-3 bg-white hover:bg-orange-50 border-2 border-slate-100 hover:border-orange-200 rounded-2xl transition-all shadow-sm active:scale-95"
                      title="이전 날짜"
                    >
                      <ChevronLeft className="w-5 h-5 text-orange-500 font-extrabold" />
                    </button>
                    
                    <div className="text-center sm:text-left min-w-[140px]">
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-none mb-1.5 tracking-tight">
                        {formatToKoreanDate(selectedDate)}
                      </h2>
                      <p className="text-xs font-bold text-slate-500">원하시는 날짜를 선택해 보세요</p>
                    </div>

                    <button
                      onClick={() => navigateDays(1)}
                      className="p-3 bg-white hover:bg-orange-50 border-2 border-slate-100 hover:border-orange-200 rounded-2xl transition-all shadow-sm active:scale-95"
                      title="다음 날짜"
                    >
                      <ChevronRight className="w-5 h-5 text-orange-500 font-extrabold" />
                    </button>
                  </div>

                  {/* Direct Calendar Picker */}
                  <div className="flex items-center gap-3 self-start sm:self-auto">
                    <label 
                      htmlFor="direct-date-picker" 
                      className="text-xs sm:text-sm font-extrabold text-slate-600 flex items-center gap-1.5 cursor-pointer hover:text-orange-500 transition-colors"
                    >
                      <Calendar className="w-5 h-5 text-orange-500" />
                      <span>날짜 지정하기:</span>
                    </label>
                    <input
                      type="date"
                      id="direct-date-picker"
                      value={selectedDate.toISOString().split("T")[0]}
                      onChange={handleDateInput}
                      className="text-xs sm:text-sm font-extrabold px-3 py-2 border-2 border-orange-100 bg-white rounded-xl text-slate-700 focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500 transition-all shadow-sm"
                    />
                  </div>
                </div>

                {/* Horizontal Weekly Day Bar */}
                <div className="grid grid-cols-7 gap-1.5 sm:gap-3 pt-3 border-t-2 border-orange-100/40">
                  {weeklyDays.map((day, idx) => {
                    const isToday = formatToYYYYMMDD(day) === formatToYYYYMMDD(new Date());
                    const isSelected = formatToYYYYMMDD(day) === formatToYYYYMMDD(selectedDate);
                    const dayLabels = ["일", "월", "화", "수", "목", "금", "토"];
                    const isWeekend = day.getDay() === 0 || day.getDay() === 6;

                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedDate(day)}
                        className={`flex flex-col items-center py-3.5 px-1 rounded-2xl transition-all text-center group ${
                          isSelected
                            ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md scale-105 font-bold"
                            : isToday
                            ? "bg-orange-100/60 border-2 border-orange-200 text-orange-800 font-extrabold"
                            : "bg-white/50 hover:bg-white border-2 border-transparent hover:border-orange-200/50 text-slate-600"
                        }`}
                      >
                        <span className={`text-[10px] sm:text-xs font-black ${
                          isSelected 
                            ? "text-white/85" 
                            : isWeekend 
                            ? "text-red-500" 
                            : "text-slate-500 group-hover:text-slate-800"
                        }`}>
                          {dayLabels[day.getDay()]}
                        </span>
                        <span className="text-base sm:text-lg font-black mt-1 leading-none">
                          {day.getDate()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Panels layout (Meal left, Gemini Commentary right) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {/* Left: School meals */}
                <div className="flex flex-col h-full">
                  {isLoadingMeals ? (
                    <div className="glass-card rounded-[32px] sm:rounded-[40px] bubble-shadow p-8 text-center py-24 flex flex-col items-center justify-center gap-4 flex-1">
                      <div className="w-14 h-14 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
                      <p className="text-base font-black text-slate-800">식단 정보를 수집하는 중...</p>
                      <p className="text-xs text-slate-500 font-semibold max-w-xs leading-relaxed">나이스 공공 API에서 오늘의 급식 상세 스캔본을 다운로드하고 있습니다.</p>
                    </div>
                  ) : mealFetchError ? (
                    <div className="glass-card rounded-[32px] sm:rounded-[40px] bubble-shadow p-8 text-center py-24 flex flex-col items-center justify-center gap-4 flex-1 text-red-500 border-2 border-red-100">
                      <span className="text-4xl">⚠️</span>
                      <p className="text-base font-black text-slate-800">{mealFetchError}</p>
                      <button
                        onClick={() => setSelectedDate(new Date(selectedDate))}
                        className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 font-extrabold text-white rounded-xl text-xs transition-all shadow"
                      >
                        급식 다시 불러오기
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 h-full">
                      <MealDisplay
                        meals={meals}
                        selectedMealCode={selectedMealCode}
                        onSelectMealCode={setSelectedMealCode}
                      />
                    </div>
                  )}
                </div>

                {/* Right: Gemini witty commentary */}
                <div className="h-full">
                  <GeminiCommentary
                    menuList={activeMenuList}
                    date={formatToYYYYMMDD(selectedDate)}
                    schoolName={selectedSchool.schoolName}
                    mealName={activeMeal ? activeMeal.mealName : "급식"}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Outer Footer */}
      <footer className="py-8 text-center text-xs text-white/90 border-t border-white/15 bg-slate-900/10 backdrop-blur-sm mt-12 shrink-0">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 font-semibold">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-white animate-bounce" />
            <span className="drop-shadow-sm">대한민국 전국 학교 급식 스마트 실시간 조회 서비스</span>
          </div>
          <p className="opacity-80 drop-shadow-sm">© 2026 급식 한줄평. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}
