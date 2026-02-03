import * as XLSX from 'xlsx';
import { Student, Score, ImportValidationResult } from '../types';

// 导入学籍Excel文件
export const importStudentExcel = (file: File): Promise<ImportValidationResult> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        
        const errors: string[] = [];
        const validData: Student[] = [];
        
        // 检查列数
        if (jsonData.length < 2) {
          resolve({ isValid: false, errors: ['文件是空的或只有标题行'] });
          return;
        }
        
        const header = jsonData[0];
        if (header.length < 4) {
          errors.push('Excel列数不足，需要4列：姓名、圣名、教区、班级');
        }
        
        // 验证数据行
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          const [name, saintName, diocese, classNo] = row;
          
          if (!name || typeof name !== 'string') {
            errors.push(`第${i + 1}行：姓名不能为空`);
            continue;
          }
          
          if (!saintName || typeof saintName !== 'string') {
            errors.push(`第${i + 1}行：圣名不能为空`);
            continue;
          }
          
          if (!diocese || typeof diocese !== 'string') {
            errors.push(`第${i + 1}行：教区不能为空`);
            continue;
          }
          
          const classStr = String(classNo || '');
          if (!/^\d{5}$/.test(classStr)) {
            errors.push(`第${i + 1}行：班级必须是5位数字`);
            continue;
          }
          
          validData.push({
            name: name.trim(),
            saintName: saintName.trim(),
            diocese: diocese.trim(),
            classNo: classStr,
            studentId: '', // 将由系统生成
          });
        }
        
        if (errors.length > 0) {
          resolve({ isValid: false, errors, data: validData });
        } else {
          resolve({ isValid: true, errors: [], data: validData });
        }
      } catch (error) {
        resolve({ isValid: false, errors: ['文件解析失败，请确保文件格式正确'] });
      }
    };
    
    reader.onerror = () => {
      resolve({ isValid: false, errors: ['文件读取失败'] });
    };
    
    reader.readAsBinaryString(file);
  });
};

// 导入成绩Excel文件
export const importScoreExcel = (file: File, existingStudents: Student[]): Promise<ImportValidationResult> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        
        const errors: string[] = [];
        const validData: Score[] = [];
        
        // 检查列数
        if (jsonData.length < 2) {
          resolve({ isValid: false, errors: ['文件是空的或只有标题行'] });
          return;
        }
        
        // 创建学籍ID到学生的映射
        const studentMap = new Map(existingStudents.map(s => [s.studentId, s]));
        const studentNames = new Map(existingStudents.map(s => [s.studentId, s.name]));
        
        // 验证数据行
        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          const [studentId, name, subject, score, examDate] = row;
          
          const studentIdStr = String(studentId || '');
          
          // 验证学籍ID
          if (!/^\d{8}$/.test(studentIdStr)) {
            errors.push(`第${i + 1}行：学籍ID必须是8位数字`);
            continue;
          }
          
          // 验证学籍ID是否存在
          if (!studentMap.has(studentIdStr)) {
            errors.push(`第${i + 1}行：学籍ID ${studentIdStr} 不存在于学籍档案中`);
            continue;
          }
          
          // 验证姓名是否匹配
          const expectedName = studentNames.get(studentIdStr);
          if (String(name || '').trim() !== expectedName) {
            errors.push(`第${i + 1}行：姓名与学籍ID不匹配，应为 ${expectedName}`);
            continue;
          }
          
          if (!subject || typeof subject !== 'string') {
            errors.push(`第${i + 1}行：考试科目不能为空`);
            continue;
          }
          
          const scoreNum = parseFloat(score);
          if (isNaN(scoreNum)) {
            errors.push(`第${i + 1}行：考试成绩必须是数字`);
            continue;
          }
          
          const dateStr = String(examDate || '');
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            errors.push(`第${i + 1}行：考试日期格式应为 年/月/日`);
            continue;
          }
          
          validData.push({
            studentId: studentIdStr,
            name: expectedName!,
            subject: subject.trim(),
            score: scoreNum,
            examDate: dateStr,
          });
        }
        
        if (errors.length > 0) {
          resolve({ isValid: false, errors, data: validData });
        } else {
          resolve({ isValid: true, errors: [], data: validData });
        }
      } catch (error) {
        resolve({ isValid: false, errors: ['文件解析失败，请确保文件格式正确'] });
      }
    };
    
    reader.onerror = () => {
      resolve({ isValid: false, errors: ['文件读取失败'] });
    };
    
    reader.readAsBinaryString(file);
  });
};

// 导出CSV文件
export const exportToCSV = (data: any[], filename: string) => {
  if (data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(header => {
      const value = row[header];
      // 处理包含逗号的字段
      if (typeof value === 'string' && value.includes(',')) {
        return `"${value}"`;
      }
      return value;
    }).join(','))
  ].join('\n');
  
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
