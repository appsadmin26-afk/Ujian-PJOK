import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { ExamSettings } from '../types';
import { GraduationCap, ShieldCheck, Clock, Users } from 'lucide-react';

interface LandingPageProps {
  onStart: () => void;
  onAdmin: () => void;
  settings: ExamSettings | null;
}

export default function LandingPage({ onStart, onAdmin, settings }: LandingPageProps) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-blue-600 via-blue-500 to-blue-400">
      <div className="max-w-4xl w-full space-y-8 text-center">
        <div className="space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-white/20 backdrop-blur-md rounded-2xl mb-4 overflow-hidden">
            {settings?.logo_url ? (
              <img src={settings.logo_url} alt="Logo" className="h-12 w-12 object-contain" referrerPolicy="no-referrer" />
            ) : (
              <GraduationCap className="h-12 w-12 text-white" />
            )}
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white tracking-tight">
            {settings?.exam_title || 'Sistem Ujian Online PJOK'}
          </h1>
          <p className="text-xl md:text-2xl text-blue-100 font-medium">
            {settings?.exam_subtitle || 'Sumatif Akhir Jenjang'}
          </p>
          <div className="flex flex-wrap justify-center gap-4 mt-6">
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm">
              <ShieldCheck className="h-4 w-4" />
              <span>Sistem Anti-Curang</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm">
              <Clock className="h-4 w-4" />
              <span>{settings?.duration || 120} Menit</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-white text-sm">
              <Users className="h-4 w-4" />
              <span>Semua Tingkatan</span>
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto mt-12">
          <Card className="bg-white/95 backdrop-blur shadow-2xl border-none hover:scale-105 transition-transform cursor-pointer group" onClick={onStart}>
            <CardHeader>
              <CardTitle className="text-2xl text-blue-900 group-hover:text-blue-600 transition-colors">Portal Peserta Didik</CardTitle>
              <CardDescription>Masuk untuk memulai ujian sesuai jadwal</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-lg py-6 rounded-xl shadow-lg shadow-blue-200">
                Mulai Ujian Sekarang
              </Button>
            </CardContent>
          </Card>

          <div className="mt-8 flex justify-center">
            <Button 
              variant="ghost" 
              onClick={onAdmin}
              className="text-white/60 hover:text-white hover:bg-white/10 gap-2 text-sm rounded-full px-6"
            >
              <Users className="h-4 w-4" /> Panel Admin
            </Button>
          </div>
        </div>

        <footer className="mt-16 text-blue-100 text-sm opacity-80">
          <p>© {new Date().getFullYear()} Sistem Ujian Online PJOK • Terintegrasi Cloud</p>
        </footer>
      </div>
    </div>
  );
}
