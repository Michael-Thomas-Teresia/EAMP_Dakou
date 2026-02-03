import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Plus, Upload, Download, Search, Edit, Trash2, Save } from 'lucide-react';
import { importStudentExcel, exportToCSV } from '../utils/excelUtils';
import { validateClassNo } from '../utils/helpers';
import { Student } from '../types';

export const StudentManagement = () => {
  const { students, addStudent, addStudentsBatch, updateStudent, deleteStudent, deleteStudentsBatch, getAllClasses } = useApp();
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDiocese, setFilterDiocese] = useState<string>('all');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [newStudent, setNewStudent] = useState({
    name: '',
    saintName: '',
    diocese: '',
    classNo: '',
  });
  const [importPreview, setImportPreview] = useState<any[] | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  
  const classes = getAllClasses();
  const dioceses = Array.from(new Set(students.map(s => s.diocese))).sort();
  
  // 筛选和搜索
  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.studentId.includes(searchTerm) ||
      student.saintName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDiocese = filterDiocese === 'all' || student.diocese === filterDiocese;
    const matchesClass = filterClass === 'all' || student.classNo === filterClass;
    return matchesSearch && matchesDiocese && matchesClass;
  });
  
  // 手动添加学生
  const handleAddStudent = () => {
    if (!newStudent.name || !newStudent.saintName || !newStudent.diocese || !newStudent.classNo) {
      alert('请填写所有必填字段');
      return;
    }
    if (!validateClassNo(newStudent.classNo)) {
      alert('班级必须是5位数字');
      return;
    }
    addStudent(newStudent);
    setNewStudent({ name: '', saintName: '', diocese: '', classNo: '' });
    setShowAddModal(false);
  };
  
  // 导入Excel文件
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const result = await importStudentExcel(file);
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
      addStudentsBatch(selectedData);
      setShowImportModal(false);
      setImportPreview(null);
      setImportErrors([]);
      setSelectedRows(new Set());
    } else if (importPreview && importErrors.length === 0 && selectedRows.size === 0) {
      // 如果没有勾选任何行但有有效数据，默认导入全部
      addStudentsBatch(importPreview);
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
      // 取消全选
      setSelectedRows(new Set());
    } else {
      // 全选有效的行
      setSelectedRows(new Set(validIndices));
    }
  };
  
  // 获取有效的行索引
  const getValidRowIndices = () => {
    if (!importPreview || !importErrors) return [];
    return importPreview.map((_, index) => {
      // 检查该行是否有错误（简单判断：errors数组中不包含该行的错误信息）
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
    const filteredIndices = filteredStudents.map(student => 
      students.findIndex(s => s.studentId === student.studentId)
    );
    const allSelected = filteredIndices.every(idx => selectedRows.has(idx));
    
    if (allSelected) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(filteredIndices));
    }
  };

  // 批量删除学生
  const handleBatchDelete = () => {
    if (selectedRows.size === 0) {
      alert('请先选择要删除的记录');
      return;
    }
    
    if (confirm(`确定要删除选中的 ${selectedRows.size} 条记录吗？删除学生将同时删除其所有成绩记录。`)) {
      const studentIdsToDelete = Array.from(selectedRows).map(index => students[index].studentId);
      deleteStudentsBatch(studentIdsToDelete);
      setSelectedRows(new Set());
    }
  };
  
  // 编辑学生
  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
  };
  
  // 保存编辑
  const handleSaveEdit = () => {
    if (editingStudent) {
      updateStudent(editingStudent.studentId, editingStudent);
      setEditingStudent(null);
    }
  };
  
  // 删除学生
  const handleDeleteStudent = (studentId: string) => {
    if (confirm('确定要删除该学生吗？这将同时删除该学生的所有成绩。')) {
      deleteStudent(studentId);
    }
  };
  
  // 导出CSV
  const handleExportCSV = () => {
    exportToCSV(students, '学籍信息.csv');
  };
  
  return (
    <div className="p-6 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* 操作栏 */}
        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            手动录入
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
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
                placeholder="搜索姓名、学籍ID或圣名..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <select
            value={filterDiocese}
            onChange={(e) => setFilterDiocese(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">所有教区</option>
            {dioceses.map(dio => (
              <option key={dio} value={dio}>{dio}</option>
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
        
        {/* 学生表格 */}
        <div className="overflow-x-auto border border-gray-200 rounded-lg">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-center w-[5%] border-b">
                  <input
                    type="checkbox"
                    checked={filteredStudents.length > 0 && selectedRows.size === filteredStudents.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">学籍ID</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">姓名</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">圣名</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">教区</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[14.8%]">班级</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700 border-b w-[15.8%]">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => {
                const originalIndex = students.findIndex(s => s.studentId === student.studentId);
                return (
                  <tr key={student.studentId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-center border-b w-[5%]">
                      <input
                        type="checkbox"
                        checked={selectedRows.has(originalIndex)}
                        onChange={() => handleSelectRow(originalIndex)}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{student.studentId}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{student.name}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{student.saintName}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{student.diocese}</td>
                    <td className="px-4 py-3 text-sm border-b w-[14.8%]">{student.classNo}</td>
                    <td className="px-4 py-3 text-sm border-b w-[15.8%]">
                      <button
                        onClick={() => handleEditStudent(student)}
                        className="text-blue-600 hover:text-blue-800 mr-3"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteStudent(student.studentId)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                    暂无数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* 手动录入弹窗 */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">手动录入学籍信息</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">姓名 *</label>
                  <input
                    type="text"
                    value={newStudent.name}
                    onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">圣名 *</label>
                  <input
                    type="text"
                    value={newStudent.saintName}
                    onChange={(e) => setNewStudent({ ...newStudent, saintName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">教区 *</label>
                  <input
                    type="text"
                    value={newStudent.diocese}
                    onChange={(e) => setNewStudent({ ...newStudent, diocese: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">班级 (5位数字) *</label>
                  <input
                    type="text"
                    value={newStudent.classNo}
                    onChange={(e) => setNewStudent({ ...newStudent, classNo: e.target.value })}
                    placeholder="例如: 20201"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  取消
                </button>
                <button
                  onClick={handleAddStudent}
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
              <h2 className="text-xl font-bold mb-4">Excel批量导入学籍信息</h2>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  上传Excel文件 (格式: 姓名 | 圣名 | 教区 | 班级)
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
                          <th className="px-3 py-2 text-left border-b">姓名</th>
                          <th className="px-3 py-2 text-left border-b">圣名</th>
                          <th className="px-3 py-2 text-left border-b">教区</th>
                          <th className="px-3 py-2 text-left border-b">班级</th>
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
                              <td className="px-3 py-2 border-b">{row.name}</td>
                              <td className="px-3 py-2 border-b">{row.saintName}</td>
                              <td className="px-3 py-2 border-b">{row.diocese}</td>
                              <td className="px-3 py-2 border-b">{row.classNo}</td>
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
                            <td colSpan={6} className="px-3 py-2 text-center text-gray-500">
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
        {editingStudent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <h2 className="text-xl font-bold mb-4">编辑学籍信息</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">学籍ID</label>
                  <input
                    type="text"
                    value={editingStudent.studentId}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">姓名</label>
                  <input
                    type="text"
                    value={editingStudent.name}
                    onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">圣名</label>
                  <input
                    type="text"
                    value={editingStudent.saintName}
                    onChange={(e) => setEditingStudent({ ...editingStudent, saintName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">教区</label>
                  <input
                    type="text"
                    value={editingStudent.diocese}
                    onChange={(e) => setEditingStudent({ ...editingStudent, diocese: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">班级</label>
                  <input
                    type="text"
                    value={editingStudent.classNo}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setEditingStudent(null)}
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
