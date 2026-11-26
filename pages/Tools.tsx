import React from 'react';
import { useProfileData } from '../profileDataContext';

const Tools: React.FC = () => {
  const { data } = useProfileData();
  const tools = data.tools || [];

  return (
    <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-10 mb-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 flex items-center">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary flex items-center justify-center mr-4 text-lg shadow-sm">
            <i className="fas fa-toolbox"></i>
          </div>
          Tools & Software
        </h2>
        <p className="text-sm text-slate-500 mt-3">
          Tools developed with my publications, available for others to use.
        </p>
      </div>

      {tools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tools.map((tool, idx) => (
            <div
              key={idx}
              className="flex flex-col p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:shadow-lg hover:shadow-slate-200/50 hover:border-blue-200 transition-all duration-300"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <h3 className="font-bold text-slate-900 text-base leading-snug">{tool.name}</h3>
                {tool.year && (
                  <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded">
                    {tool.year}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed flex-grow">{tool.description}</p>

              {tool.tags && tool.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {tool.tags.map((tag) => (
                    <span key={tag} className="text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {tool.paper && (
                <p className="text-xs text-slate-500 mt-3 flex items-start">
                  <i className="fas fa-scroll mr-2 mt-0.5 text-slate-400" aria-hidden="true"></i>
                  <span>
                    Related paper:{' '}
                    {tool.paperLink ? (
                      <a href={tool.paperLink} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                        {tool.paper}
                      </a>
                    ) : (
                      <span className="italic">{tool.paper}</span>
                    )}
                  </span>
                </p>
              )}

              {tool.link && (
                <div className="pt-4 mt-4 border-t border-slate-200/60">
                  <a
                    href={tool.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-primary hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                  >
                    <i className="fas fa-arrow-up-right-from-square text-xs" aria-hidden="true"></i> Get the tool
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-slate-400 italic text-center py-8">No tools listed yet.</p>
      )}
    </section>
  );
};

export default Tools;
