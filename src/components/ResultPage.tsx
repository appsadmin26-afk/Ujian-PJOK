import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from './ui/card';
import { Badge } from './ui/badge';
import { ExamResult } from '../types';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Trophy, ArrowLeft } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '../lib/utils';

interface ResultPageProps {
  result: ExamResult;
  onBack: () => void;
}

export default function ResultPage({ result, onBack }: ResultPageProps) {
  const isLulus = result.status === 'Lulus';

  return (
    <div className="min-h-screen flex items-center justify-center p-2 sm:p-4 bg-slate-50">
      <Card className="w-full max-w-2xl shadow-2xl border-none overflow-hidden flex flex-col max-h-[95vh]">
        <div className={cn(
          "h-2 sm:h-3 w-full shrink-0",
          isLulus ? "bg-green-500" : "bg-red-500"
        )} />
        
        <ScrollArea className="flex-1">
          <CardHeader className="text-center space-y-3 sm:space-y-4 p-4 sm:p-8">
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', damping: 12 }}
              className="mx-auto"
            >
              {isLulus ? (
                <div className="w-16 h-16 sm:w-24 sm:h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <Trophy className="h-8 w-8 sm:h-12 sm:w-12 text-green-600" />
                </div>
              ) : (
                <div className="w-16 h-16 sm:w-24 sm:h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto">
                  <XCircle className="h-8 w-8 sm:h-12 sm:w-12 text-red-600" />
                </div>
              )}
            </motion.div>
            
            <div className="space-y-1 sm:space-y-2">
              <CardTitle className="text-2xl sm:text-4xl font-bold text-slate-900">
                {isLulus ? 'Selamat!' : 'Tetap Semangat!'}
              </CardTitle>
              <CardDescription className="text-sm sm:text-lg">
                {isLulus 
                  ? 'Anda telah berhasil menyelesaikan ujian dengan hasil yang memuaskan.' 
                  : 'Hasil ujian Anda belum mencapai KKM. Silakan hubungi Guru PJOK untuk jadwal remedial.'}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="px-4 sm:px-8 pb-4 sm:pb-8 space-y-4 sm:space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
              <div className="p-4 sm:p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-xs sm:text-sm font-medium text-slate-500">Nilai Akhir</span>
                <div className="text-3xl sm:text-5xl font-black text-blue-900">{result.score}</div>
                <Badge className={cn(
                  "mt-1 sm:mt-2",
                  isLulus ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-red-100 text-red-700 hover:bg-red-100"
                )}>
                  {result.status}
                </Badge>
              </div>

              <div className="p-4 sm:p-6 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 sm:space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Benar</span>
                  <span className="font-bold text-green-600">{result.correct_count} Soal</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Total Soal</span>
                  <span className="font-bold text-slate-700">{result.total_questions} Soal</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Paket</span>
                  <span className="font-bold text-blue-600">Paket {result.packet}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 sm:space-y-4 p-4 sm:p-6 bg-blue-50/50 rounded-2xl border border-blue-100">
              <h4 className="font-bold text-blue-900 flex items-center gap-2 text-sm sm:text-base">
                <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" /> Detail Peserta
              </h4>
              <div className="grid grid-cols-2 gap-y-1 sm:gap-y-2 text-xs sm:text-sm">
                <span className="text-slate-500">Nama Lengkap:</span>
                <span className="font-semibold text-slate-800">{result.student_name}</span>
                <span className="text-slate-500">Tingkat / Kelas:</span>
                <span className="font-semibold text-slate-800">{result.tingkat} - {result.kelas}</span>
                <span className="text-slate-500">Waktu Selesai:</span>
                <span className="font-semibold text-slate-800">
                  {result.submitted_at?.toDate ? result.submitted_at.toDate().toLocaleString() : new Date().toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </ScrollArea>

        <CardFooter className="bg-slate-50 p-4 sm:p-8 flex justify-center shrink-0">
          <Button 
            className="w-full max-w-md bg-blue-600 hover:bg-blue-700 text-white gap-2 py-6 sm:py-8 rounded-xl sm:rounded-2xl shadow-xl shadow-blue-100 text-base sm:text-lg font-bold" 
            onClick={onBack}
          >
            <ArrowLeft className="h-5 w-5 sm:h-6 sm:w-6" /> Kembali ke Beranda
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
