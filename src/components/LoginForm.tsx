import React, { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { ExamSettings, ExamProgress, Tingkat } from '../types';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, setDoc, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { toast } from 'sonner';
import { ArrowLeft, User, School, Hash, BookOpen } from 'lucide-react';

interface LoginFormProps {
  onBack: () => void;
  onStart: (progress: ExamProgress) => void;
  settings: ExamSettings | null;
}

export default function LoginForm({ onBack, onStart, settings }: LoginFormProps) {
  const [nisn, setNisn] = useState('');
  const [studentData, setStudentData] = useState<any>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleCheckNisn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nisn) {
      toast.error('Mohon masukkan NISN / ID Login');
      return;
    }

    setIsLoading(true);
    try {
      const studentRef = doc(db, 'students', nisn.trim());
      const studentSnap = await getDoc(studentRef);

      if (studentSnap.exists()) {
        setStudentData(studentSnap.data());
        toast.success('Data ditemukan. Silakan konfirmasi.');
      } else {
        toast.error('NISN / ID Login tidak ditemukan. Hubungi operator.');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `students/${nisn}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentData || !isConfirmed) {
      toast.error('Mohon konfirmasi data Anda');
      return;
    }

    setIsLoading(true);
    try {
      const { name, tingkat, kelas } = studentData;
      
      // Check for existing result
      const resultsRef = collection(db, 'results');
      const qResult = query(
        resultsRef, 
        where('student_name', '==', name.trim()),
        where('tingkat', '==', tingkat),
        where('kelas', '==', kelas)
      );
      
      const resultSnap = await getDocs(qResult);
      if (!resultSnap.empty) {
        toast.error('Anda sudah menyelesaikan ujian ini.');
        setIsLoading(false);
        return;
      }

      // Check for existing progress
      const progressId = `${name.trim().replace(/\s+/g, '-')}-${tingkat}-${kelas}`;
      const progressRef = doc(db, 'progress', progressId);
      const progressSnap = await getDoc(progressRef);

      if (progressSnap.exists()) {
        const existingData = progressSnap.data() as ExamProgress;
        toast.success('Melanjutkan ujian yang tertunda...');
        onStart({ ...existingData, id: progressId });
        return;
      }

      // Create new progress
      const packets = ['A', 'B', 'C', 'D'];
      const randomPacket = packets[Math.floor(Math.random() * packets.length)];
      
      const newProgress: ExamProgress = {
        student_name: name.trim(),
        tingkat: tingkat as Tingkat,
        kelas,
        packet: randomPacket,
        status: 'sedang_mengerjakan',
        answers: {},
        doubts: [],
        last_question_index: 0,
        time_left: (settings?.duration || 120) * 60,
        warning_count: 0,
        last_updated: serverTimestamp()
      };

      await setDoc(progressRef, newProgress);
      onStart({ ...newProgress, id: progressId });
      toast.success('Berhasil masuk. Selamat mengerjakan!');
    } catch (error) {
      console.error(error);
      toast.error('Terjadi kesalahan saat masuk.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-none">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2 mb-2">
            <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <CardTitle className="text-2xl font-bold text-blue-900">Login Peserta</CardTitle>
          </div>
          <CardDescription>Masukkan NISN / ID Login Anda untuk memulai ujian.</CardDescription>
        </CardHeader>
        
        {!studentData ? (
          <form onSubmit={handleCheckNisn}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nisn" className="flex items-center gap-2">
                  <Hash className="h-4 w-4 text-blue-500" /> NISN / ID Login
                </Label>
                <Input 
                  id="nisn" 
                  placeholder="Contoh: 12345678" 
                  value={nisn}
                  onChange={(e) => setNisn(e.target.value)}
                  className="rounded-lg border-blue-100 focus:ring-blue-500 py-6 text-lg"
                  required
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 py-6 rounded-xl text-lg shadow-lg shadow-blue-100"
                disabled={isLoading}
              >
                {isLoading ? 'Mengecek...' : 'Cek Data'}
              </Button>
            </CardFooter>
          </form>
        ) : (
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Konfirmasi Data:</h4>
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Nama:</span>
                    <span className="text-sm font-bold text-slate-900">{studentData.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Tingkat:</span>
                    <span className="text-sm font-bold text-slate-900">Kelas {studentData.tingkat}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-slate-500">Kelas:</span>
                    <span className="text-sm font-bold text-slate-900">{studentData.kelas}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input 
                  type="checkbox" 
                  id="confirm" 
                  checked={isConfirmed} 
                  onChange={(e) => setIsConfirmed(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <Label htmlFor="confirm" className="text-sm font-medium text-slate-700 cursor-pointer">
                  Saya menyatakan data di atas adalah benar.
                </Label>
              </div>

              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-800">
                  <BookOpen className="h-4 w-4" /> Informasi Ujian
                </div>
                <ul className="text-xs text-blue-600 space-y-1 list-disc list-inside">
                  <li>Waktu pengerjaan: {settings?.duration || 120} menit</li>
                  <li>Dilarang berpindah tab selama ujian</li>
                </ul>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button 
                type="submit" 
                className="w-full bg-blue-600 hover:bg-blue-700 py-6 rounded-xl text-lg shadow-lg shadow-blue-100"
                disabled={isLoading || !isConfirmed}
              >
                {isLoading ? 'Memproses...' : 'Mulai Ujian'}
              </Button>
              <Button variant="ghost" type="button" className="w-full text-slate-500" onClick={() => { setStudentData(null); setIsConfirmed(false); }}>
                Bukan data saya? Kembali
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}

