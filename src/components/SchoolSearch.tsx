import React, { useState } from "react";
import { Search, MapPin, School as SchoolIcon, Loader2, Compass } from "lucide-react";
import { motion } from "motion/react";
import { School } from "../types";

interface SchoolSearchProps {
  onSelectSchool: (school: School) => void;
}

const POPULAR_SCHOOLS = [
  { officeCode: "T10", officeName: "제주특별자치도교육청", schoolCode: "9290055", schoolName: "제주제일고등학교", schoolLocation: "제주특별자치도 제주시 1100로 3213" },
  { officeCode: "B10", officeName: "서울특별시교육청", schoolCode: "7010057", schoolName: "서울과학고등학교", schoolLocation: "서울특별시 종로구 혜화로 63" },
  { officeCode: "J10", officeName: "경기도교육청", schoolCode: "7530053", schoolName: "경기고등학교", schoolLocation: "서울특별시 강남구 영동대로 643" },
  { officeCode: "C10", officeName: "부산광역시교육청", schoolCode: "7150054", schoolName: "부산고등학교", schoolLocation: "부산광역시 동구 초량로 41" }
];

export default function SchoolSearch({ onSelectSchool }: SchoolSearchProps) {
  const [keyword, setKeyword] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!keyword.trim()) {
      setError("학교 이름을 입력해 주세요.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const response = await fetch(`/api/school/search?keyword=${encodeURIComponent(keyword)}`);
      if (!response.ok) {
        throw new Error("학교 검색 중 서버 오류가 발생했습니다.");
      }
      const data = await response.json();
      if (data.error) {
        throw new Error(data.error);
      }
      setSchools(data.schools || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "검색 결과를 불러오는 데 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8" id="school-search-container">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-8"
      >
        <div className="inline-flex items-center justify-center p-4 bg-white rounded-2xl mb-4 border-2 border-white shadow-lg animate-bounce">
          <SchoolIcon className="w-10 h-10 text-orange-500" />
        </div>
        <h1 className="text-4xl font-black text-white tracking-tight mb-2 drop-shadow-md">급식 한줄평 🍽️</h1>
        <p className="text-white/90 text-base font-medium drop-shadow">학교를 검색하고 AI가 들려주는 오늘의 유쾌한 한줄평을 감상해 보세요!</p>
      </motion.div>

      {/* Search Bar Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="glass-card rounded-[32px] sm:rounded-[40px] bubble-shadow p-6 sm:p-8 mb-6"
      >
        <form onSubmit={handleSearch} className="relative flex items-center mb-6">
          <div className="relative w-full">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="학교명을 입력하세요 (예: 제주제일고)"
              className="w-full pl-12 pr-28 py-4 bg-white/80 border-2 border-orange-100 rounded-2xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-orange-200 focus:border-orange-500 transition-all text-sm font-semibold"
              id="school-search-input"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-orange-400" />
            <button
              type="submit"
              disabled={isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2.5 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 active:scale-95 disabled:from-slate-300 disabled:to-slate-400 disabled:scale-100 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1.5 shadow-md"
              id="school-search-button"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                "학교 검색"
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="text-red-600 text-xs font-semibold bg-red-50 border-2 border-red-100 rounded-2xl p-4 mb-5 flex items-center gap-2 shadow-sm">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Popular / Demo Schools */}
        {!hasSearched && (
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-600 mb-4 uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              <span>자주 찾는 학교 추천</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {POPULAR_SCHOOLS.map((school, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectSchool(school)}
                  className="flex flex-col items-start p-4 bg-white hover:bg-orange-50/60 border-2 border-slate-100 hover:border-orange-300 rounded-2xl transition-all text-left shadow-sm hover:shadow group"
                >
                  <span className="text-xs font-bold text-orange-500 mb-0.5 group-hover:text-orange-600">{school.officeName}</span>
                  <span className="text-base font-extrabold text-slate-800 group-hover:text-orange-700">{school.schoolName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results List */}
        {hasSearched && (
          <div className="mt-4">
            <h2 className="text-xs font-extrabold text-slate-500 mb-3 uppercase tracking-wider">검색 결과 ({schools.length}건)</h2>
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
                <p className="text-sm font-semibold text-slate-600">학교 정보를 검색하고 있습니다...</p>
              </div>
            ) : schools.length > 0 ? (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {schools.map((school) => (
                  <button
                    key={school.schoolCode}
                    onClick={() => onSelectSchool(school)}
                    className="w-full flex items-start gap-4 p-4 hover:bg-orange-50/60 hover:border-orange-300/80 border-2 border-slate-100 rounded-2xl transition-all text-left bg-white shadow-sm"
                  >
                    <div className="p-2.5 bg-orange-100 rounded-xl text-orange-600 mt-0.5 shrink-0">
                      <SchoolIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-slate-800 truncate mb-1">{school.schoolName}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span className="truncate font-medium">{school.schoolLocation}</span>
                      </div>
                      <span className="inline-block mt-2 px-2.5 py-0.5 bg-slate-100 rounded-lg text-[10px] text-slate-600 font-bold">
                        {school.officeName}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500 bg-white/50 rounded-2xl border-2 border-dashed border-slate-200">
                <p className="text-sm font-bold mb-1 text-slate-700">검색 결과가 없습니다.</p>
                <p className="text-xs text-slate-500">정확한 학교명(예: 제주제일고등학교)으로 입력해 주세요.</p>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
