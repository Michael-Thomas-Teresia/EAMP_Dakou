import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { generateReportCardPDF, generateMergedPDF } from '../utils/pdfUtils';
import { Download, User, Users, Calendar } from 'lucide-react';
import { ReportCardData } from '../types';

type GenerationMode = 'single' | 'class';

export const ReportCardGeneration = () => {
  const { students, generateReportCard, getAllClasses, getStudentsByClass } = useApp();
  
  const [mode, setMode] = useState<GenerationMode>('class');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [previewData, setPreviewData] = useState<ReportCardData | null>(null);
  const [generatedClassCards, setGeneratedClassCards] = useState<ReportCardData[]>([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  
  const classes = getAllClasses();
  const selectedStudent = students.find(s => s.studentId === selectedStudentId);
  const classStudents = selectedClass ? getStudentsByClass(selectedClass) : [];
  
  // 处理单人生成
  const handleGenerateSingle = () => {
    if (!selectedStudentId || !startDate || !endDate) {
      alert('请选择学生和日期范围');
      return;
    }
    
    const data = generateReportCard(selectedStudentId, startDate, endDate);
    if (data && data.scores.length > 0) {
      setPreviewData(data);
    } else {
      alert('该学生在指定日期范围内没有成绩记录');
      setPreviewData(null);
    }
  };
  
  // 处理班级批量生成
  const handleGenerateClass = () => {
    if (!selectedClass || !startDate || !endDate) {
      alert('请选择班级和日期范围');
      return;
    }
    
    const cards: ReportCardData[] = [];
    classStudents.forEach(student => {
      const data = generateReportCard(student.studentId, startDate, endDate);
      if (data && data.scores.length > 0) {
        cards.push(data);
      }
    });
    
    if (cards.length > 0) {
      setGeneratedClassCards(cards);
    } else {
      alert('该班级在指定日期范围内没有成绩记录');
      setGeneratedClassCards([]);
    }
  };
  
  // 下载单个PDF（使用html2canvas直接转换）
  const handleDownloadSingle = () => {
    if (previewData) {
      const element = document.getElementById('report-card-preview');
      if (element) {
        generateReportCardPDF(element, previewData.student.name, previewData.student.studentId);
      }
    }
  };
  
  // 下载所有PDF（合并为一个多页PDF，使用html2canvas直接转换）
  const handleDownloadAll = () => {
    const cards = document.querySelectorAll('.class-report-card');
    if (cards.length > 0) {
      generateMergedPDF(Array.from(cards) as HTMLElement[], `班级成绩单_${selectedClass}_${new Date().toISOString().split('T')[0]}`);
    }
  };
  
  return (
    <div className="p-6 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* 模式选择 */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => {
              setMode('class');
              setPreviewData(null);
              setGeneratedClassCards([]);
            }}
            className={`flex items-center px-6 py-3 rounded-lg transition-colors ${
              mode === 'class'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Users className="w-5 h-5 mr-2" />
            班级生成
          </button>
          <button
            onClick={() => {
              setMode('single');
              setPreviewData(null);
              setGeneratedClassCards([]);
            }}
            className={`flex items-center px-6 py-3 rounded-lg transition-colors ${
              mode === 'single'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <User className="w-5 h-5 mr-2" />
            个人生成
          </button>
        </div>
        
        {/* 生成条件表单 */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          {mode === 'single' ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">搜索学生 *</label>
                <input
                  type="text"
                  placeholder="输入姓名或学籍ID搜索"
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              {studentSearchTerm && (
                <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
                  {students
                    .filter(s => 
                      s.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) ||
                      s.studentId.includes(studentSearchTerm)
                    )
                    .slice(0, 10)
                    .map(s => (
                      <div
                        key={s.studentId}
                        onClick={() => {
                          setSelectedStudentId(s.studentId);
                          setStudentSearchTerm(`${s.name} - ${s.studentId}`);
                        }}
                        className={`px-4 py-2 cursor-pointer hover:bg-blue-50 ${
                          selectedStudentId === s.studentId ? 'bg-blue-100' : ''
                        }`}
                      >
                        {s.name} - {s.studentId}
                      </div>
                    ))}
                  {students.filter(s => 
                    s.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) ||
                    s.studentId.includes(studentSearchTerm)
                  ).length === 0 && (
                    <div className="px-4 py-2 text-gray-500 text-sm">未找到匹配的学生</div>
                  )}
                </div>
              )}
              
              {selectedStudent && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p><strong>姓名：</strong>{selectedStudent.name}</p>
                  <p><strong>圣名：</strong>{selectedStudent.saintName}</p>
                  <p><strong>教区：</strong>{selectedStudent.diocese}</p>
                  <p><strong>班级：</strong>{selectedStudent.classNo}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">选择班级 *</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择班级</option>
                  {classes.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>
              
              {selectedClass && (
                <div className="text-sm text-gray-600">
                  该班级共有 {classStudents.length} 名学生
                </div>
              )}
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                开始日期 *
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                结束日期 *
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          <button
            onClick={mode === 'single' ? handleGenerateSingle : handleGenerateClass}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            生成成绩单预览
          </button>
        </div>
        
        {/* 个人成绩单预览 */}
        {mode === 'single' && previewData && (
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center">
              <h3 className="text-lg font-semibold">成绩单预览</h3>
              <button
                onClick={handleDownloadSingle}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Download className="w-4 h-4 mr-2" />
                下载PDF
              </button>
            </div>
            
            <div id="report-card-preview" className="p-6 bg-white">
              {/* 标题区 */}
              <div className="text-center mb-6 pb-3 border-b-2 border-gray-800">
                <h1 className="text-xl font-bold mb-1">中国天主教佘山修院成绩单</h1>
                <p className="text-gray-600 text-sm">{previewData.dateRange}</p>
              </div>
              
              {/* 学籍信息区 */}
              <div className="mb-9">
                <table className="w-full border-collapse border-t border-b border-gray-300 text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-300">
                      <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">姓名</th>
                      <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">教区</th>
                      <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">学籍ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-gray-300">
                      <td className="px-3 py-2 text-center align-middle">{previewData.student.name}</td>
                      <td className="px-3 py-2 text-center align-middle">{previewData.student.diocese}</td>
                      <td className="px-3 py-2 text-center align-middle">{previewData.student.studentId}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              
              {/* 成绩信息区 */}
              <div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border-t border-b border-gray-300 text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-300">
                        <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">考试科目</th>
                        <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">考试成绩</th>
                        <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">班级排名</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.scores.map((score, index) => (
                        <tr key={index} className="border-b border-gray-300">
                          <td className="px-3 py-2 text-center align-middle">{score.subject}</td>
                          <td className="px-3 py-2 text-center align-middle">{score.score}</td>
                          <td className="px-3 py-2 text-center align-middle">{score.rank}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* 班级成绩单列表 - 与个人生成模式外观一致 */}
        {mode === 'class' && generatedClassCards.length > 0 && (
          <div>
            <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                已生成 {generatedClassCards.length} 份成绩单
              </h3>
              <button
                onClick={handleDownloadAll}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <Download className="w-4 h-4 mr-2" />
                下载全部PDF
              </button>
            </div>
            
            <div className="space-y-6">
              {generatedClassCards.map((card, index) => (
                <div key={index} className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="p-6 class-report-card bg-white">
                    {/* 标题区 */}
                    <div className="text-center mb-6 pb-3 border-b-2 border-gray-800">
                      <h2 className="text-xl font-bold mb-1">中国天主教佘山修院成绩单</h2>
                      <p className="text-gray-600 text-sm">{card.dateRange}</p>
                    </div>
                    
                    {/* 学籍信息区 */}
                    <div className="mb-9">
                      <table className="w-full border-collapse border-t border-b border-gray-300 text-sm">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-300">
                            <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">姓名</th>
                            <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">教区</th>
                            <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">学籍ID</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-gray-300">
                            <td className="px-3 py-2 text-center align-middle">{card.student.name}</td>
                            <td className="px-3 py-2 text-center align-middle">{card.student.diocese}</td>
                            <td className="px-3 py-2 text-center align-middle">{card.student.studentId}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    
                    {/* 成绩信息区 */}
                    <div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse border-t border-b border-gray-300 text-sm">
                          <thead>
                            <tr className="bg-gray-50 border-b border-gray-300">
                              <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">考试科目</th>
                              <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">考试成绩</th>
                              <th className="w-1/3 px-3 py-2 text-center font-semibold align-middle">班级排名</th>
                            </tr>
                          </thead>
                          <tbody>
                            {card.scores.map((score, sIndex) => (
                              <tr key={sIndex} className="border-b border-gray-300">
                                <td className="px-3 py-2 text-center align-middle">{score.subject}</td>
                                <td className="px-3 py-2 text-center align-middle">{score.score}</td>
                                <td className="px-3 py-2 text-center align-middle">{score.rank}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
