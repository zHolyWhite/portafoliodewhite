export interface Skill {
  name: string;
  percent: number;
}

export const skills: Skill[] = [
  { name: "Learning", percent: 100 },
  { name: "Modding", percent: 75 },
  { name: "Sleep", percent: 200 },
];

export const skillsQuote = "I love learning!!";

export const BAR_SLOTS = 16;
export const BAR_MAX_VISIBLE = 22;
