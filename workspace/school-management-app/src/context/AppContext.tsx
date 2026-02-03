import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { Student, Score, ReportCardData } from '../types';
import { getNextStudentId, calculateRank } from '../utils/helpers';
import { initialStudents, initialScores } from '../data/initialData';

// LocalStorage 键名
const STORAGE_KEYS = {
  STUDENTS: 'school_management_students',
  SCORES: 'school_management_scores'
};

// 从 LocalStorage 加载数据
const loadFromStorage = <T,>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error loading ${key} from localStorage:`, error);
    return defaultValue;
  }
};

// 保存数据到 LocalStorage
const saveToStorage = <T,>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving ${key} to localStorage:`, error);
  }
};

interface AppContextType {
  // 学籍管理
  students: Student[];
  addStudent: (student: Omit<Student, 'studentId'>) => void;
  addStudentsBatch: (studentList: Omit<Student, 'studentId'>[]) => void;
  updateStudent: (studentId: string, data: Partial<Student>) => void;
  deleteStudent: (studentId: string) => void;
  deleteStudentsBatch: (studentIds: string[]) => void;
  getStudentsByClass: (classNo: string) => Student[];
  getAllClasses: () => string[];
  
  // 成绩管理
  scores: Score[];
  addScore: (score: Omit<Score, 'name'>) => void;
  addScoresBatch: (scoreList: Omit<Score, 'name'>[]) => void;
  updateScore: (index: number, data: Partial<Score>) => void;
  deleteScore: (index: number) => void;
  deleteScoresBatch: (indices: number[]) => void;
  getScoresByStudentId: (studentId: string) => Score[];
  
  // 成绩单生成
  generateReportCard: (studentId: string, startDate: string, endDate: string) => ReportCardData | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // 从 LocalStorage 加载数据，如果没有则使用初始数据
  const [students, setStudents] = useState<Student[]>(() => 
    loadFromStorage<Student[]>(STORAGE_KEYS.STUDENTS, initialStudents)
  );
  const [scores, setScores] = useState<Score[]>(() => 
    loadFromStorage<Score[]>(STORAGE_KEYS.SCORES, initialScores)
  );

  // 当 students 变化时自动保存到 LocalStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.STUDENTS, students);
  }, [students]);

  // 当 scores 变化时自动保存到 LocalStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.SCORES, scores);
  }, [scores]);
  
  // 添加单个学生
  const addStudent = useCallback((student: Omit<Student, 'studentId'>) => {
    const studentId = getNextStudentId(student.classNo, students.map(s => s.studentId));
    const newStudent: Student = { ...student, studentId };
    setStudents(prev => [...prev, newStudent]);
  }, [students]);
  
  // 批量添加学生
  const addStudentsBatch = useCallback((studentList: Omit<Student, 'studentId'>[]) => {
    let currentStudents = [...students];
    const newStudents: Student[] = [];
    
    // 按班级分组
    const groupedByClass = studentList.reduce((acc, student) => {
      if (!acc[student.classNo]) acc[student.classNo] = [];
      acc[student.classNo].push(student);
      return acc;
    }, {} as Record<string, Omit<Student, 'studentId'>[]>);
    
    // 为每个班级生成学籍ID
    Object.entries(groupedByClass).forEach(([classNo, classStudents]) => {
      classStudents.forEach(student => {
        const studentId = getNextStudentId(classNo, currentStudents.map(s => s.studentId));
        newStudents.push({ ...student, studentId });
        currentStudents.push({ ...student, studentId });
      });
    });
    
    setStudents(prev => [...prev, ...newStudents]);
  }, [students]);
  
  // 更新学生信息
  const updateStudent = useCallback((studentId: string, data: Partial<Student>) => {
    setStudents(prev => prev.map(s => 
      s.studentId === studentId ? { ...s, ...data } : s
    ));
  }, []);
  
  // 删除学生
  const deleteStudent = useCallback((studentId: string) => {
    setStudents(prev => prev.filter(s => s.studentId !== studentId));
    // 同时删除该学生的成绩
    setScores(prev => prev.filter(s => s.studentId !== studentId));
  }, []);

  // 批量删除学生
  const deleteStudentsBatch = useCallback((studentIds: string[]) => {
    setStudents(prev => prev.filter(s => !studentIds.includes(s.studentId)));
    // 同时删除这些学生的成绩
    setScores(prev => prev.filter(s => !studentIds.includes(s.studentId)));
  }, []);
  
  // 获取班级学生
  const getStudentsByClass = useCallback((classNo: string) => {
    return students.filter(s => s.classNo === classNo);
  }, [students]);
  
  // 获取所有班级
  const getAllClasses = useCallback(() => {
    const classes = new Set(students.map(s => s.classNo));
    return Array.from(classes).sort();
  }, [students]);
  
  // 添加单个成绩
  const addScore = useCallback((score: Omit<Score, 'name'>) => {
    const student = students.find(s => s.studentId === score.studentId);
    if (!student) return;
    
    // 查重：检查是否存在学籍ID、考试科目、考试日期三者均相同的成绩
    const exists = scores.some(s => 
      s.studentId === score.studentId &&
      s.subject === score.subject &&
      s.examDate === score.examDate
    );
    
    if (exists) {
      alert('该学生在此科目和日期已存在成绩记录，不能重复录入');
      return;
    }
    
    const newScore: Score = { ...score, name: student.name };
    setScores(prev => [...prev, newScore]);
  }, [students, scores]);
  
  // 批量添加成绩
  const addScoresBatch = useCallback((scoreList: Omit<Score, 'name'>[]) => {
    const newScores: Score[] = [];
    const studentMap = new Map(students.map(s => [s.studentId, s.name]));
    
    scoreList.forEach(score => {
      const name = studentMap.get(score.studentId);
      if (name) {
        // 查重：检查是否存在学籍ID、考试科目、考试日期三者均相同的成绩
        const exists = scores.some(s => 
          s.studentId === score.studentId &&
          s.subject === score.subject &&
          s.examDate === score.examDate
        );
        
        // 同时检查本次批量导入中是否有重复
        const duplicateInBatch = newScores.some(s => 
          s.studentId === score.studentId &&
          s.subject === score.subject &&
          s.examDate === score.examDate
        );
        
        if (!exists && !duplicateInBatch) {
          newScores.push({ ...score, name });
        }
      }
    });
    
    setScores(prev => [...prev, ...newScores]);
  }, [students, scores]);
  
  // 更新成绩
  const updateScore = useCallback((index: number, data: Partial<Score>) => {
    setScores(prev => prev.map((s, i) => 
      i === index ? { ...s, ...data } : s
    ));
  }, []);
  
  // 删除成绩
  const deleteScore = useCallback((index: number) => {
    setScores(prev => prev.filter((_, i) => i !== index));
  }, []);

  // 批量删除成绩
  const deleteScoresBatch = useCallback((indices: number[]) => {
    setScores(prev => prev.filter((_, i) => !indices.includes(i)));
  }, []);
  
  // 获取学生成绩
  const getScoresByStudentId = useCallback((studentId: string) => {
    return scores.filter(s => s.studentId === studentId);
  }, [scores]);
  
  // 生成成绩单
  const generateReportCard = useCallback((studentId: string, startDate: string, endDate: string) => {
    const student = students.find(s => s.studentId === studentId);
    if (!student) return null;
    
    // 筛选日期范围内的成绩
    const filteredScores = scores.filter(s => 
      s.studentId === studentId &&
      s.examDate >= startDate &&
      s.examDate <= endDate
    );
    
    // 获取该班级的所有学生（用于计算班级总人数）
    const classStudents = students.filter(s => s.classNo === student.classNo);
    const classTotalStudents = classStudents.length;
    
    // 计算每个科目的班级排名
    const scoresWithRank = filteredScores.map(score => {
      // 获取该班级在指定日期范围内该科目的所有成绩
      const classScores = scores
        .filter(s => 
          s.subject === score.subject &&
          s.examDate >= startDate &&
          s.examDate <= endDate &&
          students.find(st => st.studentId === s.studentId)?.classNo === student.classNo
        )
        .map(s => s.score);
      
      const rank = calculateRank(score.score, classScores);
      
      // 修改排名格式：a/n，其中n为班级总人数
      const rankNumber = parseInt(rank.split('/')[0]);
      const formattedRank = `${rankNumber}/${classTotalStudents}`;
      
      return { ...score, rank: formattedRank };
    });
    
    return {
      student,
      scores: scoresWithRank,
      dateRange: `${startDate} 至 ${endDate}`
    };
  }, [students, scores]);
  
  return (
    <AppContext.Provider value={{
      students,
      addStudent,
      addStudentsBatch,
      updateStudent,
      deleteStudent,
      deleteStudentsBatch,
      getStudentsByClass,
      getAllClasses,
      scores,
      addScore,
      addScoresBatch,
      updateScore,
      deleteScore,
      deleteScoresBatch,
      getScoresByStudentId,
      generateReportCard,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
