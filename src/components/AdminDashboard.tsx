import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from './ui/dialog';
import { ExamSettings, ExamProgress, ExamResult, Question, Tingkat, QuestionType, Difficulty } from '../types';
import { db, auth } from '../lib/firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, setDoc, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { toast } from 'sonner';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Database, 
  Settings as SettingsIcon, 
  LogOut, 
  Search, 
  Filter, 
  Plus, 
  Trash2, 
  Edit, 
  Printer,
  ChevronRight,
  Activity,
  CheckCircle,
  XCircle,
  BarChart3,
  ShieldCheck,
  GraduationCap,
  Trophy,
  RotateCcw,
  Download,
  Upload,
  Eye,
  Image as ImageIcon,
  Menu,
  X
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  Legend 
} from 'recharts';
import { ALL_QUESTIONS } from '../data/questions';
import { Textarea } from './ui/textarea';
import { cn } from '../lib/utils';
import { cloneElement } from 'react';

interface AdminDashboardProps {
  onBack: () => void;
  settings: ExamSettings | null;
}

export default function AdminDashboard({ onBack, settings }: AdminDashboardProps) {
  const [isLocalAdmin, setIsLocalAdmin] = useState(false);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const isAuthenticated = isLocalAdmin || isFirebaseAdmin;
  
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Confirmation Dialog State
  const [confirmConfig, setConfirmConfig] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    variant?: 'default' | 'destructive';
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
    variant: 'default'
  });

  const showConfirm = (config: Omit<typeof confirmConfig, 'open'>) => {
    setConfirmConfig({ ...config, open: true });
  };

  // Data states
  const [progressList, setProgressList] = useState<ExamProgress[]>([]);
  const [resultsList, setResultsList] = useState<ExamResult[]>([]);
  const [customQuestions, setCustomQuestions] = useState<Question[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Filter states
  const [dashboardFilter, setDashboardFilter] = useState<string>('Semua');
  const [monitoringFilterTingkat, setMonitoringFilterTingkat] = useState<string>('Semua');
  const [monitoringFilterKelas, setMonitoringFilterKelas] = useState<string>('Semua');
  const [resultsFilterTingkat, setResultsFilterTingkat] = useState<string>('Semua');
  const [resultsFilterKelas, setResultsFilterKelas] = useState<string>('Semua');
  const [kisiFilterTingkat, setKisiFilterTingkat] = useState<string>('Semua');
  const [kisiFilterKelas, setKisiFilterKelas] = useState<string>('Semua');
  const [studentsFilterTingkat, setStudentsFilterTingkat] = useState<string>('Semua');
  const [studentsFilterKelas, setStudentsFilterKelas] = useState<string>('Semua');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && user.email === 'apps.admin26@gmail.com') {
        setIsFirebaseAdmin(true);
      } else {
        setIsFirebaseAdmin(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Real-time listeners
    const unsubProgress = onSnapshot(collection(db, 'progress'), (snap) => {
      setProgressList(snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as ExamProgress));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'progress');
    });

    const unsubResults = onSnapshot(collection(db, 'results'), (snap) => {
      setResultsList(snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as ExamResult));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'results');
    });

    const unsubQuestions = onSnapshot(collection(db, 'questions'), (snap) => {
      setCustomQuestions(snap.docs.map(doc => ({ ...doc.data(), id: doc.id }) as Question));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'questions');
    });

    const unsubStudents = onSnapshot(collection(db, 'students'), (snap) => {
      setStudentsList(snap.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'students');
    });

    return () => {
      unsubProgress();
      unsubResults();
      unsubQuestions();
      unsubStudents();
    };
  }, [isAuthenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    try {
      if (password === 'pjok2026') {
        setIsLocalAdmin(true);
        return;
      }
      // Use Firebase Auth for all admin logins
      await signInWithEmailAndPassword(auth, 'apps.admin26@gmail.com', password);
      // setIsFirebaseAdmin will be set by onAuthStateChanged listener
    } catch (err) {
      toast.error('Password salah atau akun tidak terdaftar.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsLocalAdmin(false);
    setIsFirebaseAdmin(false);
    onBack();
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
        <Card className="w-full max-w-md shadow-2xl border-none">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 mb-2">
              <ShieldCheck className="h-10 w-10 text-white" />
            </div>
            <CardTitle className="text-3xl font-bold text-slate-900">Admin Panel</CardTitle>
            <CardDescription>Masukkan password untuk mengakses dashboard guru.</CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password Administrator</Label>
                <Input 
                  id="password" 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded-xl py-6 border-slate-200 focus:ring-blue-500"
                  placeholder="••••••••"
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 py-6 rounded-xl text-lg" disabled={isLoggingIn}>
                {isLoggingIn ? 'Memverifikasi...' : 'Masuk Dashboard'}
              </Button>
              <Button variant="ghost" className="w-full" onClick={onBack}>Kembali ke Beranda</Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm transition-all"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200 flex flex-col z-50 transition-transform duration-300 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
                <ShieldCheck className="text-white h-6 w-6" />
              </div>
              <div>
                <h1 className="font-bold text-slate-900 leading-tight">PJOK Admin</h1>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">Dashboard Guru</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsSidebarOpen(false)}>
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 py-4">
          <nav className="px-3 space-y-1">
            <NavItem icon={<LayoutDashboard />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} />
            <NavItem icon={<Activity />} label="Progres Ujian" active={activeTab === 'monitoring'} onClick={() => { setActiveTab('monitoring'); setIsSidebarOpen(false); }} count={progressList.filter(p => p.status === 'sedang_mengerjakan').length} />
            <NavItem icon={<Users />} label="Data Siswa" active={activeTab === 'students'} onClick={() => { setActiveTab('students'); setIsSidebarOpen(false); }} />
            <NavItem icon={<FileText />} label="Hasil Ujian" active={activeTab === 'results'} onClick={() => { setActiveTab('results'); setIsSidebarOpen(false); }} />
            <NavItem icon={<Database />} label="Bank Soal" active={activeTab === 'bank'} onClick={() => { setActiveTab('bank'); setIsSidebarOpen(false); }} />
            <NavItem icon={<Printer />} label="Kisi-Kisi" active={activeTab === 'kisi'} onClick={() => { setActiveTab('kisi'); setIsSidebarOpen(false); }} />
            <NavItem icon={<SettingsIcon />} label="Pengaturan" active={activeTab === 'settings'} onClick={() => { setActiveTab('settings'); setIsSidebarOpen(false); }} />
          </nav>
        </ScrollArea>

        <div className="p-4 border-t border-slate-100">
          <Button variant="ghost" className="w-full justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50 rounded-xl" onClick={handleLogout}>
            <LogOut className="h-5 w-5" /> Keluar
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsSidebarOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 capitalize">{activeTab.replace('-', ' ')}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-xs font-bold">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              Sistem Online
            </div>
            <Separator orientation="vertical" className="h-6" />
            <div className="text-right hidden sm:block">
              <p className="text-sm font-bold text-slate-900">Administrator</p>
              <p className="text-[10px] text-slate-500">apps.admin26@gmail.com</p>
            </div>
          </div>
        </header>

        <div className="p-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <Filter className="h-5 w-5 text-slate-400" />
                <span className="text-sm font-bold text-slate-700">Filter Dashboard:</span>
                <Select value={dashboardFilter} onValueChange={setDashboardFilter}>
                  <SelectTrigger className="w-[180px] rounded-lg">
                    <SelectValue placeholder="Pilih Tingkat" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Semua">Semua Tingkat</SelectItem>
                    <SelectItem value="VII">Tingkat VII</SelectItem>
                    <SelectItem value="VIII">Tingkat VIII</SelectItem>
                    <SelectItem value="IX">Tingkat IX</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DashboardView progress={progressList} results={resultsList} settings={settings} filter={dashboardFilter} />
            </div>
          )}
          {activeTab === 'monitoring' && (
            <MonitoringView 
              progress={progressList} 
              questions={[...ALL_QUESTIONS, ...customQuestions]}
              filterTingkat={monitoringFilterTingkat} 
              setFilterTingkat={setMonitoringFilterTingkat}
              filterKelas={monitoringFilterKelas}
              setFilterKelas={setMonitoringFilterKelas}
              showConfirm={showConfirm}
            />
          )}
          {activeTab === 'students' && (
            <StudentsView 
              students={studentsList} 
              filterTingkat={studentsFilterTingkat}
              setFilterTingkat={setStudentsFilterTingkat}
              filterKelas={studentsFilterKelas}
              setFilterKelas={setStudentsFilterKelas}
              showConfirm={showConfirm}
            />
          )}
          {activeTab === 'results' && (
            <ResultsView 
              results={resultsList} 
              settings={settings} 
              filterTingkat={resultsFilterTingkat}
              setFilterTingkat={setResultsFilterTingkat}
              filterKelas={resultsFilterKelas}
              setFilterKelas={setResultsFilterKelas}
              showConfirm={showConfirm}
            />
          )}
          {activeTab === 'bank' && <BankSoalView customQuestions={customQuestions} showConfirm={showConfirm} />}
          {activeTab === 'kisi' && (
            <KisiKisiView 
              questions={[...ALL_QUESTIONS, ...customQuestions]} 
              filterTingkat={kisiFilterTingkat}
              setFilterTingkat={setKisiFilterTingkat}
              filterKelas={kisiFilterKelas}
              setFilterKelas={setKisiFilterKelas}
            />
          )}
          {activeTab === 'settings' && <SettingsView settings={settings} />}
        </div>
      </main>

      <Dialog open={confirmConfig.open} onOpenChange={(open) => setConfirmConfig(prev => ({ ...prev, open }))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{confirmConfig.title}</DialogTitle>
            <DialogDescription>{confirmConfig.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmConfig(prev => ({ ...prev, open: false }))}>
              Batal
            </Button>
            <Button 
              variant={confirmConfig.variant === 'destructive' ? 'destructive' : 'default'}
              onClick={() => {
                confirmConfig.onConfirm();
                setConfirmConfig(prev => ({ ...prev, open: false }));
              }}
            >
              Konfirmasi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NavItem({ icon, label, active, onClick, count }: { icon: any, label: string, active: boolean, onClick: () => void, count?: number }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group",
        active ? "bg-blue-50 text-blue-600 shadow-sm" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      )}
    >
      <div className="flex items-center gap-3">
        {cloneElement(icon, { className: cn("h-5 w-5", active ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600") })}
        <span className="font-medium">{label}</span>
      </div>
      {count !== undefined && count > 0 && (
        <Badge className="bg-blue-600 text-white border-none text-[10px] h-5 min-w-[20px] flex items-center justify-center">
          {count}
        </Badge>
      )}
    </button>
  );
}

// --- SUB-VIEWS ---

function DashboardView({ progress, results, settings, filter }: { progress: ExamProgress[], results: ExamResult[], settings: ExamSettings | null, filter: string }) {
  const filteredResults = results.filter(r => filter === 'Semua' || r.tingkat === filter);
  const filteredProgress = progress.filter(p => filter === 'Semua' || p.tingkat === filter);

  const activeCount = filteredProgress.filter(p => p.status === 'sedang_mengerjakan').length;
  const totalFinished = filteredResults.length;
  const avgScore = filteredResults.length > 0 ? Math.round(filteredResults.reduce((acc, r) => acc + r.score, 0) / filteredResults.length) : 0;
  const lulusCount = filteredResults.filter(r => r.status === 'Lulus').length;
  const tidakLulusCount = filteredResults.filter(r => r.status === 'Tidak Lulus').length;
  const lulusPercent = filteredResults.length > 0 ? Math.round((lulusCount / filteredResults.length) * 100) : 0;

  const chartData = [
    { name: 'Lulus', value: lulusCount, color: '#10b981' },
    { name: 'Tidak Lulus', value: tidakLulusCount, color: '#ef4444' }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={<Users className="text-blue-600" />} label="Siswa Aktif" value={activeCount} color="blue" />
        <StatCard icon={<CheckCircle className="text-green-600" />} label="Selesai Ujian" value={totalFinished} color="green" />
        <StatCard icon={<BarChart3 className="text-purple-600" />} label="Rata-rata Nilai" value={avgScore} color="purple" />
        <StatCard icon={<Trophy className="text-amber-600" />} label="Tingkat Kelulusan" value={`${lulusPercent}%`} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle>Status Kelulusan ({filter})</CardTitle>
            <CardDescription>Perbandingan siswa lulus vs tidak lulus</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {filteredResults.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400 italic">Belum ada data</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle>Aktivitas Terakhir ({filter})</CardTitle>
            <CardDescription>Hasil ujian yang baru saja masuk</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredResults.slice(0, 5).map((r, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-2 h-2 rounded-full", r.status === 'Lulus' ? "bg-green-500" : "bg-red-500")}></div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{r.student_name}</p>
                      <p className="text-[10px] text-slate-500">{r.tingkat} - {r.kelas}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black text-blue-600">{r.score}</p>
                    <p className="text-[10px] text-slate-400">Paket {r.packet}</p>
                  </div>
                </div>
              ))}
              {filteredResults.length === 0 && <p className="text-center text-slate-400 py-8">Belum ada aktivitas</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: any, label: string, value: any, color: string }) {
  const bgColors: any = {
    blue: "bg-blue-50",
    green: "bg-green-50",
    purple: "bg-purple-50",
    amber: "bg-amber-50"
  };
  return (
    <Card className="border-none shadow-sm overflow-hidden">
      <CardContent className="p-6 flex items-center gap-4">
        <div className={cn("p-4 rounded-2xl", bgColors[color])}>
          {cloneElement(icon, { className: "h-6 w-6" })}
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-black text-slate-900">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function MonitoringView({ progress, questions, filterTingkat, setFilterTingkat, filterKelas, setFilterKelas, showConfirm }: { 
  progress: ExamProgress[], 
  questions: Question[],
  filterTingkat: string, 
  setFilterTingkat: (v: string) => void,
  filterKelas: string,
  setFilterKelas: (v: string) => void,
  showConfirm: (config: any) => void
}) {
  const active = progress.filter(p => {
    return p.status === 'sedang_mengerjakan' &&
           (filterTingkat === 'Semua' || p.tingkat === filterTingkat) &&
           (filterKelas === 'Semua' || p.kelas === filterKelas);
  });

  const handleRestart = async (id: string) => {
    showConfirm({
      title: 'Restart Ujian',
      description: 'Apakah Anda yakin ingin me-restart ujian siswa ini? Data progres akan dihapus.',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'progress', id));
          toast.success('Ujian berhasil di-restart.');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `progress/${id}`);
        }
      }
    });
  };

  const handleForceSubmit = async (p: ExamProgress) => {
    showConfirm({
      title: 'Paksa Kumpulkan',
      description: `Paksa kumpulkan ujian untuk ${p.student_name}?`,
      onConfirm: async () => {
        try {
          const packetQuestions = questions.filter(q => 
            q.tingkat === p.tingkat && (q.paket === p.packet || q.paket === 'Semua')
          ).slice(0, 50); 
          
          let correct = 0;
          packetQuestions.forEach(q => {
            if (p.answers[q.id] === q.correct_answer) {
              correct++;
            }
          });

          const score = Math.round((correct / Math.max(1, packetQuestions.length)) * 100);
          const status = score >= 75 ? 'Lulus' : 'Tidak Lulus';

          const result: ExamResult = {
            student_name: p.student_name,
            tingkat: p.tingkat,
            kelas: p.kelas,
            packet: p.packet,
            score,
            correct_count: correct,
            total_questions: packetQuestions.length,
            status,
            answers: p.answers,
            submitted_at: serverTimestamp()
          };

          await addDoc(collection(db, 'results'), result);
          await deleteDoc(doc(db, 'progress', p.id!));
          
          toast.success(`Ujian ${p.student_name} berhasil dikumpulkan dengan nilai ${score}.`);
        } catch (error) {
          console.error(error);
          toast.error('Gagal memaksa kumpulkan ujian.');
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex gap-2">
          <Select value={filterTingkat} onValueChange={setFilterTingkat}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Tingkat</SelectItem>
              <SelectItem value="VII">Kelas VII</SelectItem>
              <SelectItem value="VIII">Kelas VIII</SelectItem>
              <SelectItem value="IX">Kelas IX</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterKelas} onValueChange={setFilterKelas}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Kelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Kelas</SelectItem>
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                <SelectItem key={k} value={k}>Kelas {k}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Badge className="bg-blue-100 text-blue-700 border-none">{active.length} Aktif</Badge>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle>Monitoring Real-Time</CardTitle>
          <CardDescription>Daftar siswa yang sedang mengerjakan ujian</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Siswa</TableHead>
                <TableHead>Tingkat</TableHead>
                <TableHead>Kelas</TableHead>
                <TableHead>Paket</TableHead>
                <TableHead>Peringatan</TableHead>
                <TableHead>Waktu Sisa</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {active.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-bold">{p.student_name}</TableCell>
                  <TableCell>{p.tingkat}</TableCell>
                  <TableCell>{p.kelas}</TableCell>
                  <TableCell><Badge variant="outline">Paket {p.packet}</Badge></TableCell>
                  <TableCell>
                    <Badge className={cn(
                      "border-none",
                      p.warning_count >= 4 ? "bg-red-100 text-red-700" : 
                      p.warning_count >= 2 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-700"
                    )}>
                      {p.warning_count} Pelanggaran
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {Math.floor(p.time_left / 60)}m {p.time_left % 60}s
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="ghost" size="sm" className="text-amber-600 hover:text-amber-700 hover:bg-amber-50" onClick={() => handleForceSubmit(p)}>
                      <CheckCircle className="h-4 w-4 mr-2" /> Submit
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleRestart(p.id!)}>
                      <RotateCcw className="h-4 w-4 mr-2" /> Restart
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {active.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-slate-400">Tidak ada siswa yang aktif saat ini</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function ResultsView({ results, settings, filterTingkat, setFilterTingkat, filterKelas, setFilterKelas, showConfirm }: { 
  results: ExamResult[], 
  settings: ExamSettings | null,
  filterTingkat: string,
  setFilterTingkat: (v: string) => void,
  filterKelas: string,
  setFilterKelas: (v: string) => void,
  showConfirm: (config: any) => void
}) {
  const filtered = results.filter(r => {
    return (filterTingkat === 'Semua' || r.tingkat === filterTingkat) &&
           (filterKelas === 'Semua' || r.kelas === filterKelas);
  });

  const handleDelete = async (id: string) => {
    showConfirm({
      title: 'Hapus Hasil',
      description: 'Apakah Anda yakin ingin menghapus hasil ujian ini?',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'results', id));
          toast.success('Hasil dihapus.');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `results/${id}`);
        }
      }
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDeleteAll = async () => {
    showConfirm({
      title: 'Hapus Semua Hasil',
      description: 'PERINGATAN: Hapus SEMUA hasil ujian yang tampil? Tindakan ini tidak dapat dibatalkan.',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          toast.info('Menghapus hasil...');
          for (const r of filtered) {
            await deleteDoc(doc(db, 'results', r.id!));
          }
          toast.success('Hasil berhasil dihapus.');
        } catch (error) {
          toast.error('Gagal menghapus hasil.');
        }
      }
    });
  };

  return (
    <div className="space-y-6">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
          .card-header-print { display: block !important; text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
        }
      `}} />
      
      <div className="flex flex-wrap gap-4 items-center justify-between no-print">
        <div className="flex gap-2">
          <Select value={filterTingkat} onValueChange={setFilterTingkat}>
            <SelectTrigger className="w-32 bg-white">
              <SelectValue placeholder="Tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Tingkat</SelectItem>
              <SelectItem value="VII">Kelas VII</SelectItem>
              <SelectItem value="VIII">Kelas VIII</SelectItem>
              <SelectItem value="IX">Kelas IX</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterKelas} onValueChange={setFilterKelas}>
            <SelectTrigger className="w-32 bg-white">
              <SelectValue placeholder="Kelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Kelas</SelectItem>
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                <SelectItem key={k} value={k}>Kelas {k}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2 text-red-600 border-red-100 hover:bg-red-50" onClick={handleDeleteAll}>
            <Trash2 className="h-4 w-4" /> Hapus Semua
          </Button>
          <Button variant="outline" className="gap-2" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Cetak Hasil (PDF)
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm print-area">
        <CardHeader className="hidden card-header-print">
          <CardTitle className="text-2xl font-bold uppercase">{settings?.exam_title || 'Laporan Hasil Ujian'}</CardTitle>
          <CardDescription className="text-slate-900 font-bold">{settings?.exam_subtitle || 'PJOK'}</CardDescription>
          <div className="mt-2 text-sm">
            Filter: {filterTingkat === 'Semua' ? 'Semua Tingkat' : `Kelas ${filterTingkat}`} | 
            Kelas: {filterKelas === 'Semua' ? 'Semua Kelas' : filterKelas}
          </div>
        </CardHeader>
        <CardContent className="p-0 sm:p-6">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="pl-6">Nama Siswa</TableHead>
                  <TableHead>Tingkat/Kelas</TableHead>
                  <TableHead>Nilai</TableHead>
                  <TableHead>Benar/Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Waktu</TableHead>
                  <TableHead className="text-right pr-6 no-print">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="pl-6 font-bold">{r.student_name}</TableCell>
                    <TableCell>{r.tingkat} - {r.kelas}</TableCell>
                    <TableCell className="font-black text-blue-600">{r.score}</TableCell>
                    <TableCell className="text-xs text-slate-500">{r.correct_count} / {r.total_questions}</TableCell>
                    <TableCell>
                      <Badge className={cn(
                        "border-none",
                        r.status === 'Lulus' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      )}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[10px] text-slate-400">
                      {r.submitted_at?.toDate ? r.submitted_at.toDate().toLocaleString() : '-'}
                    </TableCell>
                    <TableCell className="text-right pr-6 no-print">
                      <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-600" onClick={() => handleDelete(r.id!)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-slate-400">Belum ada hasil ujian</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function BankSoalView({ customQuestions, showConfirm }: { customQuestions: Question[], showConfirm: (config: any) => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [newQuestion, setNewQuestion] = useState<Partial<Question>>({
    tingkat: 'VII',
    paket: 'A',
    kesulitan: 'Sedang',
    kategori: '',
    type: 'PG',
    question: '',
    options: ['', '', '', ''],
    correct_answer: '',
    image_url: '',
    explanation: ''
  });

  const handleAddQuestion = async () => {
    if (!newQuestion.question || !newQuestion.correct_answer) {
      toast.error('Pertanyaan dan Jawaban Benar harus diisi');
      return;
    }
    try {
      await addDoc(collection(db, 'questions'), newQuestion);
      toast.success('Soal berhasil ditambahkan');
      setShowAdd(false);
      setNewQuestion({
        tingkat: 'VII',
        paket: 'A',
        kesulitan: 'Sedang',
        kategori: '',
        type: 'PG',
        question: '',
        options: ['', '', '', ''],
        correct_answer: '',
        image_url: '',
        explanation: ''
      });
    } catch (error) {
      toast.error('Gagal menambahkan soal');
    }
  };
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [filterTingkat, setFilterTingkat] = useState<string>('Semua');
  const [filterKelas, setFilterKelas] = useState<string>('Semua');

  const handleDelete = async (id: string) => {
    showConfirm({
      title: 'Hapus Soal',
      description: 'Hapus soal ini dari bank soal?',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'questions', id));
          toast.success('Soal dihapus.');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `questions/${id}`);
        }
      }
    });
  };

  const handleDeleteAll = async () => {
    showConfirm({
      title: 'Hapus Semua Soal',
      description: 'PERINGATAN: Hapus SEMUA soal di bank soal? Tindakan ini tidak dapat dibatalkan.',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          toast.info('Menghapus semua soal...');
          for (const q of customQuestions) {
            await deleteDoc(doc(db, 'questions', q.id!));
          }
          toast.success('Semua soal berhasil dihapus.');
        } catch (error) {
          toast.error('Gagal menghapus semua soal.');
        }
      }
    });
  };

  const exportTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { 
        NO: 1, 
        Kategori: 'Bola Besar', 
        tingkat: 'VII', 
        paket: 'A', 
        Tipe: 'PG', 
        kesulitan: 'Mudah', 
        Pertanyaan: 'Contoh Soal?', 
        Opsi: 'Opsi A, Opsi B, Opsi C, Opsi D', 
        'Jawaban Benar': 'Opsi A', 
        GambarURL: '', 
        Pembahasan: 'Penjelasan...' 
      }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Soal");
    XLSX.writeFile(wb, "Template_Bank_Soal.xlsx");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      toast.info(`Mengimpor ${data.length} soal...`);
      
      for (const row of data as any[]) {
        try {
          const newQ = {
            tingkat: row.tingkat,
            paket: row.paket || 'A',
            kesulitan: row.kesulitan || 'Sedang',
            kategori: row.Kategori,
            type: row.Tipe,
            question: row.Pertanyaan,
            options: row.Opsi ? row.Opsi.split(',').map((s: string) => s.trim()) : [],
            correct_answer: row['Jawaban Benar'],
            image_url: row.GambarURL || '',
            explanation: row.Pembahasan
          };
          await addDoc(collection(db, 'questions'), newQ);
        } catch (err) {
          console.error(err);
        }
      }
      toast.success('Impor soal selesai.');
    };
    reader.readAsBinaryString(file);
  };

  const allQuestions = [...ALL_QUESTIONS, ...customQuestions];
  const filtered = allQuestions.filter(q => {
    const matchTingkat = filterTingkat === 'Semua' || q.tingkat === filterTingkat;
    const matchPaket = filterKelas === 'Semua' || q.paket === filterKelas;
    return matchTingkat && matchPaket;
  });

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterTingkat, filterKelas, pageSize]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="space-y-1">
          <h3 className="text-lg font-bold">Manajemen Bank Soal</h3>
          <p className="text-sm text-slate-500">Total {allQuestions.length} soal tersedia ({filtered.length} terfilter)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(parseInt(v))}>
            <SelectTrigger className="w-24 bg-white">
              <SelectValue placeholder="Baris" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="20">20 Baris</SelectItem>
              <SelectItem value="50">50 Baris</SelectItem>
              <SelectItem value="100">100 Baris</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterTingkat} onValueChange={setFilterTingkat}>
            <SelectTrigger className="w-32 bg-white">
              <SelectValue placeholder="Tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Tingkat</SelectItem>
              <SelectItem value="VII">Kelas VII</SelectItem>
              <SelectItem value="VIII">Kelas VIII</SelectItem>
              <SelectItem value="IX">Kelas IX</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterKelas} onValueChange={setFilterKelas}>
            <SelectTrigger className="w-32 bg-white">
              <SelectValue placeholder="Paket" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Paket</SelectItem>
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                <SelectItem key={k} value={k}>Paket {k}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" className="gap-2 text-red-600 border-red-100 hover:bg-red-50" onClick={handleDeleteAll}>
            <Trash2 className="h-4 w-4" /> Hapus Semua
          </Button>
          <Button variant="outline" className="gap-2" onClick={exportTemplate}>
            <Download className="h-4 w-4" /> Template
          </Button>
          <div className="relative">
            <Button variant="outline" className="gap-2" onClick={() => document.getElementById('import-soal')?.click()}>
              <Upload className="h-4 w-4" /> Impor Excel
            </Button>
            <input id="import-soal" type="file" accept=".xlsx, .xls" className="hidden" onChange={handleImport} />
          </div>
          <Button className="bg-blue-600 hover:bg-blue-700 gap-2" onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" /> Tambah Soal
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {paginated.map((q, i) => (
          <Card key={q.id || i} className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6 flex items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-blue-600 border-blue-200">{q.tingkat}</Badge>
                  <Badge variant="outline" className="text-purple-600 border-purple-200">Paket {q.paket}</Badge>
                  <Badge variant="outline" className={cn(
                    "border-none",
                    q.kesulitan === 'Mudah' ? "bg-green-50 text-green-600" : 
                    q.kesulitan === 'Sedang' ? "bg-yellow-50 text-yellow-600" : "bg-red-50 text-red-600"
                  )}>{q.kesulitan}</Badge>
                  <Badge className="bg-slate-100 text-slate-600 border-none">{q.kategori}</Badge>
                  <Badge className="bg-blue-50 text-blue-500 border-none">{q.type}</Badge>
                </div>
                <p className="font-medium text-slate-800">{q.question}</p>
                <div className="text-xs text-green-600 font-bold">Jawaban: {q.correct_answer}</div>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-blue-600" onClick={() => setPreviewQuestion(q)}>
                  <Eye className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-blue-600">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-600" onClick={() => handleDelete(q.id!)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-400 italic">Tidak ada soal yang ditemukan</div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 py-4">
          <Button 
            variant="outline" 
            size="sm" 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => prev - 1)}
          >
            Sebelumnya
          </Button>
          <span className="text-sm text-slate-500">Halaman {currentPage} dari {totalPages}</span>
          <Button 
            variant="outline" 
            size="sm" 
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => prev + 1)}
          >
            Selanjutnya
          </Button>
        </div>
      )}

      {/* Preview Dialog */}
      <Dialog open={!!previewQuestion} onOpenChange={() => setPreviewQuestion(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Preview Soal</DialogTitle>
          </DialogHeader>
          {previewQuestion && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Badge>{previewQuestion.tingkat}</Badge>
                <Badge variant="outline">{previewQuestion.kategori}</Badge>
                <Badge variant="outline">Paket {previewQuestion.paket}</Badge>
                <Badge variant="outline">{previewQuestion.kesulitan}</Badge>
              </div>
              <p className="text-lg font-bold">{previewQuestion.question}</p>
              {previewQuestion.image_url && (
                <div className="rounded-xl overflow-hidden border border-slate-100 max-h-64 flex justify-center bg-slate-50">
                  <img src={previewQuestion.image_url} alt="Soal" className="max-h-64 object-contain" referrerPolicy="no-referrer" />
                </div>
              )}
              {previewQuestion.options && (
                <div className="space-y-2">
                  {previewQuestion.options.map((opt, i) => (
                    <div key={i} className={cn("p-3 rounded-lg border", opt === previewQuestion.correct_answer ? "bg-green-50 border-green-200 text-green-700 font-bold" : "bg-slate-50 border-slate-100")}>
                      {String.fromCharCode(65 + i)}. {opt}
                    </div>
                  ))}
                </div>
              )}
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs font-bold text-blue-800 mb-1">PEMBAHASAN:</p>
                <p className="text-sm text-blue-700">{previewQuestion.explanation || 'Tidak ada pembahasan.'}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Question Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tambah Soal Manual</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tingkat</Label>
                <Select value={newQuestion.tingkat} onValueChange={v => setNewQuestion({...newQuestion, tingkat: v as Tingkat})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VII">VII</SelectItem>
                    <SelectItem value="VIII">VIII</SelectItem>
                    <SelectItem value="IX">IX</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Paket</Label>
                <Input value={newQuestion.paket} onChange={e => setNewQuestion({...newQuestion, paket: e.target.value})} placeholder="A, B, C..." />
              </div>
              <div className="space-y-2">
                <Label>Kesulitan</Label>
                <Select value={newQuestion.kesulitan} onValueChange={v => setNewQuestion({...newQuestion, kesulitan: v as Difficulty})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mudah">Mudah</SelectItem>
                    <SelectItem value="Sedang">Sedang</SelectItem>
                    <SelectItem value="Sulit">Sulit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tipe Soal</Label>
                <Select value={newQuestion.type} onValueChange={v => setNewQuestion({...newQuestion, type: v as QuestionType})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PG">Pilihan Ganda</SelectItem>
                    <SelectItem value="BS">Benar / Salah</SelectItem>
                    <SelectItem value="Cocok">Mencocokkan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Kategori / Materi</Label>
              <Input value={newQuestion.kategori} onChange={e => setNewQuestion({...newQuestion, kategori: e.target.value})} placeholder="Contoh: Bola Besar" />
            </div>
            <div className="space-y-2">
              <Label>Pertanyaan</Label>
              <Textarea value={newQuestion.question} onChange={e => setNewQuestion({...newQuestion, question: e.target.value})} />
            </div>
            {newQuestion.type === 'PG' && (
              <div className="space-y-3">
                <Label>Opsi Jawaban</Label>
                {newQuestion.options?.map((opt, i) => (
                  <div key={i} className="flex gap-2">
                    <div className="w-8 h-10 flex items-center justify-center bg-slate-100 rounded font-bold">{String.fromCharCode(65 + i)}</div>
                    <Input 
                      value={opt} 
                      onChange={e => {
                        const opts = [...(newQuestion.options || [])];
                        opts[i] = e.target.value;
                        setNewQuestion({...newQuestion, options: opts});
                      }} 
                    />
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-2">
              <Label>Jawaban Benar</Label>
              <Input value={newQuestion.correct_answer} onChange={e => setNewQuestion({...newQuestion, correct_answer: e.target.value})} placeholder={newQuestion.type === 'PG' ? 'Ketik teks jawaban yang benar' : 'Benar / Salah'} />
            </div>
            <div className="space-y-2">
              <Label>Gambar URL (Opsional)</Label>
              <Input value={newQuestion.image_url} onChange={e => setNewQuestion({...newQuestion, image_url: e.target.value})} placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label>Pembahasan</Label>
              <Textarea value={newQuestion.explanation} onChange={e => setNewQuestion({...newQuestion, explanation: e.target.value})} />
            </div>
            <Button className="w-full bg-blue-600" onClick={handleAddQuestion}>Simpan Soal</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KisiKisiView({ questions, filterTingkat, setFilterTingkat, filterKelas, setFilterKelas }: { 
  questions: Question[], 
  filterTingkat: string, 
  setFilterTingkat: (v: string) => void,
  filterKelas: string,
  setFilterKelas: (v: string) => void
}) {
  const filtered = questions.filter(q => {
    const matchTingkat = filterTingkat === 'Semua' || q.tingkat === filterTingkat;
    const matchPaket = filterKelas === 'Semua' || q.paket === filterKelas;
    return matchTingkat && matchPaket;
  });
  const categories = Array.from(new Set(filtered.map(q => q.kategori)));

  return (
    <div className="space-y-8">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4 portrait; margin: 20mm; }
          body * { visibility: hidden; }
          .print-area-kisi, .print-area-kisi * { visibility: visible; }
          .print-area-kisi { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}} />

      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex gap-2">
          <Select value={filterTingkat} onValueChange={setFilterTingkat}>
            <SelectTrigger className="w-40 bg-white">
              <SelectValue placeholder="Pilih Tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Tingkat</SelectItem>
              <SelectItem value="VII">Kelas VII</SelectItem>
              <SelectItem value="VIII">Kelas VIII</SelectItem>
              <SelectItem value="IX">Kelas IX</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterKelas} onValueChange={setFilterKelas}>
            <SelectTrigger className="w-40 bg-white">
              <SelectValue placeholder="Pilih Paket" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Paket</SelectItem>
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                <SelectItem key={k} value={k}>Paket {k}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" className="gap-2" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Cetak PDF (A4)
        </Button>
      </div>

      <div className="space-y-12 print:space-y-8 print-area-kisi">
        <div className="hidden print:block text-center border-b pb-6 mb-8">
          <h1 className="text-2xl font-bold uppercase">Kisi-Kisi Instrumen Ujian PJOK</h1>
          <p className="text-slate-600">
            Tingkat: {filterTingkat === 'Semua' ? 'Semua' : `Kelas ${filterTingkat}`} | 
            Paket: {filterKelas === 'Semua' ? 'Semua' : `Paket ${filterKelas}`}
          </p>
        </div>
        
        {categories.map(cat => (
          <section key={cat} className="space-y-4">
            <div className="flex items-center gap-4">
              <h3 className="text-xl font-black text-blue-900 uppercase tracking-tight">{cat}</h3>
              <Separator className="flex-1" />
            </div>
            <div className="grid grid-cols-1 gap-6">
              {filtered.filter(q => q.kategori === cat).map((q, i) => (
                <div key={q.id} className="p-6 bg-white rounded-2xl border border-slate-100 space-y-3 shadow-sm break-inside-avoid">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-blue-600">SOAL #{i + 1}</span>
                      <Badge variant="outline" className="text-[10px]">Paket {q.paket}</Badge>
                      <Badge variant="outline" className="text-[10px]">{q.kesulitan}</Badge>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{q.type}</Badge>
                  </div>
                  <p className="font-bold text-slate-800">{q.question}</p>
                  
                  {q.image_url && (
                    <div className="mt-2 rounded-lg overflow-hidden border border-slate-100 max-w-xs">
                      <img src={q.image_url} alt="Soal" className="w-full h-auto object-contain" referrerPolicy="no-referrer" />
                    </div>
                  )}
                  
                  <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                    <p className="text-xs font-bold text-blue-800 mb-1 uppercase tracking-wider">Pembahasan:</p>
                    <p className="text-sm text-blue-700 italic">{q.explanation || 'Belum ada pembahasan tersedia untuk soal ini.'}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function SettingsView({ settings }: { settings: ExamSettings | null }) {
  const [formData, setFormData] = useState<ExamSettings>(settings || {
    exam_title: 'Sistem Ujian Online PJOK',
    exam_subtitle: 'Sumatif Akhir Jenjang',
    logo_url: '',
    questions_per_packet: 50,
    duration: 120,
    exam_date: '',
    kkm_vii: 75,
    kkm_viii: 75,
    kkm_ix: 75,
    bobot_nilai: 100
  });

  const handleSave = async () => {
    try {
      await setDoc(doc(db, 'settings', 'general'), formData);
      toast.success('Pengaturan berhasil disimpan.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/general');
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle>Informasi Umum</CardTitle>
          <CardDescription>Atur identitas dan parameter dasar ujian</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Judul Ujian</Label>
              <Input value={formData.exam_title} onChange={e => setFormData({...formData, exam_title: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Sub Judul</Label>
              <Input value={formData.exam_subtitle} onChange={e => setFormData({...formData, exam_subtitle: e.target.value})} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>URL Logo Sekolah / Hero</Label>
              <div className="flex gap-2">
                <Input 
                  value={formData.logo_url} 
                  onChange={e => setFormData({...formData, logo_url: e.target.value})} 
                  placeholder="https://example.com/logo.png"
                />
                {formData.logo_url && (
                  <div className="w-10 h-10 border rounded flex items-center justify-center bg-slate-50 overflow-hidden">
                    <img src={formData.logo_url} alt="Logo Preview" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Jumlah Soal per Paket</Label>
              <Input type="number" value={formData.questions_per_packet} onChange={e => setFormData({...formData, questions_per_packet: parseInt(e.target.value)})} />
            </div>
            <div className="space-y-2">
              <Label>Durasi Ujian (Menit)</Label>
              <Input type="number" value={formData.duration} onChange={e => setFormData({...formData, duration: parseInt(e.target.value)})} />
            </div>
            <div className="space-y-2">
              <Label>Tanggal Ujian</Label>
              <Input type="date" value={formData.exam_date} onChange={e => setFormData({...formData, exam_date: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Bobot Nilai Maksimal</Label>
              <Input type="number" value={formData.bobot_nilai} onChange={e => setFormData({...formData, bobot_nilai: parseInt(e.target.value)})} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardHeader>
          <CardTitle>Kriteria Ketuntasan Minimal (KKM)</CardTitle>
          <CardDescription>Tentukan batas kelulusan untuk setiap tingkatan</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <Label>KKM Kelas VII</Label>
            <Input type="number" value={formData.kkm_vii} onChange={e => setFormData({...formData, kkm_vii: parseInt(e.target.value)})} />
          </div>
          <div className="space-y-2">
            <Label>KKM Kelas VIII</Label>
            <Input type="number" value={formData.kkm_viii} onChange={e => setFormData({...formData, kkm_viii: parseInt(e.target.value)})} />
          </div>
          <div className="space-y-2">
            <Label>KKM Kelas IX</Label>
            <Input type="number" value={formData.kkm_ix} onChange={e => setFormData({...formData, kkm_ix: parseInt(e.target.value)})} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button className="bg-blue-600 hover:bg-blue-700 px-12 py-6 rounded-xl text-lg shadow-lg shadow-blue-100" onClick={handleSave}>
          Simpan Semua Pengaturan
        </Button>
      </div>
    </div>
  );
}

function StudentsView({ students, filterTingkat, setFilterTingkat, filterKelas, setFilterKelas, showConfirm }: { 
  students: any[],
  filterTingkat: string,
  setFilterTingkat: (v: string) => void,
  filterKelas: string,
  setFilterKelas: (v: string) => void,
  showConfirm: (config: any) => void
}) {
  const [showAddManual, setShowAddManual] = useState(false);
  const [newStudent, setNewStudent] = useState({ nisn: '', name: '', tingkat: 'VII', kelas: 'A' });

  const handleAddManual = async () => {
    if (!newStudent.nisn || !newStudent.name) {
      toast.error('NISN dan Nama harus diisi');
      return;
    }
    try {
      await setDoc(doc(db, 'students', newStudent.nisn.trim()), {
        ...newStudent,
        nisn: newStudent.nisn.trim()
      });
      toast.success('Siswa berhasil ditambahkan');
      setShowAddManual(false);
      setNewStudent({ nisn: '', name: '', tingkat: 'VII', kelas: 'A' });
    } catch (error) {
      toast.error('Gagal menambahkan siswa');
    }
  };

  const handleDeleteAll = async () => {
    showConfirm({
      title: 'Hapus Semua Siswa',
      description: `PERINGATAN: Hapus ${filtered.length} data siswa yang tampil? Tindakan ini tidak dapat dibatalkan.`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          toast.info('Menghapus data siswa...');
          for (const s of filtered) {
            const docId = s.id || s.nisn;
            if (docId) {
              await deleteDoc(doc(db, 'students', docId));
            }
          }
          toast.success('Data siswa berhasil dihapus');
        } catch (error) {
          toast.error('Gagal menghapus data');
        }
      }
    });
  };

  const exportTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { nisn: '12345678', name: 'Nama Siswa', tingkat: 'VII', kelas: 'A' }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Siswa");
    XLSX.writeFile(wb, "Template_Data_Siswa.xlsx");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      toast.info(`Mengimpor ${data.length} siswa...`);
      
      for (const row of data as any[]) {
        try {
          await setDoc(doc(db, 'students', row.nisn.toString()), {
            nisn: row.nisn.toString(),
            name: row.name,
            tingkat: row.tingkat,
            kelas: row.kelas
          });
        } catch (err) {
          console.error(err);
        }
      }
      toast.success('Impor siswa selesai.');
    };
    reader.readAsBinaryString(file);
  };

  const handleDelete = async (id: string) => {
    showConfirm({
      title: 'Hapus Siswa',
      description: 'Apakah Anda yakin ingin menghapus data siswa ini?',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'students', id));
          toast.success('Data siswa dihapus.');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `students/${id}`);
        }
      }
    });
  };

  const filtered = students.filter(s => {
    return (filterTingkat === 'Semua' || s.tingkat === filterTingkat) &&
           (filterKelas === 'Semua' || s.kelas === filterKelas);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex gap-2">
          <Select value={filterTingkat} onValueChange={setFilterTingkat}>
            <SelectTrigger className="w-32 bg-white">
              <SelectValue placeholder="Tingkat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Tingkat</SelectItem>
              <SelectItem value="VII">Kelas VII</SelectItem>
              <SelectItem value="VIII">Kelas VIII</SelectItem>
              <SelectItem value="IX">Kelas IX</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterKelas} onValueChange={setFilterKelas}>
            <SelectTrigger className="w-32 bg-white">
              <SelectValue placeholder="Kelas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Semua">Semua Kelas</SelectItem>
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                <SelectItem key={k} value={k}>Kelas {k}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2 text-red-600 border-red-100 hover:bg-red-50" onClick={handleDeleteAll}>
            <Trash2 className="h-4 w-4" /> Hapus Semua
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowAddManual(true)}>
            <Plus className="h-4 w-4" /> Tambah Manual
          </Button>
          <Button variant="outline" className="gap-2" onClick={exportTemplate}>
            <Download className="h-4 w-4" /> Template
          </Button>
          <div className="relative">
            <Button variant="outline" className="gap-2" onClick={() => document.getElementById('import-siswa')?.click()}>
              <Upload className="h-4 w-4" /> Impor Excel
            </Button>
            <input id="import-siswa" type="file" accept=".xlsx, .xls" className="hidden" onChange={handleImport} />
          </div>
        </div>
      </div>

      <Card className="border-none shadow-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/50">
                <TableHead className="pl-6 w-16">No</TableHead>
                <TableHead>NISN / ID Login</TableHead>
                <TableHead>Nama Lengkap</TableHead>
                <TableHead>Tingkat</TableHead>
                <TableHead>Kelas</TableHead>
                <TableHead className="text-right pr-6">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s, idx) => (
                <TableRow key={s.id}>
                  <TableCell className="pl-6 text-slate-400 text-xs">{idx + 1}</TableCell>
                  <TableCell className="font-mono font-bold text-blue-600">{s.nisn}</TableCell>
                  <TableCell className="font-bold">{s.name}</TableCell>
                  <TableCell>{s.tingkat}</TableCell>
                  <TableCell>{s.kelas}</TableCell>
                  <TableCell className="text-right pr-6">
                    <Button variant="ghost" size="icon" className="text-red-400 hover:text-red-600" onClick={() => handleDelete(s.id!)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-slate-400">Tidak ada data siswa</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showAddManual} onOpenChange={setShowAddManual}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Siswa Manual</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>NISN / ID Login</Label>
              <Input value={newStudent.nisn} onChange={e => setNewStudent({...newStudent, nisn: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Nama Lengkap</Label>
              <Input value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Tingkat</Label>
                <Select value={newStudent.tingkat} onValueChange={v => setNewStudent({...newStudent, tingkat: v as Tingkat})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VII">VII</SelectItem>
                    <SelectItem value="VIII">VIII</SelectItem>
                    <SelectItem value="IX">IX</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Kelas</Label>
                <Select value={newStudent.kelas} onValueChange={v => setNewStudent({...newStudent, kelas: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                      <SelectItem key={k} value={k}>{k}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button className="w-full bg-blue-600" onClick={handleAddManual}>Simpan Siswa</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
