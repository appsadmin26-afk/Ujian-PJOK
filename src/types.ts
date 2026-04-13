export type Tingkat = 'VII' | 'VIII' | 'IX';
export type QuestionType = 'PG' | 'BS' | 'Cocok';
export type Difficulty = 'Mudah' | 'Sedang' | 'Sulit';

export interface Question {
  id: string;
  tingkat: Tingkat;
  paket: string;
  kesulitan: Difficulty;
  kategori: string;
  type: QuestionType;
  question: string;
  image_url?: string;
  options?: string[]; // For PG
  correct_answer: string;
  explanation?: string;
}

export interface Student {
  id?: string;
  nisn: string; // ID Login
  name: string;
  tingkat: Tingkat;
  kelas: string;
}

export interface ExamSettings {
  exam_title: string;
  exam_subtitle: string;
  logo_url?: string;
  questions_per_packet: number;
  duration: number;
  exam_date: string;
  kkm_vii: number;
  kkm_viii: number;
  kkm_ix: number;
  bobot_nilai: number;
}

export interface ExamProgress {
  id?: string;
  student_name: string;
  tingkat: Tingkat;
  kelas: string;
  packet: string;
  status: 'sedang_mengerjakan' | 'selesai';
  answers: Record<string, string>; // questionId -> answer
  doubts: string[]; // list of questionIds marked as doubt
  last_question_index: number;
  time_left: number;
  warning_count: number;
  last_updated: any;
}

export interface ExamResult {
  id?: string;
  student_name: string;
  tingkat: Tingkat;
  kelas: string;
  score: number;
  correct_count: number;
  total_questions: number;
  packet: string;
  submitted_at: any;
  answers: Record<string, string>;
  status: 'Lulus' | 'Tidak Lulus';
}
