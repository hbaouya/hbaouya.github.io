import React from 'react';
import { useProfileData } from '../profileDataContext';

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-lg font-bold text-slate-800 mt-2 mb-6 flex items-center pl-2 border-l-4 border-primary">
    {children}
  </h3>
);

const Teaching: React.FC = () => {
  const { data } = useProfileData();
  const teachingList = data.teaching || [];
  const supervision = data.supervision || [];
  const management = data.profile.managementRole;

  return (
    <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 mb-8">
      <h2 className="text-2xl font-bold text-slate-900 mb-8 flex items-center">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center mr-4 text-lg shadow-sm">
          <i className="fas fa-chalkboard-user"></i>
        </div>
        Teaching & Supervision
      </h2>

      {/* Academic responsibilities */}
      {management && (
        <div className="mb-12">
          <SectionTitle>Academic Responsibilities</SectionTitle>
          <div className="relative overflow-hidden p-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 shadow-sm">
            <div className="relative flex items-start gap-5">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm text-blue-600 flex items-center justify-center flex-shrink-0 border border-blue-50">
                <i className="fas fa-sitemap text-xl"></i>
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-xl mb-1">{management.title}</h4>
                <p className="text-slate-700 font-medium">{management.institution}</p>
                {management.period && (
                  <span className="inline-block mt-3 text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded uppercase tracking-wide">
                    {management.period}
                  </span>
                )}
                {management.description && (
                  <p className="text-slate-600 text-sm mt-3 leading-relaxed max-w-2xl">{management.description}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supervision */}
      {supervision.length > 0 && (
        <div className="mb-12">
          <SectionTitle>Student Supervision</SectionTitle>
          <ul className="space-y-4">
            {supervision.map((s, idx) => (
              <li key={idx} className="p-5 rounded-xl border border-slate-100 bg-slate-50/50 hover:shadow-md transition-shadow">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                    {s.level}
                  </span>
                  <span className="font-bold text-slate-900">{s.name}</span>
                  {s.period && <span className="text-xs text-slate-400 font-medium">· {s.period}</span>}
                  {s.status && (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded ml-auto">
                      {s.status}
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{s.topic}</p>
                {s.coSupervisors && (
                  <p className="text-xs text-slate-500 mt-1">Co-supervised with {s.coSupervisors}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Courses */}
      <SectionTitle>Courses Taught</SectionTitle>
      {teachingList.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6">
            {teachingList.map((exp, index) => (
              <div
                key={index}
                className={`p-6 border rounded-xl transition-all hover:shadow-md ${
                  index === 0 ? 'border-blue-200 bg-blue-50/30' : 'border-slate-100 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center mb-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 shadow-sm flex-shrink-0 ${
                      index === 0 ? 'bg-primary text-white' : 'bg-white text-slate-500 border border-slate-100'
                    }`}
                  >
                    <i className={`${exp.icon || 'fas fa-graduation-cap'} text-xl`}></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-lg text-slate-900">{exp.institution}</h4>
                    <p className="text-sm text-slate-500 font-medium">
                      {[exp.role, exp.period].filter((x) => x && x.trim()).join(' · ')}
                    </p>
                  </div>
                </div>

                {exp.courses && exp.courses.length > 0 && (
                  <div className="grid md:grid-cols-2 gap-4 ml-2 md:ml-16">
                    {exp.courses.map((course, idx) => (
                      <div
                        key={idx}
                        className="flex items-center bg-white/50 p-2 rounded border border-transparent hover:border-slate-200 transition-colors"
                      >
                        <span className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-100 text-slate-600 text-xs font-bold rounded mr-3">
                          {course.level}
                        </span>
                        <span className="text-slate-700 text-sm font-medium">{course.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-4">
            L1–L3: Bachelor's years 1–3 (Licence) · M1–M2: Master's years 1–2
          </p>
        </>
      ) : (
        <p className="text-slate-400 italic text-center py-8">No teaching records available.</p>
      )}
    </section>
  );
};

export default Teaching;
