import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { ReportCardData } from '../types';

// PDF字体配置 - 使用支持中文的方式
// 由于无法在纯前端环境中加载大型中文字体文件，我们使用以下策略：
// 1. 对于需要打印的场景，建议用户使用浏览器自带的"打印"功能（Ctrl+P）
// 2. PDF生成时尽量使用英文或数字，或者提示用户使用浏览器打印

// 生成成绩单HTML（用于打印）
export const generateReportCardHTML = (data: ReportCardData): string => {
  const { student, scores, dateRange } = data;
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: "Microsoft YaHei", "微软雅黑", Arial, sans-serif;
      padding: 40px;
      background: white;
      color: #000;
    }
    .report-card {
      max-width: 800px;
      margin: 0 auto;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
      padding-bottom: 20px;
      border-bottom: 3px solid #000;
    }
    .title {
      font-size: 28px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .date-range {
      font-size: 14px;
      color: #333;
    }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 18px;
      font-weight: bold;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 2px solid #e5e7eb;
    }
    .student-info {
      background: #f9fafb;
      padding: 20px;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
    }
    .info-row {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid #e5e7eb;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      font-weight: 600;
      margin-right: 10px;
      color: #374151;
    }
    .info-value {
      color: #000;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    th, td {
      border: 1px solid #e5e7eb;
      padding: 12px;
      text-align: center;
      vertical-align: middle;
    }
    th {
      background: #f9fafb;
      font-weight: bold;
      vertical-align: middle;
    }
    td:first-child {
      text-align: left;
    }
    .score-cell {
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="report-card">
    <div class="header">
      <div class="title">中国天主教佘山修院成绩单</div>
      <div class="date-range">考试时间段：${dateRange}</div>
    </div>
    
    <div class="section">
      <div class="section-title">学籍信息</div>
      <div class="student-info">
        <div class="info-row">
          <span class="info-label">姓名：</span>
          <span class="info-value">${student.name}</span>
        </div>
        <div class="info-row">
          <span class="info-label">教区：</span>
          <span class="info-value">${student.diocese}</span>
        </div>
        <div class="info-row">
          <span class="info-label">学籍ID：</span>
          <span class="info-value">${student.studentId}</span>
        </div>
      </div>
    </div>
    
    <div class="section">
      <div class="section-title">成绩信息</div>
      <table>
        <thead>
          <tr>
            <th>考试科目</th>
            <th>考试成绩</th>
            <th>班级排名</th>
          </tr>
        </thead>
        <tbody>
          ${scores.map(score => `
            <tr>
              <td>${score.subject}</td>
              <td class="score-cell">${score.score}</td>
              <td>${score.rank}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>
  `;
};

// 使用html2canvas直接转换HTML元素为PDF
export const generateReportCardPDF = (element: HTMLElement, studentName: string, studentId: string) => {
  html2canvas(element, {
    scale: 2, // 提高清晰度
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  }).then(canvas => {
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`成绩单_${studentName}_${studentId}.pdf`);
  }).catch(err => {
    console.error('PDF生成失败:', err);
    alert('PDF生成失败，请稍后重试');
  });
};

// 生成合并的多页PDF（使用html2canvas直接转换）
export const generateMergedPDF = async (cards: HTMLElement[], filename: string) => {
  const pdf = new jsPDF('p', 'mm', 'a4');
  
  try {
    for (let index = 0; index < cards.length; index++) {
      const canvas = await html2canvas(cards[index], {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      if (index > 0) {
        pdf.addPage();
      }
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    }
    
    pdf.save(`${filename}.pdf`);
  } catch (err) {
    console.error('PDF生成失败:', err);
    alert('PDF生成失败，请稍后重试');
  }
};

// 备用方案：生成简化版PDF（仅用于不依赖中文的场景）
// 注意：此版本会使用英文标签，因为jsPDF默认不支持中文
export const generateReportCardPDFSimple = (data: ReportCardData) => {
  const doc = new jsPDF();
  const { student, scores, dateRange } = data;
  
  // 标题
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('Sheshan Seminary Report Card', 105, 20, { align: 'center' });
  
  // 日期范围
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Period: ${dateRange}`, 105, 30, { align: 'center' });
  
  // 学籍信息
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Student Information:', 14, 45);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Name: ${student.name}`, 14, 55);
  doc.text(`Saint Name: ${student.saintName}`, 14, 62);
  doc.text(`Diocese: ${student.diocese}`, 14, 69);
  doc.text(`Student ID: ${student.studentId}`, 14, 76);
  doc.text(`Class: ${student.classNo}`, 14, 83);
  
  // 成绩表格
  if (scores.length > 0) {
    const tableData = scores.map(s => [
      s.subject,
      s.score.toString(),
      `${s.rank}`
    ]);
    
    autoTable(doc, {
      startY: 95,
      head: [['Subject', 'Score', 'Class Rank']],
      body: tableData,
      theme: 'grid',
      styles: {
        fontSize: 11,
        cellPadding: 5,
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        lineWidth: 0.1,
        lineColor: [0, 0, 0],
      },
      bodyStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        lineWidth: 0.1,
        lineColor: [0, 0, 0],
      },
    });
  }
  
  // 保存PDF
  doc.save(`成绩单_${student.name}_${student.studentId}.pdf`);
};
