import React from 'react';
import { useProfileData } from '../profileDataContext';
import { ProfileLinks } from '../types';

/** Profile links. Empty or "#" links are hidden. */
const LINKS: { key: keyof ProfileLinks; label: string; icon: string; hover: string }[] = [
  { key: 'researchgate', label: 'ResearchGate', icon: 'ai ai-researchgate', hover: 'hover:bg-[#00ccbb]' },
  { key: 'irit', label: 'IRIT profile', icon: 'fas fa-building-columns', hover: 'hover:bg-primary' },
  { key: 'linkedin', label: 'LinkedIn', icon: 'fab fa-linkedin-in', hover: 'hover:bg-[#0077b5]' },
  { key: 'github', label: 'GitHub', icon: 'fab fa-github', hover: 'hover:bg-black' },
];

const isSet = (url?: string) => !!url && url.trim() !== '' && url.trim() !== '#';

const Sidebar: React.FC = () => {
  const { data } = useProfileData();
  const { profile } = data;
  const links = LINKS.filter((l) => isSet(profile.socials[l.key]));

  return (
    <div className="sticky top-8">
      <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden">
        {/* Header Gradient */}
        <div className="h-24 bg-gradient-to-br from-blue-700 to-blue-500 relative">
          <div className="absolute -bottom-12 left-1/2 transform -translate-x-1/2">
            <div className="relative w-24 h-24">
              <img
                src={profile.image || 'images/bio-photo-2.jpg'}
                alt={profile.name}
                className="w-full h-full object-cover rounded-full ring-4 ring-white shadow-md bg-white"
              />
            </div>
          </div>
        </div>

        <div className="pt-16 pb-8 px-6 text-center">
          <h1 className="text-xl font-bold text-slate-900">{profile.name}</h1>
          <p className="text-primary font-semibold mt-1 text-sm tracking-wide uppercase">{profile.title}</p>
          {profile.managementRole?.title && (
            <p className="text-xs text-slate-500 mt-1">{profile.managementRole.title}</p>
          )}

          <div className="mt-6 mb-6 flex flex-col items-center gap-1.5 text-sm text-slate-600">
            {profile.emails.map((emailObj) => (
              <a
                key={emailObj.email}
                href={`mailto:${emailObj.email}`}
                className="hover:text-primary transition-colors flex items-center break-all"
                title={emailObj.title}
              >
                <i className="fas fa-envelope mr-2 text-slate-400 text-xs" aria-hidden="true"></i>
                {emailObj.email}
              </a>
            ))}
          </div>

          <div className="mb-6 border-t border-slate-100 pt-4 flex flex-col items-center text-center text-xs text-slate-500 gap-1">
            <i className="fas fa-location-dot text-slate-400 mb-1" aria-hidden="true"></i>
            {(profile.location || '').split('\n').map((line, idx) =>
              idx === 0 && isSet(profile.universityUrl) ? (
                <a
                  key={idx}
                  href={profile.universityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-slate-600 hover:text-primary transition-colors"
                >
                  {line}
                </a>
              ) : (
                <span key={idx}>{line}</span>
              )
            )}
            {isSet(profile.labUrl) && (
              <a
                href={profile.labUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-semibold text-primary bg-blue-50 border border-blue-100 rounded-full px-3 py-1 hover:bg-blue-100 transition-colors"
              >
                <i className="fas fa-flask text-[10px]" aria-hidden="true"></i>
                {profile.labName || 'Research lab'}
                <i className="fas fa-arrow-up-right-from-square text-[9px] opacity-70" aria-hidden="true"></i>
              </a>
            )}
          </div>

          {links.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 mb-2">
              {links.map((l) => (
                <a
                  key={l.key}
                  href={profile.socials[l.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={l.label}
                  aria-label={l.label}
                  className={`w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-600 ${l.hover} hover:text-white transition-all`}
                >
                  <i className={`${l.icon} text-base`} aria-hidden="true"></i>
                </a>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Sidebar;
