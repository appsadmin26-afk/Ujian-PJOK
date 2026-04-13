/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Toaster } from './components/ui/sonner';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { doc, getDoc, onSnapshot, collection } from 'firebase/firestore';
import { ExamSettings, ExamProgress, ExamResult } from './types';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';
import LandingPage from './components/LandingPage';
import LoginForm from './components/LoginForm';
import ExamView from './components/ExamView';
import AdminDashboard from './components/AdminDashboard';
import ResultPage from './components/ResultPage';
import { motion, AnimatePresence } from 'framer-motion';

export default function App() {
  const [view, setView] = useState<'landing' | 'login' | 'exam' | 'admin' | 'result'>('landing');
  const [settings, setSettings] = useState<ExamSettings | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProgress, setCurrentProgress] = useState<ExamProgress | null>(null);
  const [lastResult, setLastResult] = useState<ExamResult | null>(null);
  const [customQuestions, setCustomQuestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Listen for auth changes
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsLoading(false);
    });

    // Listen for settings
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'general'), (doc) => {
      if (doc.exists()) {
        setSettings(doc.data() as ExamSettings);
      } else {
        // Default settings if none exist
        setSettings({
          exam_title: 'Sistem Ujian Online PJOK',
          exam_subtitle: 'Sumatif Akhir Jenjang',
          questions_per_packet: 50,
          duration: 120,
          exam_date: '',
          kkm_vii: 75,
          kkm_viii: 75,
          kkm_ix: 75,
          bobot_nilai: 100
        });
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'settings/general');
    });

    // Listen for custom questions
    const unsubscribeQuestions = onSnapshot(collection(db, 'questions'), (snap) => {
      setCustomQuestions(snap.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'questions');
    });

    return () => {
      unsubscribeAuth();
      unsubscribeSettings();
      unsubscribeQuestions();
    };
  }, []);

  const handleStartExam = (progress: ExamProgress) => {
    setCurrentProgress(progress);
    setView('exam');
  };

  const handleFinishExam = (result: ExamResult) => {
    setLastResult(result);
    setView('result');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 font-sans text-blue-900">
      <AnimatePresence mode="wait">
        {view === 'landing' && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <LandingPage onStart={() => setView('login')} onAdmin={() => setView('admin')} settings={settings} />
          </motion.div>
        )}
        {view === 'login' && (
          <motion.div key="login" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <LoginForm onBack={() => setView('landing')} onStart={handleStartExam} settings={settings} />
          </motion.div>
        )}
        {view === 'exam' && currentProgress && (
          <motion.div key="exam" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ExamView 
              progress={currentProgress} 
              settings={settings!} 
              onFinish={handleFinishExam} 
              customQuestions={customQuestions}
            />
          </motion.div>
        )}
        {view === 'result' && lastResult && (
          <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <ResultPage result={lastResult} onBack={() => setView('landing')} />
          </motion.div>
        )}
        {view === 'admin' && (
          <motion.div key="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <AdminDashboard onBack={() => setView('landing')} settings={settings} />
          </motion.div>
        )}
      </AnimatePresence>
      <Toaster position="top-center" />
    </div>
  );
}
