import { Info } from 'lucide-react';

export const About = () => {
  return (
    <div className="p-6 bg-white min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center mb-6">
          <Info className="w-6 h-6 mr-2 text-blue-600" />
          <h1 className="text-2xl font-bold">关于</h1>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex flex-col items-center">
            <img 
              src="/about.png" 
              alt="关于图片" 
              style={{ width: '49%' }}
              className="h-auto rounded-lg shadow-lg mb-6"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
