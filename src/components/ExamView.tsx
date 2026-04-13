import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { ScrollArea } from './ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { ExamProgress, ExamSettings, Question, ExamResult } from '../types';
import { ALL_QUESTIONS } from '../data/questions';
import { db } from '../lib/firebase';
import { doc, updateDoc, setDoc, serverTimestamp, collection, addDoc, getDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Grid, 
  AlertTriangle, 
  Type, 
  RotateCcw, 
  CheckCircle2,
  HelpCircle,
  ShieldCheck
} from 'lucide-react';

interface ExamViewProps {
  progress: ExamProgress;
  settings: ExamSettings;
  onFinish: (result: ExamResult) => void;
  customQuestions: Question[];
}

export default function ExamView({ progress, settings, onFinish, customQuestions }: ExamViewProps) {
  const [currentIdx, setCurrentIdx] = useState(progress.last_question_index || 0);
  const [answers, setAnswers] = useState<Record<string, string>>(progress.answers || {});
  const [doubts, setDoubts] = useState<string[]>(progress.doubts || []);
  const [timeLeft, setTimeLeft] = useState(progress.time_left);
  const [warningCount, setWarningCount] = useState(progress.warning_count || 0);
  const [showWarning, setShowWarning] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [showRules, setShowRules] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Filter questions based on tingkat and packet (simulated packet by shuffling or selecting)
  const [questions, setQuestions] = useState<Question[]>([]);

  useEffect(() => {
    // Combine static and custom questions
    const allQuestions = [...ALL_QUESTIONS, ...customQuestions];
    // Filter questions for the specific tingkat and packet
    const filtered = allQuestions.filter(q => 
      q.tingkat === progress.tingkat && 
      (q.paket === progress.packet || q.paket === 'Semua')
    );
    // Select a subset based on settings.questions_per_packet
    const limit = settings.questions_per_packet || 50;
    setQuestions(filtered.slice(0, limit));
  }, [progress.tingkat, progress.packet, settings.questions_per_packet, customQuestions]);

  // Timer logic
  useEffect(() => {
    if (showRules) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showRules]);

  // Tab switching detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !showRules) {
        setWarningCount(prev => {
          const next = prev + 1;
          if (next >= 5) {
            // Auto-submit or lock
            handleSubmit();
          } else {
            setShowWarning(true);
          }
          return next;
        });
      }
    };

    const handleBlur = () => {
      if (!showRules) {
        // Similar to visibility change but more sensitive
        // We can use a small timeout to avoid false positives
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [showRules]);

  // Auto-save logic
  useEffect(() => {
    const saveInterval = setInterval(async () => {
      if (!progress.id || showRules) return;
      try {
        await updateDoc(doc(db, 'progress', progress.id), {
          answers_json: JSON.stringify(answers),
          doubts: doubts,
          last_question_index: currentIdx,
          time_left: timeLeft,
          warning_count: warningCount,
          last_updated: serverTimestamp()
        });
      } catch (err) {
        console.error('Failed to auto-save', err);
      }
    }, 10000);
    return () => clearInterval(saveInterval);
  }, [answers, doubts, currentIdx, timeLeft, warningCount, progress.id, showRules]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleAnswer = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const toggleDoubt = (questionId: string) => {
    setDoubts(prev => 
      prev.includes(questionId) ? prev.filter(id => id !== questionId) : [...prev, questionId]
    );
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    
    try {
      // Double check database status to prevent duplicates from multiple tabs/refreshes
      if (progress.id) {
        const pRef = doc(db, 'progress', progress.id);
        const pSnap = await getDoc(pRef);
        if (pSnap.exists() && pSnap.data().status === 'selesai') {
          toast.error('Ujian ini sudah dikumpulkan.');
          setIsSubmitting(false);
          return;
        }
      }

      // Calculate score
      let correct = 0;
      questions.forEach(q => {
        if (answers[q.id] === q.correct_answer) {
          correct++;
        }
      });
      
      const total = questions.length;
      const rawScore = (correct / total) * (settings.bobot_nilai || 100);
      const score = Math.round(rawScore * 100) / 100;
      
      const kkm = progress.tingkat === 'VII' ? settings.kkm_vii : (progress.tingkat === 'VIII' ? settings.kkm_viii : settings.kkm_ix);
      const status = score >= kkm ? 'Lulus' : 'Tidak Lulus';

      const result: ExamResult = {
        student_name: progress.student_name,
        tingkat: progress.tingkat,
        kelas: progress.kelas,
        score,
        correct_count: correct,
        total_questions: total,
        packet: progress.packet,
        submitted_at: serverTimestamp(),
        answers,
        status
      };

      try {
        await addDoc(collection(db, 'results'), result);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'results');
        return;
      }
      
      // Delete progress
      if (progress.id) {
        try {
          await updateDoc(doc(db, 'progress', progress.id), { status: 'selesai' });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `progress/${progress.id}`);
          return;
        }
      }

      onFinish(result);
    } catch (err) {
      console.error(err);
      toast.error('Gagal mengumpulkan ujian. Silakan coba lagi.');
      setIsSubmitting(false);
    }
  };

  if (questions.length === 0) return <div>Loading questions...</div>;

  const currentQuestion = questions[currentIdx];
  const isAnswered = !!answers[currentQuestion.id];
  const isDoubt = doubts.includes(currentQuestion.id);

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-4">
          <div className="hidden md:block">
            <h2 className="font-bold text-blue-900">{settings.exam_title}</h2>
            <p className="text-xs text-slate-500">{progress.student_name} • Kelas {progress.tingkat}-{progress.kelas}</p>
          </div>
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            Paket {progress.packet}
          </Badge>
        </div>

        <div className="flex items-center gap-3">
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-full font-mono font-bold transition-colors",
            timeLeft < 300 ? "bg-red-100 text-red-600 animate-pulse" : "bg-slate-100 text-slate-700"
          )}>
            <Clock className="h-4 w-4" />
            {formatTime(timeLeft)}
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowGrid(true)} className="hidden sm:flex gap-2">
            <Grid className="h-4 w-4" /> Navigasi
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4 md:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-sm font-medium text-slate-500">Soal Nomor</span>
              <h3 className="text-3xl font-bold text-blue-900">{currentIdx + 1} <span className="text-lg text-slate-400 font-normal">/ {questions.length}</span></h3>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setFontSize(prev => Math.max(12, prev - 2))} title="Perkecil Font">
                <Type className="h-4 w-4" />-
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setFontSize(16)} title="Reset Font">
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setFontSize(prev => Math.min(24, prev + 2))} title="Perbesar Font">
                <Type className="h-5 w-5" />+
              </Button>
            </div>
          </div>

          <Card className="border-none shadow-lg overflow-hidden">
            <div className="bg-blue-600 h-1.5 w-full">
              <motion.div 
                className="bg-blue-400 h-full" 
                initial={{ width: 0 }}
                animate={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
              />
            </div>
            <CardHeader className="bg-white border-b border-slate-50">
              <div className="flex items-center gap-2 mb-2">
                <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none">{currentQuestion.kategori}</Badge>
                <Badge variant="outline" className="text-slate-500">{currentQuestion.type}</Badge>
              </div>
              <div style={{ fontSize: `${fontSize}px` }} className="text-slate-800 leading-relaxed font-medium">
                {currentQuestion.question}
              </div>
              {currentQuestion.image_url && (
                <div className="mt-4 rounded-xl overflow-hidden border border-slate-100">
                  <img src={currentQuestion.image_url} alt="Soal" className="max-h-64 mx-auto object-contain" referrerPolicy="no-referrer" />
                </div>
              )}
            </CardHeader>
            <CardContent className="p-6 bg-slate-50/50">
              {currentQuestion.type === 'PG' && (
                <RadioGroup 
                  value={answers[currentQuestion.id] || ''} 
                  onValueChange={(val) => handleAnswer(currentQuestion.id, val)}
                  className="space-y-3"
                >
                  {currentQuestion.options?.map((opt, i) => (
                    <div key={i} className="flex items-center">
                      <RadioGroupItem value={opt} id={`opt-${i}`} className="peer sr-only" />
                      <Label 
                        htmlFor={`opt-${i}`}
                        className={cn(
                          "flex items-center w-full p-4 rounded-xl border-2 transition-all cursor-pointer",
                          answers[currentQuestion.id] === opt 
                            ? "bg-blue-600 border-blue-600 text-white shadow-md" 
                            : "bg-white border-slate-100 hover:border-blue-200 text-slate-700"
                        )}
                      >
                        <span className={cn(
                          "w-8 h-8 flex items-center justify-center rounded-full mr-4 font-bold text-sm",
                          answers[currentQuestion.id] === opt ? "bg-white/20" : "bg-slate-100"
                        )}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span style={{ fontSize: `${fontSize}px` }}>{opt}</span>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              )}

              {currentQuestion.type === 'BS' && (
                <div className="grid grid-cols-2 gap-4">
                  {['Benar', 'Salah'].map((opt) => (
                    <Button
                      key={opt}
                      variant="outline"
                      className={cn(
                        "h-24 text-xl font-bold rounded-2xl border-2 transition-all",
                        answers[currentQuestion.id] === opt 
                          ? "bg-blue-600 border-blue-600 text-white hover:bg-blue-700 hover:text-white" 
                          : "bg-white border-slate-100 hover:border-blue-200"
                      )}
                      onClick={() => handleAnswer(currentQuestion.id, opt)}
                    >
                      {opt}
                    </Button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'Cocok' && (
                <div className="p-4 bg-white rounded-xl border-2 border-dashed border-slate-200 text-center">
                  <HelpCircle className="h-12 w-12 text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-500">Fitur mencocokkan sedang dikembangkan.</p>
                  <Button variant="link" onClick={() => handleAnswer(currentQuestion.id, 'Cocok')}>Tandai Selesai</Button>
                </div>
              )}
            </CardContent>
            <CardFooter className="bg-white border-t border-slate-100 p-4 flex items-center justify-between">
              <Button 
                variant="outline" 
                className={cn(
                  "gap-2 rounded-lg",
                  isDoubt ? "bg-amber-500 text-white hover:bg-amber-600 border-amber-500" : "text-slate-500"
                )}
                onClick={() => toggleDoubt(currentQuestion.id)}
              >
                <AlertTriangle className="h-4 w-4" />
                {isDoubt ? "Ragu-Ragu" : "Tandai Ragu"}
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-400 hidden sm:inline">
                  {isAnswered ? "Sudah dijawab" : "Belum dijawab"}
                </span>
                {isAnswered && <CheckCircle2 className="h-5 w-5 text-green-500" />}
              </div>
            </CardFooter>
          </Card>
        </div>
      </main>

      {/* Footer Navigation */}
      <footer className="bg-white border-t border-slate-200 p-4 flex items-center justify-between shadow-lg">
        <Button 
          variant="ghost" 
          disabled={currentIdx === 0} 
          onClick={() => setCurrentIdx(prev => prev - 1)}
          className="gap-2"
        >
          <ChevronLeft className="h-5 w-5" /> Sebelumnya
        </Button>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setShowGrid(true)} className="sm:hidden">
            <Grid className="h-5 w-5" />
          </Button>
          {currentIdx === questions.length - 1 ? (
            <Button 
              className="bg-green-600 hover:bg-green-700 text-white px-8 rounded-lg shadow-lg shadow-green-100"
              onClick={() => setShowGrid(true)}
            >
              Kumpulkan
            </Button>
          ) : (
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 rounded-lg shadow-lg shadow-blue-100 gap-2"
              onClick={() => setCurrentIdx(prev => prev + 1)}
            >
              Selanjutnya <ChevronRight className="h-5 w-5" />
            </Button>
          )}
        </div>
      </footer>

      {/* Warning Dialog */}
      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent className="sm:max-w-md border-none shadow-2xl">
          <DialogHeader>
            <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="h-10 w-10 text-red-600" />
            </div>
            <DialogTitle className="text-center text-2xl font-bold text-red-600">Peringatan Keamanan!</DialogTitle>
            <DialogDescription className="text-center text-slate-600 text-lg">
              Anda terdeteksi berpindah tab atau aplikasi. Ini adalah peringatan ke-<strong>{warningCount}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-red-50 rounded-xl border border-red-100 text-sm text-red-700">
            <p className="font-bold mb-1">PENTING:</p>
            <p>Sistem mencatat setiap pelanggaran. Pada peringatan ke-5, ujian Anda akan otomatis dikumpulkan dan dibatalkan.</p>
          </div>
          <DialogFooter>
            <Button className="w-full bg-red-600 hover:bg-red-700 py-6 text-lg" onClick={() => setShowWarning(false)}>
              Saya Mengerti, Lanjutkan Ujian
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Grid Navigation Dialog */}
      <Dialog open={showGrid} onOpenChange={setShowGrid}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 border-none shadow-2xl overflow-hidden">
          <DialogHeader className="p-4 sm:p-6 bg-slate-50 border-b">
            <DialogTitle className="text-xl sm:text-2xl font-bold text-blue-900">Navigasi Soal</DialogTitle>
            <DialogDescription className="text-sm">Klik nomor soal untuk berpindah halaman.</DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 p-4 sm:p-6">
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2 sm:gap-3">
              {questions.map((q, i) => {
                const answered = !!answers[q.id];
                const doubt = doubts.includes(q.id);
                return (
                  <Button
                    key={q.id}
                    variant="outline"
                    className={cn(
                      "aspect-square h-auto w-full font-bold transition-all p-0 flex items-center justify-center",
                      currentIdx === i ? "ring-2 ring-blue-600 ring-offset-2" : "",
                      doubt ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600" :
                      answered ? "bg-green-600 text-white border-green-600 hover:bg-green-700" :
                      "bg-white text-slate-400 border-slate-200 hover:border-blue-400"
                    )}
                    onClick={() => {
                      setCurrentIdx(i);
                      setShowGrid(false);
                    }}
                  >
                    {i + 1}
                  </Button>
                );
              })}
            </div>
            
            <div className="mt-8 flex flex-wrap gap-6 justify-center">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <div className="w-4 h-4 bg-green-600 rounded"></div> Sudah Dijawab
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <div className="w-4 h-4 bg-amber-500 rounded"></div> Ragu-Ragu
              </div>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <div className="w-4 h-4 bg-white border border-slate-200 rounded"></div> Belum Dijawab
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="p-6 bg-slate-50 border-t">
            <Button variant="outline" onClick={() => setShowGrid(false)}>Tutup</Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700" 
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Mengumpulkan...' : 'Kumpulkan Ujian Sekarang'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rules Modal */}
      <Dialog open={showRules} onOpenChange={setShowRules}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 border-none shadow-2xl overflow-hidden">
          <DialogHeader className="p-8 bg-blue-600 text-white">
            <DialogTitle className="text-3xl font-bold">Panduan & Peraturan Ujian</DialogTitle>
            <DialogDescription className="text-blue-100 text-lg">
              Mohon baca dengan teliti sebelum memulai ujian.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="flex-1 p-8">
            <div className="space-y-6 text-slate-700">
              <section className="space-y-3">
                <h4 className="font-bold text-lg flex items-center gap-2 text-blue-900">
                  <ShieldCheck className="h-5 w-5 text-blue-600" /> Integritas Akademik
                </h4>
                <p>Ujian ini dilengkapi dengan sistem deteksi kecurangan. Dilarang keras membuka tab lain, mencari jawaban di internet, atau bekerja sama dengan orang lain.</p>
                <p className="text-sm text-slate-500">Sistem akan mencatat setiap kali Anda meninggalkan halaman ujian. Pelanggaran berulang akan mengakibatkan pembatalan ujian secara otomatis.</p>
              </section>
              
              <section className="space-y-3">
                <h4 className="font-bold text-lg flex items-center gap-2 text-blue-900">
                  <Clock className="h-5 w-5 text-blue-600" /> Waktu Pengerjaan
                </h4>
                <p>Waktu pengerjaan adalah <strong>{settings.duration} menit</strong>. Timer akan berjalan otomatis setelah Anda menekan tombol "Mulai". Ujian akan otomatis dikumpulkan saat waktu habis.</p>
                <p className="text-sm text-slate-500">Pastikan Anda mengumpulkan ujian sebelum waktu habis untuk menghindari kegagalan sinkronisasi data.</p>
              </section>

              <section className="space-y-3">
                <h4 className="font-bold text-lg flex items-center gap-2 text-blue-900">
                  <Grid className="h-5 w-5 text-blue-600" /> Navigasi & Fitur
                </h4>
                <ul className="list-disc list-inside space-y-1">
                  <li>Gunakan tombol "Tandai Ragu" jika belum yakin dengan jawaban.</li>
                  <li>Anda dapat mengubah ukuran font menggunakan tombol +/- di bagian atas.</li>
                  <li>Gunakan menu navigasi untuk melihat status semua soal.</li>
                  <li>Warna Hijau: Sudah dijawab, Kuning: Ragu-ragu, Putih: Belum dijawab.</li>
                </ul>
              </section>

              <section className="space-y-3">
                <h4 className="font-bold text-lg flex items-center gap-2 text-blue-900">
                  <AlertTriangle className="h-5 w-5 text-blue-600" /> Kendala Teknis
                </h4>
                <p>Jika terjadi kendala teknis seperti mati lampu atau putus koneksi, jangan panik. Anda dapat masuk kembali menggunakan NISN yang sama untuk melanjutkan progres terakhir.</p>
              </section>

              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-sm">
                <strong>Catatan Penting:</strong> Pastikan baterai perangkat Anda mencukupi dan koneksi internet stabil. Jika terjadi kendala teknis, segera hubungi pengawas ujian di ruangan Anda.
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="p-8 bg-slate-50 border-t">
            <Button className="w-full bg-blue-600 hover:bg-blue-700 py-8 text-xl font-bold rounded-2xl shadow-xl shadow-blue-100" onClick={() => setShowRules(false)}>
              SAYA SIAP, MULAI UJIAN
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
