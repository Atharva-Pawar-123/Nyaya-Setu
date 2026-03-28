import { Link, useLocation } from 'react-router-dom';
import { Scale, Search, Upload, MessageSquare, Library, BarChart2 } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();
  const links = [
    { name: 'Home', path: '/', icon: Scale },
    { name: 'Search', path: '/search', icon: Search },
    { name: 'Upload', path: '/upload', icon: Upload },
    { name: 'Chat', path: '/chat', icon: MessageSquare },
    { name: 'Library', path: '/library', icon: Library },
    { name: 'Analytics', path: '/analytics', icon: BarChart2 },
  ];

  return (
    <nav className="bg-primary/80 backdrop-blur-md border-b border-secondary sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2 text-accent font-bold text-xl">
            <Scale size={24} />
            <Link to="/">Nyaya Setu</Link>
          </div>
          <div className="flex space-x-4 text-sm font-medium">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md transition-colors ${
                    isActive ? 'bg-secondary text-white' : 'text-textLight hover:bg-secondary/50'
                  }`}
                >
                  <Icon size={16} />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
