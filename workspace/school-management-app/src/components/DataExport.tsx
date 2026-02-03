import { useApp } from '../context/AppContext';
import { Download, FileSpreadsheet } from 'lucide-react';
import { exportToCSV } from '../utils/excelUtils';

export const DataExport = () => {
  const { students, scores } = useApp();
  
  // 导出学籍信息
  const handleExportStudents = () => {
    if (students.length === 0) {
      alert('暂无学籍数据可导出');
      return;
    }
    exportToCSV(students, '学籍信息.csv');
  };
  
  // 导出成绩信息
  const handleExportScores = () => {
    if (scores.length === 0) {
      alert('暂无成绩数据可导出');
      return;
    }
    exportToCSV(scores, '成绩信息.csv');
  };
  
  // 导出所有数据
  const handleExportAll = () => {
    if (students.length === 0 && scores.length === 0) {
      alert('暂无数据可导出');
      return;
    }
    
    // 导入学籍
    if (students.length > 0) {
      exportToCSV(students, '学籍信息.csv');
    }
    
    // 导出成绩
    if (scores.length > 0) {
      setTimeout(() => {
        exportToCSV(scores, '成绩信息.csv');
      }, 500);
    }
  };
  
  return (
    <div className="p-6 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h2 className="text-2xl font-bold mb-6">数据导出</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 学籍信息导出卡片 */}
          <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <FileSpreadsheet className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2">学籍信息</h3>
            <p className="text-gray-600 text-sm mb-4">
              导出所有学生的学籍档案，包括姓名、圣名、教区、班级和学籍ID
            </p>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                共 {students.length} 条记录
              </span>
              <button
                onClick={handleExportStudents}
                disabled={students.length === 0}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  students.length > 0
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Download className="w-4 h-4 mr-2" />
                导出CSV
              </button>
            </div>
          </div>
          
          {/* 成绩信息导出卡片 */}
          <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <FileSpreadsheet className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2">成绩信息</h3>
            <p className="text-gray-600 text-sm mb-4">
              导出所有学生的考试成绩，包括学籍ID、姓名、科目、成绩和考试日期
            </p>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                共 {scores.length} 条记录
              </span>
              <button
                onClick={handleExportScores}
                disabled={scores.length === 0}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  scores.length > 0
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Download className="w-4 h-4 mr-2" />
                导出CSV
              </button>
            </div>
          </div>
          
          {/* 全部数据导出卡片 */}
          <div className="bg-gray-50 rounded-lg p-6 border border-gray-200 hover:shadow-lg transition-shadow">
            <div className="flex items-center mb-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Download className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2">全部数据</h3>
            <p className="text-gray-600 text-sm mb-4">
              一键导出所有学籍信息和成绩信息，将生成两个CSV文件
            </p>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">
                共 {students.length + scores.length} 条记录
              </span>
              <button
                onClick={handleExportAll}
                disabled={students.length === 0 && scores.length === 0}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  students.length > 0 || scores.length > 0
                    ? 'bg-purple-600 text-white hover:bg-purple-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <Download className="w-4 h-4 mr-2" />
                导出全部
              </button>
            </div>
          </div>
        </div>
        
        {/* 数据统计 */}
        <div className="mt-8 bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">数据统计</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-blue-600">{students.length}</div>
              <div className="text-sm text-gray-600 mt-1">学生总数</div>
            </div>
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-green-600">{scores.length}</div>
              <div className="text-sm text-gray-600 mt-1">成绩记录数</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-purple-600">
                {new Set(students.map(s => s.classNo)).size}
              </div>
              <div className="text-sm text-gray-600 mt-1">班级数量</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-orange-600">
                {new Set(scores.map(s => s.subject)).size}
              </div>
              <div className="text-sm text-gray-600 mt-1">科目数量</div>
            </div>
          </div>
        </div>
        
        {/* 使用说明 */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-3 text-yellow-800">使用说明</h3>
          <ul className="text-sm text-yellow-700 space-y-2">
            <li>• 导出的CSV文件可以使用Excel、WPS等表格软件打开</li>
            <li>• CSV文件采用UTF-8编码，支持中文显示</li>
            <li>• 导出的数据包含所有当前系统中的记录</li>
            <li>• 建议定期导出数据进行备份</li>
            <li>• 批量导出时，系统会自动间隔500毫秒下载，避免浏览器阻止下载</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
