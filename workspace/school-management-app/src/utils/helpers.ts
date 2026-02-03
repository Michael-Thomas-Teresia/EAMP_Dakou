// 学籍ID生成工具函数
export const generateStudentId = (classNo: string, sequence: number): string => {
  // 班级号 (5位) + 顺序号 (3位，补零)
  const paddedClass = classNo.toString().padStart(5, '0');
  const paddedSeq = sequence.toString().padStart(3, '0');
  return `${paddedClass}${paddedSeq}`;
};

// 生成班级中的下一个学籍ID
export const getNextStudentId = (classNo: string, existingStudents: string[]): string => {
  const classPrefix = classNo.toString().padStart(5, '0');
  // 过滤出该班级的所有学籍ID
  const classStudents = existingStudents.filter(id => id.startsWith(classPrefix));
  
  // 提取顺序号部分
  const sequences = classStudents.map(id => parseInt(id.slice(5), 10));
  const maxSeq = sequences.length > 0 ? Math.max(...sequences) : 0;
  
  return generateStudentId(classNo, maxSeq + 1);
};

// 验证班级号格式 (5位数字)
export const validateClassNo = (classNo: string): boolean => {
  return /^\d{5}$/.test(classNo);
};

// 验证学籍ID格式 (8位数字)
export const validateStudentId = (studentId: string): boolean => {
  return /^\d{8}$/.test(studentId);
};

// 验证日期格式 (年/月/日)
export const validateDateFormat = (date: string): boolean => {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
};

// 计算班级排名
export const calculateRank = (
  score: number,
  classScores: number[]
): string => {
  const sortedScores = [...classScores].sort((a, b) => b - a);
  const rank = sortedScores.indexOf(score) + 1;
  const total = classScores.length;
  return `${rank}/${total}`;
};
