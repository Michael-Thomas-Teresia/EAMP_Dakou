import { Users, FileText, FileDown, Upload, Info } from 'lucide-react';

export type TabType = 'students' | 'scores' | 'reportCards' | 'export' | 'about';

interface NavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    { id: 'students' as TabType, label: '学籍管理', icon: Users },
    { id: 'scores' as TabType, label: '成绩管理', icon: FileText },
    { id: 'reportCards' as TabType, label: '成绩单生成', icon: Upload },
    { id: 'export' as TabType, label: '数据导出', icon: FileDown },
    { id: 'about' as TabType, label: '关于', icon: Info },
  ];
  
  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">佘山修院教务管理小程序</h1>
        <div className="flex space-x-2">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
