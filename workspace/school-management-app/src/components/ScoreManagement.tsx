import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Upload, Download, Search, Edit, Trash2, Save, User, Users } from 'lucide-react';
import { importScoreExcel, exportToCSV } from '../utils/excelUtils';
import { validateStudentId, validateDateFormat } from '../utils/helpers';
import { Score } from '../types';

type ScoreInputMode = 'single' | 'class' | 'import';

export const ScoreManagement = () => {
  const { students, scores, addScore, addScoresBatch, updateScore, deleteScore, deleteScoresBatch, getStudentsByClass, getAllClasses } = useApp();
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [inputMode, setInputMode] = useState<ScoreInputMode>('single');
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingScore, setEditingScore] = useState<{ index: number; score: Score } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [filterSubject, setFilterSubject] = useState<string>('all');
  const [filterDateStart, setFilterDateStart] = useState<string>('');
  const [filterDateEnd, setFilterDateEnd] = useState<string>('');
  
  // 单人录入状态
  const [singleInput, setSingleInput] = useState({
    studentId: '',
    subject: '',
    score: '',
    examDate: '',
  });
  
  // 班级录入状态
  const [classInput, setClassInput] = useState({
    classNo: '',
    subject: '',
    examDate: '',
  });
  const [classScores, setClassScores] = useState<Record<string, string>>({});
  
  // 导入状态
  const [importPreview, setImportPreview] = useState<any[] | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  
  const classes = getAllClasses();
  const subjects = Array.from(new Set(scores.map(s => s.subject)));
  
  // 获取选中学生信息
  const selectedStudent = students.find(s => s.studentId === singleInput.studentId);
  
  // 班级录入时的学生列表
  const classStudents = classInput.classNo ? getStudentsByClass(classInput.classNo) : [];
  
  // 筛选和搜索
  const filteredScores = scores.filter(score => {
    const matchesSearch = 
      score.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      score.studentId.includes(searchTerm) ||
      score.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      score.examDate.includes(searchTerm);
    const student = students.find(s => s.studentId === score.studentId);
    const matchesClass = filterClass === 'all' || (student?.classNo === filterClass);
    const matchesSubject = filterSubject === 'all' || score.subject === filterSubject;
    const matchesDateRange = 
      (!filterDateStart || score.examDate >= filterDateStart) &&
      (!filterDateEnd || score.examDate <= filterDateEnd);
    return matchesSearch && matchesClass && matchesSubject && matchesDateRange;
  });
  
  // 单人录入
  const handleSingleSubmit = () => {
    if (!singleInput.studentId || !singleInput.subject || !singleInput.score || !singleInput.examDate) {
      alert('请填写所有必填字段');
      return;
    }
    if (!validateStudentId(singleInput.studentId)) {
      alert('学籍ID必须是8位数字');
      return;
    }
    if (!validateDateFormat(singleInput.examDate)) {
      alert('日期格式应为 年/月/日');
      return;
    }
    const scoreNum = parseFloat(singleInput.score);
    if (isNaN(scoreNum)) {
      alert('成绩必须是数字');
      return;
    }
    
    addScore({
      studentId: singleInput.studentId,
      subject: singleInput.subject,
      score: scoreNum,
      examDate: singleInput.examDate,
    });
    
    setSingleInput({ studentId: '', subject: '', score: '', examDate: '' });
    setShowAddModal(false);
  };
  
  // 班级录入
  const handleClassSubmit = () => {
    if (!classInput.classNo || !classInput.subject || !classInput.examDate) {
      alert('请填写班级、科目和日期');
      return;
    }
    
    Object.entries(classScores).forEach(([studentId, scoreStr]) => {
      const scoreNum = parseFloat(scoreStr);
      if (!isNaN(scoreNum)) {
        addScore({
          studentId,
          subject: classInput.subject,
          score: scoreNum,
          examDate: classInput.examDate,
        });
      }
    });
    
    setClassInput({ classNo: '', subject: '', examDate: '' });
    setClassScores({});
    setShowAddModal(false);
  };
  
  // 导入Excel
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const result = await importScoreExcel(file, students);
    setImportPreview(result.data || []);
    setImportErrors(result.errors);
    // 默认勾选全部有效数据
    const validIndices = result.data?.map((_: any, index: number) => {
      const hasError = result.errors.some((err: string) => err.includes(`第${index + 2}行`));
      return hasError ? -1 : index;
    }).filter((idx: number) => idx !== -1) || [];
    setSelectedRows(new Set(validIndices));
  };
  
  // 确认导入
  const handleConfirmImport = () => {
    if (importPreview && selectedRows.size > 0) {
      const selectedData = importPreview.filter((_, index) => selectedRows.has(index));
      addScoresBatch(selectedData.map((s: any) => ({
        studentId: s.studentId,
        subject: s.subject,
        score: s.score,
        examDate: s.examDate,
      })));
      setShowImportModal(false);
      setImportPreview(null);
      setImportErrors([]);
      setSelectedRows(new Set());
    } else if (importPreview && importErrors.length === 0 && selectedRows.size === 0) {
      // 如果没有勾选任何行但有有效数据，默认导入全部
      addScoresBatch(importPreview.map((s: any) => ({
        studentId: s.studentId,
        subject: s.subject,
        score: s.score,
        examDate: s.examDate,
      })));
      setShowImportModal(false);
      setImportPreview(null);
      setImportErrors([]);
      setSelectedRows(new Set());
    }
  };
  
  // 切换行选择
  const toggleRowSelection = (index: number, isValid: boolean) => {
    if (!isValid) return;
    
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };
  
  // 全选/取消全选
  const toggleSelectAll = (validIndices: number[]) => {
    const allSelected = validIndices.every(idx => selectedRows.has(idx));
    if (allSelected) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(validIndices));
    }
  };
  
  // 获取有效的行索引
  const getValidRowIndices = () => {
    if (!importPreview || !importErrors) return [];
    return importPreview.map((_, index) => {
      const hasError = importErrors.some(err => err.includes(`第${index + 2}行`));
      return hasError ? -1 : index;
    }).filter(idx => idx !== -1);
  };

  // 切换主表格行选择
  const handleSelectRow = (index: number) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  // 主表格全选/取消全选（基于过滤后的数据）
  const handleSelectAll = () => {
    const filteredIndices = filteredScores.map(score => 
      scores.findIndex(s => 
        s.studentId === score.studentId && 
        s.subject === score.subject && 
        s.score === score.score && 
        s.examDate === score.examDate && 
        s.name === score.name
      )
    ).filter(idx => idx !== -1);
    const allSelected = filteredIndices.every(idx => selectedRows.has(idx));
    
    if (allSelected) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(filteredIndices));
    }
  };

  // 批量删除成绩
  const handleBatchDelete = () => {
    if (selectedRows.size === 0) {
      alert('请先选择要删除的记录');
      return;
    }
    
    if (confirm(`确定要删除选中的 ${selectedRows.size} 条记录吗？`)) {
      const indicesToDelete = Array.from(selectedRows).sort((a, b) => b - a);
      deleteScoresBatch(indicesToDelete);
      setSelectedRows(new Set());
    }
  };
  
  // 编辑成绩
  const handleEditScore = (index: number, score: Score) => {
    setEditingScore({ index, score });
  };
  
  // 保存编辑
  const handleSaveEdit = () => {
    if (editingScore) {
      // 在原始scores数组中找到该成绩的真实索引（使用原始值查找）
      const realIndex = scores.findIndex(s => 
        s.studentId === editingScore.score.studentId &&
        s.subject === editingScore.score.subject &&
        s.score === editingScore.score.score &&
        s.examDate === editingScore.score.examDate &&
        s.name === editingScore.score.name
      );
      
      if (realIndex !== -1) {
        // 使用真实索引更新成绩
        updateScore(realIndex, editingScore.score);
        setEditingScore(null);
      } else {
        alert('未找到要编辑的成绩记录');
      }
    }
  };
  
  // 删除成绩
  const handleDeleteScore = (score: Score) => {
    if (confirm('确定要删除这条成绩记录吗？')) {
      // 在原始scores数组中找到该成绩的真实索引
      const realIndex = scores.findIndex(s => 
        s.studentId === score.studentId &&
        s.subject === score.subject &&
        s.score === score.score &&
        s.examDate === score.examDate &&
        s.name === score.name
      );
      if (realIndex !== -1) {
        deleteScore(realIndex);
      }
    }
  };
  
  // 导出CSV
  const handleExportCSV = () => {
    exportToCSV(scores, '成绩信息.csv');
  };
  
  return (
    <div className="p-6 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* 操作栏 */}
        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={() => {
              setShowAddModal(true);
              setInputMode('single');
            }}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <User className="w-4 h-4 mr-2" />
            单人录入
          </button>
          <button
            onClick={() => {
              setShowAddModal(true);
              setInputMode('class');
            }}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Users className="w-4 h-4 mr-2" />
            班级录入
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            <Upload className="w-4 h-4 mr-2" />
            Excel导入
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            <Download className="w-4 h-4 mr-2" />
            导出CSV
          </button>
        </div>
        
        {/* 搜索和筛选 */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="搜索姓名、学籍ID、科目或日期..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <input
            type="date"
            value={filterDateStart}
            onChange={(e) => setFilterDateStart(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="开始日期"
          />
          <input
            type="date"
            value={filterDateEnd}
            onChange={(e) => setFilterDateEnd(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="结束日期"
          />
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">所有科目</option>
            {subjects.map(subj => (
              <option key={subj} value={subj}>{subj}</option>
            ))}
          </select>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">所有班级</option>
            {classes.map(cls => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
        </div>
        
        {/* 批量操作工具栏 */}
        {selectedRows.size > 0 && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
            <span className="text-sm text-blue-700">
              已选择 <span className="font-semibold">{selectedRows.size}</span> 条记录
            </span>
            <div className="flex gap-3">
              <button
                onClick={handleBatchDelete}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                批量删除
              </button>
              <button
                onClick={() => setSelectedRows(new Set())}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
              >
                取消选择
              </button>
            </div>
          </div>
        )}
        
        {/* 成绩表格 */}
        <div className="overflow-x-auto border border-gray-200 rounded-lg">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-center w-[5%] border-b">
                  <input
                    type="checkbox"
                    checked={filteredScores.length > 0 && selectedRows.size === filteredScores.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">学籍ID</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">姓名</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">考试科目</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">考试成绩</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">考试日期</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[15.8%]">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredScores.map((score, index) => {
                const originalIndex = scores.findIndex(s => 
                  s.studentId === score.studentId && 
                  s.subject === score.subject && 
                  s.score === score.score && 
                  s.examDate === score.examDate && 
                  s.name === score.name
                );
                return (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-center border-b w-[5%]">
                      <input
                        type="checkbox"
                        checked={selectedRows.has(originalIndex)}
                        onChange={() => handleSelectRow(originalIndex)}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{score.studentId}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{score.name}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{score.subject}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{score.score}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{score.examDate}</td>
                    <td className="px-4 py-3 text-sm border-b w-[15.8%]">
                      <button
                        onClick={() => handleEditScore(index, score)}
                        className="text-blue-600 hover:text-blue-800 mr-3"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteScore(score)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredScores.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* 录入弹窗 */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
              <div className="flex gap-4 mb-4 border-b pb-4">
                <button
                  onClick={() => setInputMode('single')}
                  className={`px-4 py-2 rounded-lg ${inputMode === 'single' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                >
                  单人录入
                </button>
                <button
                  onClick={() => setInputMode('class')}
                  className={`px-4 py-2 rounded-lg ${inputMode === 'class' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}
                >
                  班级录入
                </button>
              </div>
              
              {inputMode === 'single' ? (
                <>
                  <h2 className="text-xl font-bold mb-4">单人成绩录入</h2>
                  {selectedStudent && (
                    <div className="bg-blue-50 p-3 rounded-lg mb-4">
                      <p><strong>姓名：</strong>{selectedStudent.name}</p>
                      <p><strong>圣名：</strong>{selectedStudent.saintName}</p>
                      <p><strong>班级：</strong>{selectedStudent.classNo}</p>
                    </div>
                  )}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">选择学生 *</label>
                      <select
                        value={singleInput.studentId}
                        onChange={(e) => setSingleInput({ ...singleInput, studentId: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">请选择学生</option>
                        {students.map(s => (
                          <option key={s.studentId} value={s.studentId}>
                            {s.name} - {s.studentId}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">考试科目 *</label>
                      <input
                        type="text"
                        value={singleInput.subject}
                        onChange={(e) => setSingleInput({ ...singleInput, subject: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">考试成绩 *</label>
                      <input
                        type="number"
                        value={singleInput.score}
                        onChange={(e) => setSingleInput({ ...singleInput, score: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">考试日期 (年/月/日) *</label>
                      <input
                        type="date"
                        value={singleInput.examDate}
                        onChange={(e) => setSingleInput({ ...singleInput, examDate: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-bold mb-4">班级成绩录入</h2>
                  <div className="space-y-4 mb-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">选择班级 *</label>
                        <select
                          value={classInput.classNo}
                          onChange={(e) => {
                            setClassInput({ ...classInput, classNo: e.target.value });
                            setClassScores({});
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">请选择班级</option>
                          {classes.map(cls => (
                            <option key={cls} value={cls}>{cls}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">考试科目 *</label>
                        <input
                          type="text"
                          value={classInput.subject}
                          onChange={(e) => setClassInput({ ...classInput, subject: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">考试日期 (年/月/日) *</label>
                      <input
                        type="date"
                        value={classInput.examDate}
                        onChange={(e) => setClassInput({ ...classInput, examDate: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  
                  {classStudents.length > 0 && (
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-3 py-2 text-left text-sm">学籍ID</th>
                            <th className="px-3 py-2 text-left text-sm">姓名</th>
                            <th className="px-3 py-2 text-left text-sm">成绩</th>
                          </tr>
                        </thead>
                        <tbody>
                          {classStudents.map(student => (
                            <tr key={student.studentId} className="border-t">
                              <td className="px-3 py-2 text-sm">{student.studentId}</td>
                              <td className="px-3 py-2 text-sm">{student.name}</td>
                              <td className="px-3 py-2 text-sm">
                                <input
                                  type="number"
                                  value={classScores[student.studentId] || ''}
                                  onChange={(e) => setClassScores({
                                    ...classScores,
                                    [student.studentId]: e.target.value
                                  })}
                                  className="w-24 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  placeholder="0"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
              
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setSingleInput({ studentId: '', subject: '', score: '', examDate: '' });
                    setClassInput({ classNo: '', subject: '', examDate: '' });
                    setClassScores({});
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  取消
                </button>
                <button
                  onClick={inputMode === 'single' ? handleSingleSubmit : handleClassSubmit}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  保存
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Excel导入弹窗 */}
        {showImportModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold mb-4">Excel批量导入成绩</h2>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  上传Excel文件 (格式: 学籍ID | 姓名 | 考试科目 | 考试成绩 | 考试日期)
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileUpload}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              
              {importErrors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <h3 className="font-semibold text-red-800 mb-2">导入错误：</h3>
                  <ul className="text-sm text-red-700 space-y-1">
                    {importErrors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {importPreview && importPreview.length > 0 && (
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold">导入预览：</h3>
                    {importPreview.length > 0 && (
                      <button
                        onClick={() => toggleSelectAll(getValidRowIndices())}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        {getValidRowIndices().length > 0 && getValidRowIndices().every(idx => selectedRows.has(idx))
                          ? '取消全选'
                          : '全选有效数据'}
                      </button>
                    )}
                  </div>
                  <div className="overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-3 py-2 text-center border-b w-12">选择</th>
                          <th className="px-3 py-2 text-left border-b">学籍ID</th>
                          <th className="px-3 py-2 text-left border-b">姓名</th>
                          <th className="px-3 py-2 text-left border-b">科目</th>
                          <th className="px-3 py-2 text-left border-b">成绩</th>
                          <th className="px-3 py-2 text-left border-b">日期</th>
                          <th className="px-3 py-2 text-left border-b">状态</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importPreview.slice(0, 10).map((row, index) => {
                          const hasError = importErrors.some(err => err.includes(`第${index + 2}行`));
                          const isValid = !hasError;
                          return (
                            <tr 
                              key={index} 
                              className={`hover:bg-gray-50 ${!isValid ? 'bg-red-50' : ''}`}
                            >
                              <td className="px-3 py-2 border-b text-center">
                                <input
                                  type="checkbox"
                                  checked={selectedRows.has(index)}
                                  onChange={() => toggleRowSelection(index, isValid)}
                                  disabled={!isValid}
                                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                                />
                              </td>
                              <td className="px-3 py-2 border-b">{row.studentId}</td>
                              <td className="px-3 py-2 border-b">{row.name}</td>
                              <td className="px-3 py-2 border-b">{row.subject}</td>
                              <td className="px-3 py-2 border-b">{row.score}</td>
                              <td className="px-3 py-2 border-b">{row.examDate}</td>
                              <td className="px-3 py-2 border-b">
                                {isValid ? (
                                  <span className="text-green-600">✓ 符合格式</span>
                                ) : (
                                  <span className="text-red-600">✗ 格式错误</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                        {importPreview.length > 10 && (
                          <tr>
                            <td colSpan={7} className="px-3 py-2 text-center text-gray-500">
                              还有 {importPreview.length - 10} 条数据...
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 flex justify-between items-center">
                    {importErrors.length === 0 ? (
                      <div className="text-green-600 font-semibold">
                        ✓ 格式正确，可以导入 {importPreview.length} 条数据
                      </div>
                    ) : (
                      <div className="text-red-600">
                        ⚠ {importPreview.length - importErrors.length} 条数据有效，{importErrors.length} 条数据有错误
                      </div>
                    )}
                    <div className="text-sm text-gray-600">
                      已选择 {selectedRows.size} 条数据
                    </div>
                  </div>
                </div>
              )}
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowImportModal(false);
                    setImportPreview(null);
                    setImportErrors([]);
                    setSelectedRows(new Set());
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  取消
                </button>
                {importPreview && (importErrors.length === 0 || selectedRows.size > 0) && (
                  <button
                    onClick={handleConfirmImport}
                    disabled={selectedRows.size === 0 && importErrors.length > 0}
                    className={`px-4 py-2 rounded-lg ${
                      selectedRows.size > 0 || importErrors.length === 0
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    确认导入 {selectedRows.size > 0 ? `(${selectedRows.size}条)` : ''}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* 编辑弹窗 */}
        {editingScore && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">编辑成绩</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">学籍ID</label>
                  <input
                    type="text"
                    value={editingScore.score.studentId}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">姓名</label>
                  <input
                    type="text"
                    value={editingScore.score.name}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">考试科目</label>
                  <input
                    type="text"
                    value={editingScore.score.subject}
                    onChange={(e) => setEditingScore({
                      ...editingScore,
                      score: { ...editingScore.score, subject: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">考试成绩</label>
                  <input
                    type="number"
                    value={editingScore.score.score}
                    onChange={(e) => setEditingScore({
                      ...editingScore,
                      score: { ...editingScore.score, score: parseFloat(e.target.value) }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">考试日期</label>
                  <input
                    type="date"
                    value={editingScore.score.examDate}
                    onChange={(e) => setEditingScore({
                      ...editingScore,
                      score: { ...editingScore.score, examDate: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setEditingScore(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  取消
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Save className="w-4 h-4 inline mr-1" />
                  保存
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
