// 学生类型定义
export interface Student {
  studentId: string;      // 学籍ID (8位: 5位班级号 + 3位顺序号)
  name: string;           // 姓名
  saintName: string;      // 圣名
  diocese: string;        // 教区
  classNo: string;        // 班级 (5位数字)
}

// 成绩类型定义
export interface Score {
  studentId: string;      // 学籍ID
  name: string;           // 姓名
  subject: string;        // 考试科目
  score: number;          // 考试成绩
  examDate: string;       // 考试日期 (年/月/日)
}

// 成绩单数据类型
export interface ReportCardData {
  student: Student;
  scores: Array<Score & { rank: string }>;  // 成绩及排名
  dateRange: string;     // 考试时间段
}

// Excel导入验证结果
export interface ImportValidationResult {
  isValid: boolean;
  errors: string[];
  data?: any[];
}

// 班级选项类型
export interface ClassOption {
  value: string;
  label: string;
}
