import React from 'react';
import { useProfileData } from '../profileDataContext';

const Projects: React.FC = () => {
  const { data } = useProfileData();
  const { projects = [] } = data;
  const isLead = (role?: string) => /lead|principal|coordinator|\bpi\b/i.test(role || '');

  return (
    <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 mb-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-8 flex items-center">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center mr-4 text-lg shadow-sm">
                <i className="fas fa-rocket"></i>
            </div>
            Research Projects
        </h2>
        
        {projects.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 ">
              {projects.map((proj) => (
                  <div key={proj.id} className="flex flex-col bg-slate-50/50 rounded-2xl border border-slate-200 p-6 hover:shadow-lg hover:shadow-slate-200/50 hover:border-blue-200 transition-all duration-300 group shadow-sm">
                      <div className="flex justify-between items-start mb-4">
                          <div>
                              <h4 className="font-bold text-slate-900 text-lg group-hover:text-primary transition-colors leading-tight">{proj.name}</h4>
                              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{proj.duration}</span>
                          </div>
                          {proj.role && (
                              <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${
                                  isLead(proj.role) 
                                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                                  : 'bg-blue-100 text-blue-700 border border-blue-200'
                              }`}>
                                  {proj.role}
                              </span>
                          )}
                      </div>
                      
                      <p className="text-slate-600 text-sm leading-relaxed flex-grow mb-6">
                          {proj.description}
                      </p>
                      
                      <div className="flex items-center justify-between pt-4 border-t border-slate-200/60 mt-auto">
                          <div className="text-sm">
                              {proj.funding && (
                                <>
                                  <span className="text-slate-400 mr-2">Funding:</span>
                                  <span className="font-medium text-slate-700 bg-white px-2 py-1 rounded border border-slate-100">{proj.funding}</span>
                                </>
                              )}
                          </div>
                          
                          {proj.url && (
                              <a href={proj.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:text-blue-700 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors">
                                  Visit Site <i className="fas fa-arrow-up-right-from-square text-xs"></i>
                              </a>
                          )}
                      </div>
                  </div>
              ))}
          </div>
        ) : (
          <p className="text-slate-400 italic text-center py-8">No projects compiled yet.</p>
        )}

    </section>
  );
};

export default Projects;
