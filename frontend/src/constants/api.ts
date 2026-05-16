export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001/api';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3001';

export const UC_CAMPUSES = [
  { key: 'UCLA', label: 'UC Los Angeles', shortName: 'UCLA', color: '#2774AE' },
  { key: 'UCB', label: 'UC Berkeley', shortName: 'Berkeley', color: '#003262' },
  { key: 'UCSD', label: 'UC San Diego', shortName: 'UCSD', color: '#00629B' },
  { key: 'UCSB', label: 'UC Santa Barbara', shortName: 'UCSB', color: '#003660' },
  { key: 'UCI', label: 'UC Irvine', shortName: 'UCI', color: '#255799' },
  { key: 'UCD', label: 'UC Davis', shortName: 'UC Davis', color: '#002855' },
  { key: 'UCSC', label: 'UC Santa Cruz', shortName: 'UCSC', color: '#003C6C' },
  { key: 'UCR', label: 'UC Riverside', shortName: 'UCR', color: '#002147' },
  { key: 'UCM', label: 'UC Merced', shortName: 'UC Merced', color: '#004990' },
];

export const MAJORS_BY_CATEGORY: Record<string, string[]> = {
  'Computer Science': ['Computer Science', 'Software Engineering', 'Data Science', 'Cybersecurity', 'AI & Machine Learning', 'Computer Engineering', 'Information Systems'],
  'Biology': ['Biology', 'Biochemistry', 'Molecular Biology', 'Neuroscience', 'Microbiology', 'Genetics', 'Ecology'],
  'Chemistry': ['Chemistry', 'Chemical Engineering', 'Materials Science'],
  'Physics': ['Physics', 'Astrophysics', 'Applied Physics', 'Engineering Physics'],
  'Mathematics': ['Mathematics', 'Applied Mathematics', 'Statistics'],
  'Economics': ['Economics', 'Business Economics', 'Finance', 'Econometrics'],
  'Psychology': ['Psychology', 'Cognitive Science', 'Behavioral Science'],
  'Political Science': ['Political Science', 'International Relations', 'Public Policy'],
  'Engineering': ['Mechanical Engineering', 'Civil Engineering', 'Electrical Engineering', 'Aerospace Engineering', 'Biomedical Engineering'],
  'Humanities': ['History', 'Philosophy', 'English Literature', 'Linguistics', 'Art History'],
  'Social Sciences': ['Sociology', 'Anthropology', 'Communication Studies', 'Geography'],
  'Business': ['Business Administration', 'Marketing', 'Management', 'Accounting', 'Entrepreneurship'],
  'Medicine & Health': ['Pre-Medicine', 'Public Health', 'Nursing', 'Kinesiology', 'Nutrition'],
  'Environmental Science': ['Environmental Science', 'Marine Biology', 'Conservation Biology', 'Ecology'],
  'Arts': ['Fine Art', 'Graphic Design', 'Film & Media Studies', 'Music', 'Theater', 'Architecture'],
};

export const GRADUATION_YEARS = [2025, 2026, 2027, 2028, 2029, 2030];
