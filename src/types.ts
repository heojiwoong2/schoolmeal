export interface School {
  officeCode: string;
  officeName: string;
  schoolCode: string;
  schoolName: string;
  schoolLocation: string;
}

export interface Meal {
  mealCode: string; // "1": 조식, "2": 중식, "3": 석식
  mealName: string;
  dishes: string[];
  rawDishes: string;
  calories: string;
  nutrition: string[];
  origins: string[];
}

export interface CommentaryData {
  commentary: string;
  vibe: string;
  starRating: number;
  bestCombination: string;
}
