import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type Language = 'sq' | 'en';

interface Translations {
  [key: string]: {
    sq: string;
    en: string;
  };
}

const translations: Translations = {
  // Navigation
  dashboard: { sq: 'Paneli Kryesor', en: 'Dashboard' },
  schedule: { sq: 'Orari', en: 'Schedule' },
  leaveRequest: { sq: 'Kërkesë Leje', en: 'Leave Request' },
  myLeaves: { sq: 'Lejet e Mia', en: 'My Leaves' },
  calendar: { sq: 'Kalendari', en: 'Calendar' },
  leaveBalance: { sq: 'Bilanci i Lejeve', en: 'Leave Balance' },
  laboratoryBookings: { sq: 'Rezervimi Laboratorëve', en: 'Laboratory Bookings' },
  messages: { sq: 'Mesazhet', en: 'Messages' },
  documents: { sq: 'Dokumentet', en: 'Documents' },
  profile: { sq: 'Profili', en: 'Profile' },
  logout: { sq: 'Dilni', en: 'Logout' },
  login: { sq: 'Hyni', en: 'Login' },
  signup: { sq: 'Regjistrohu', en: 'Sign Up' },
  
  // Admin
  adminDashboard: { sq: 'Paneli Admin', en: 'Admin Dashboard' },
  leaveApproval: { sq: 'Miratimi i Lejeve', en: 'Leave Approval' },
  scheduleManagement: { sq: 'Menaxhimi i Orarit', en: 'Schedule Management' },
  substitutionManagement: { sq: 'Menaxhimi i Zëvendësimeve', en: 'Substitution Management' },
  teachersManagement: { sq: 'Menaxhimi i Mësuesve', en: 'Teachers Management' },
  analytics: { sq: 'Analitika', en: 'Analytics' },
  auditLog: { sq: 'Regjistri i Auditimit', en: 'Audit Log' },
  importTeachers: { sq: 'Importo Mësues', en: 'Import Teachers' },
  
  // Common
  save: { sq: 'Ruaj', en: 'Save' },
  cancel: { sq: 'Anulo', en: 'Cancel' },
  edit: { sq: 'Ndrysho', en: 'Edit' },
  delete: { sq: 'Fshi', en: 'Delete' },
  add: { sq: 'Shto', en: 'Add' },
  search: { sq: 'Kërko', en: 'Search' },
  filter: { sq: 'Filtro', en: 'Filter' },
  export: { sq: 'Eksporto', en: 'Export' },
  import: { sq: 'Importo', en: 'Import' },
  loading: { sq: 'Duke ngarkuar...', en: 'Loading...' },
  error: { sq: 'Gabim', en: 'Error' },
  success: { sq: 'Sukses', en: 'Success' },
  confirm: { sq: 'Konfirmo', en: 'Confirm' },
  back: { sq: 'Kthehu', en: 'Back' },
  
  // Status
  pending: { sq: 'Në Pritje', en: 'Pending' },
  approved: { sq: 'Miratuar', en: 'Approved' },
  rejected: { sq: 'Refuzuar', en: 'Rejected' },
  
  // Days
  monday: { sq: 'E Hënë', en: 'Monday' },
  tuesday: { sq: 'E Martë', en: 'Tuesday' },
  wednesday: { sq: 'E Mërkurë', en: 'Wednesday' },
  thursday: { sq: 'E Enjte', en: 'Thursday' },
  friday: { sq: 'E Premte', en: 'Friday' },
  
  // Lesson types
  theory: { sq: 'Teorike', en: 'Theory' },
  practice: { sq: 'Praktike', en: 'Practice' },
  practiceSplit: { sq: 'Praktike e Ndarë', en: 'Split Practice' },
  
  // Profile
  basicInfo: { sq: 'Informacion Bazik', en: 'Basic Information' },
  biography: { sq: 'Biografia', en: 'Biography' },
  qualifications: { sq: 'Kualifikimet', en: 'Qualifications' },
  workHistory: { sq: 'Historiku i Punës', en: 'Work History' },
  availability: { sq: 'Disponueshmëria', en: 'Availability' },
  
  // Messages
  noDataFound: { sq: 'Nuk u gjetën të dhëna', en: 'No data found' },
  selectClass: { sq: 'Zgjidhni klasën', en: 'Select class' },
  selectTeacher: { sq: 'Zgjidhni mësuesin', en: 'Select teacher' },
  
  // Footer
  createdBy: { sq: 'Krijuar nga', en: 'Created by' },
  
  // About
  aboutSystem: { sq: 'Rreth Sistemit', en: 'About System' },
  systemDescription: { sq: 'Sistemi i Menaxhimit të Orarit', en: 'Schedule Management System' },
  
  // Export
  exportToExcel: { sq: 'Eksporto në Excel', en: 'Export to Excel' },
  exportToPDF: { sq: 'Eksporto në PDF', en: 'Export to PDF' },
  
  // Audit Log
  action: { sq: 'Veprim', en: 'Action' },
  user: { sq: 'Përdorues', en: 'User' },
  timestamp: { sq: 'Koha', en: 'Timestamp' },
  details: { sq: 'Detaje', en: 'Details' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem('language');
    return (stored as Language) || 'sq';
  });

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);

  const t = (key: string): string => {
    const translation = translations[key];
    if (!translation) {
      console.warn(`Translation missing for key: ${key}`);
      return key;
    }
    return translation[language];
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
