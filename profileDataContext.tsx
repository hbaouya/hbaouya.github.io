import React, { createContext, useContext, useState, useEffect } from 'react';
import { ProfileDataSchema } from './types';
import defaultData from './data.json';
import { loadCachedData, loadSheetData } from './sheetLoader';

interface ProfileDataContextType {
  data: ProfileDataSchema;
  /** true while the spreadsheet content is being fetched */
  loading: boolean;
}

const base = defaultData as ProfileDataSchema;
const ProfileDataContext = createContext<ProfileDataContextType | undefined>(undefined);

export const ProfileDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Show data.json (or the last content loaded from the sheet) right away...
  const [data, setData] = useState<ProfileDataSchema>(() => loadCachedData(base) ?? base);
  const [loading, setLoading] = useState(true);

  // ...then replace it with the current content of the spreadsheet.
  useEffect(() => {
    let alive = true;
    loadSheetData(base)
      .then((fromSheet) => {
        if (alive && fromSheet) setData(fromSheet);
      })
      .catch((e) => console.error('Failed to load content from the spreadsheet', e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <ProfileDataContext.Provider value={{ data, loading }}>
      {children}
    </ProfileDataContext.Provider>
  );
};

export const useProfileData = (): ProfileDataContextType => {
  const context = useContext(ProfileDataContext);
  if (!context) {
    throw new Error('useProfileData must be used within a ProfileDataProvider');
  }
  return context;
};
