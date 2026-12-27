import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import ProfilePanel from '../components/ProfilePanel';
import api from '../api/client';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  BookOpen,
  ClipboardList,
  Sparkles,
  TrendingUp,
  Clock,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Search,
  CalendarClock,
  X,
  Ban,
  Download,
  Compass,
  UserCircle,
} from 'lucide-react';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('assessments');
  const [catalog, setCatalog] = useState([]);
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [analytics, setAnalytics] = useState({ summary: {}, topic_performance: [] });
  const [recommendations, setRecommendations] = useState([]);
  const [matSearch, setMatSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [resultModal, setResultModal] = useState(null);
  const [readingMaterial, setReadingMaterial] = useState(null);
  const [toast, setToast] = useState('');
  const [completedTopics, setCompletedTopics] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('completed_topics') || '[]');
    } catch {
      return [];
    }
  });
  const [miniQuiz, setMiniQuiz] = useState(null);
  const [miniAnswers, setMiniAnswers] = useState({});
  const [miniSubmitted, setMiniSubmitted] = useState(false);
  const [miniLoading, setMiniLoading] = useState(false);

  const loadAll = async () => {
    const [catRes, cRes, mRes, aRes, anRes, rRes] = await Promise.all([
      api.get('/api/student/catalog'),
      api.get('/api/student/courses'),
      api.get('/api/student/materials', {
        params: { course_id: courseFilter || undefined, search: matSearch || undefined },
      }),
      api.get('/api/student/assessments', { params: { course_id: courseFilter || undefined } }),
      api.get('/api/student/analytics'),
      api.get('/api/student/recommendations'),
    ]);
    setCatalog(catRes.data);
    setCourses(cRes.data);
    setMaterials(mRes.data);
    setAssessments(aRes.data);
    setAnalytics(anRes.data);
    setRecommendations(rRes.data);
  };

  useEffect(() => {
    loadAll();
  }, [courseFilter, matSearch]);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleSelfEnroll = async (courseId, isEnrolled) => {
    if (isEnrolled) {
      await api.delete(`/api/student/enroll/${courseId}`);
      notify('Unenrolled from course.');
    } else {
      await api.post(`/api/student/enroll/${courseId}`);
      notify('Successfully enrolled in course!');
    }
    loadAll();
  };

  const viewResult = async (assessmentId) => {
    const res = await api.get(`/api/student/assessments/${assessmentId}/result`);
    setResultModal(res.data);
  };

  const downloadMaterial = async (m, format = 'pdf') => {
    if (m.file_url && format === 'original') {
      const a = document.createElement('a');
      a.href = m.file_url;
      a.download = m.title;
      a.click();
      return;
    }
    const res = await api.get(`/api/student/materials/${m.id}/download`, {
      params: { format },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${m.title.replace(/\s+/g, '_')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const startTopicMiniQuiz = async (m) => {
    if (!m.topic_id) {
      notify('No topic linked to this material.');
      return;
    }
    if (!completedTopics.includes(m.topic_id)) {
      const updated = [...completedTopics, m.topic_id];
      setCompletedTopics(updated);
      localStorage.setItem('completed_topics', JSON.stringify(updated));
    }
    setMiniLoading(true);
    setMiniAnswers({});
    setMiniSubmitted(false);
    try {
      const res = await api.get(`/api/student/topics/${m.topic_id}/practice-quiz`);
      setMiniQuiz(res.data);
    } finally {
      setMiniLoading(false);
    }
  };

  const navTabs = [
    { id: 'assessments', label: 'Assessments', icon: ClipboardList },
    { id: 'catalog', label: 'Course Catalog', icon: Compass },
    { id: 'courses', label: 'Materials', icon: BookOpen },
    { id: 'overview', label: 'Analytics', icon: TrendingUp },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
  ];

  const avgPct = Number(analytics.summary.average_percentage ?? 0);
  const ringRadius = 34;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (Math.min(100, Math.max(0, avgPct)) / 100) * ringCirc;

  const heroBanner = (
    <div className="hero-obsidian rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 mb-3">
            Student Academic Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Learning &amp; Mastery Workspace</h1>
          <p className="text-sm text-slate-400 mt-1">
            Enroll in courses, read &amp; download study materials, and track your assessment mastery
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white/[0.04] border border-white/10 rounded-2xl px-4 py-3 w-fit">
          <div className="relative h-20 w-20 flex items-center justify-center">
            <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r={ringRadius} stroke="rgba(255,255,255,0.12)" strokeWidth="7" fill="none" />
              <circle
                cx="40"
                cy="40"
                r={ringRadius}
                stroke={avgPct >= 50 ? '#34D399' : '#FBBF24'}
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <span className="absolute text-sm font-extrabold text-white">{avgPct}%</span>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Overall Mastery</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {analytics.summary.completed_assessments ?? 0} completed • {analytics.summary.enrolled_courses ?? 0} courses
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Layout hero={heroBanner}>
      {toast && (
        <div className="mb-5 p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-sm font-semibold">
          {toast}
        </div>
      )}

      {/* Desktop Tabs */}
      <div className="hidden md:flex flex-wrap gap-1.5 bg-[#0B1120] p-1.5 rounded-2xl border border-white/10 w-fit mb-6">
        {navTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
              tab === t.id
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1120]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-5 px-1 py-1.5">
        {navTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold transition ${
              tab === t.id ? 'text-indigo-300 bg-indigo-500/15' : 'text-slate-400'
            }`}
          >
            <t.icon className="h-4 w-4 mb-0.5" />
            <span className="truncate max-w-full px-0.5">{t.label.split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {/* ASSESSMENTS TAB */}
      {tab === 'assessments' && (
        <div className="grid md:grid-cols-2 gap-4">
          {assessments.length === 0 ? (
            <div className="md:col-span-2 dark-panel rounded-2xl p-10 text-center">
              <ClipboardList className="h-8 w-8 text-indigo-400 mx-auto mb-2" />
              <p className="font-bold text-white">No Published Assessments Yet</p>
              <p className="text-sm text-slate-400 mt-1">
                Enroll in courses from the Course Catalog to access scheduled assessments.
              </p>
            </div>
          ) : (
            assessments.map((a) => (
              <div key={a.id} className="dark-panel rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-lg">
                      {a.course_title}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {a.duration_minutes} mins
                    </span>
                  </div>
                  <h3 className="font-extrabold text-white text-lg mt-2.5">{a.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {a.question_count} Questions • Passing: {a.passing_marks}%
                  </p>
                  {a.is_revoked && (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-red-500/10 border border-red-400/25 text-xs text-red-300 flex items-start gap-2">
                      <Ban className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{a.revoke_reason || 'Assessment revoked due to a technical issue. Awaiting reschedule.'}</span>
                    </div>
                  )}
                  {(a.scheduled_start || a.deadline_at) && !a.is_revoked && (
                    <div className="flex flex-wrap gap-2 mt-2.5 text-[11px] font-semibold">
                      {a.scheduled_start && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 text-slate-300 border border-white/10">
                          <CalendarClock className="h-3 w-3" /> Opens: {new Date(a.scheduled_start + 'Z').toLocaleString()}
                        </span>
                      )}
                      {a.deadline_at && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/20">
                          Deadline: {new Date(a.deadline_at + 'Z').toLocaleString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  {a.availability_status === 'revoked' ? (
                    <span className="text-xs font-bold text-red-300 bg-red-500/15 px-3 py-1.5 rounded-xl">
                      Revoked — Rescheduling Soon
                    </span>
                  ) : a.attempt_status === 'not_started' ? (
                    <>
                      {a.availability_status === 'upcoming' && (
                        <span className="text-xs font-bold text-amber-300 bg-amber-500/15 px-3 py-1.5 rounded-xl">
                          Scheduled — Not Open Yet
                        </span>
                      )}
                      {a.availability_status === 'closed' && (
                        <span className="text-xs font-bold text-red-300 bg-red-500/15 px-3 py-1.5 rounded-xl">
                          Submission Deadline Passed
                        </span>
                      )}
                      {a.availability_status === 'open' && (
                        <button
                          onClick={() => navigate(`/student/assessment/${a.id}`)}
                          className="px-4 py-2 rounded-xl shimmer-btn text-white text-xs font-bold cursor-pointer"
                        >
                          Start Assessment
                        </button>
                      )}
                    </>
                  ) : a.attempt_status === 'in_progress' ? (
                    <button
                      onClick={() => navigate(`/student/assessment/${a.id}`)}
                      className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Resume ({Math.ceil((a.remaining_seconds || 0) / 60)}m left)
                    </button>
                  ) : (
                    <>
                      <div className="text-xs font-bold">
                        {a.results_released && a.score_info ? (
                          <span className={a.score_info.passed ? 'text-emerald-300' : 'text-red-300'}>
                            Score: {a.score_info.score}/{a.score_info.total_marks} ({a.score_info.percentage}%)
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Lock className="h-3.5 w-3.5" /> Graded • Awaiting Release
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => viewResult(a.id)}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                      >
                        View Details
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* COURSE CATALOG (SELF-ENROLLMENT) */}
      {tab === 'catalog' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {catalog.map((c) => (
            <div key={c.id} className="dark-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-lg">{c.code}</span>
                  <span className="text-xs text-slate-400">{c.enrolled_count} students</span>
                </div>
                <h3 className="font-extrabold text-white text-lg mt-2.5">{c.title}</h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{c.description}</p>
                <p className="text-xs text-slate-400 mt-3">
                  Instructor: <strong className="text-white">{c.instructor_name}</strong>
                </p>
              </div>
              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {c.topics_count} topics • {c.materials_count} materials
                </span>
                <button
                  onClick={() => handleSelfEnroll(c.id, c.is_enrolled)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                    c.is_enrolled
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 hover:bg-red-500/15 hover:text-red-300'
                      : 'shimmer-btn text-white'
                  }`}
                >
                  {c.is_enrolled ? 'Enrolled (Leave)' : 'Enroll Now'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CLICKABLE, READABLE & DOWNLOADABLE MATERIALS */}
      {tab === 'courses' && (
        <div className="dark-panel rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-bold text-white">Enrolled Learning Materials</h2>
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1 sm:flex-initial">
                <Search className="h-4 w-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  value={matSearch}
                  onChange={(e) => setMatSearch(e.target.value)}
                  placeholder="Search materials..."
                  className="dark-input w-full pl-9 pr-3 py-2 rounded-xl text-sm"
                />
              </div>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="dark-input px-3 py-2 rounded-xl text-sm"
              >
                <option value="">All Enrolled Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {materials.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">No materials found. Enroll in a course from the Course Catalog first.</p>
          ) : (
            <div className="space-y-3">
              {materials.map((m) => (
                <div
                  key={m.id}
                  onClick={() => setReadingMaterial(m)}
                  className="p-4 rounded-2xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-cyan-300">
                        {m.course_title} • {m.topic_name}
                      </span>
                      {m.topic_id && completedTopics.includes(m.topic_id) && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                          Completed
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-white mt-1">{m.title}</h3>
                    <p className="text-sm text-slate-400 mt-1 line-clamp-2">{m.content_text || 'Click to read document'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setReadingMaterial(m);
                        setMiniQuiz(null);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                    >
                      Read
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadMaterial(m, 'pdf');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-bold cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadMaterial(m, 'doc');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-bold cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> DOC
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ANALYTICS & RECOMMENDATIONS */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Enrolled Courses', val: analytics.summary.enrolled_courses ?? 0 },
              { label: 'Completed Tests', val: analytics.summary.completed_assessments ?? 0 },
              { label: 'Average Score', val: `${analytics.summary.average_percentage ?? 0}%` },
              { label: 'Passed', val: analytics.summary.passed_assessments ?? 0 },
            ].map((k) => (
              <div key={k.label} className="dark-panel rounded-2xl p-5">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{k.label}</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="dark-panel rounded-2xl p-5 sm:p-6">
              <h2 className="font-bold text-white mb-1">Topic-Wise Performance (%)</h2>
              <p className="text-xs text-slate-400 mb-4">Topics below 50% (red) trigger personalized study plans.</p>
              {analytics.topic_performance.length === 0 ? (
                <p className="text-sm text-slate-400">Complete an assessment with released results to view topic analytics.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.topic_performance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="topic_name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />
                      <Bar dataKey="percentage" name="Score %" radius={[8, 8, 0, 0]}>
                        {analytics.topic_performance.map((entry, idx) => (
                          <Cell key={idx} fill={entry.needs_improvement ? '#f87171' : '#34d399'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="dark-panel rounded-2xl p-5 sm:p-6 space-y-3">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" /> Personalized Learning Recommendations
              </h2>
              {recommendations.length === 0 ? (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 text-sm">
                  Great job! You currently have no topics below the 50% threshold.
                </div>
              ) : (
                recommendations.map((r) => (
                  <div key={r.id} className="p-4 rounded-2xl border border-amber-400/25 bg-amber-500/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-200 flex items-center gap-1">
                        <AlertTriangle className="h-3.5 w-3.5" /> {r.topic_name} ({r.course_title})
                      </span>
                      <span className="text-xs font-bold bg-red-500/20 text-red-200 px-2.5 py-0.5 rounded-full">
                        {r.score_percentage}%
                      </span>
                    </div>
                    <p className="text-sm text-slate-200">{r.recommendation_text}</p>
                    {r.resource && (
                      <button
                        onClick={() => {
                          setCourseFilter(String(r.course_id));
                          setTab('courses');
                        }}
                        className="text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
                      >
                        Open Recommended Material: {r.resource.title} →
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* PROFILE TAB */}
      {tab === 'profile' && <ProfilePanel />}

      {/* Material Reader Modal + Topic Practice Quiz */}
      {readingMaterial && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="dark-panel rounded-3xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <span className="text-xs font-bold text-cyan-300">
                  {readingMaterial.course_title} • {readingMaterial.topic_name}
                </span>
                <h3 className="font-extrabold text-xl text-white mt-1">{readingMaterial.title}</h3>
              </div>
              <button
                onClick={() => {
                  setReadingMaterial(null);
                  setMiniQuiz(null);
                }}
                className="p-1.5 rounded-xl bg-white/10 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {readingMaterial.content_text && (
              <pre className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap bg-white/[0.03] border border-white/10 rounded-2xl p-4 overflow-x-auto">
                {readingMaterial.content_text}
              </pre>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => downloadMaterial(readingMaterial, 'pdf')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </button>
                <button
                  onClick={() => downloadMaterial(readingMaterial, 'doc')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Download DOC
                </button>
              </div>
              {readingMaterial.topic_id && (
                <button
                  onClick={() => startTopicMiniQuiz(readingMaterial)}
                  disabled={miniLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl shimmer-btn text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {miniLoading ? 'Loading Practice Quiz...' : 'Mark Topic Complete & Take Quick Quiz'}
                </button>
              )}
            </div>

            {miniQuiz && (
              <div className="mt-4 pt-4 border-t border-white/10 space-y-4">
                <h4 className="font-extrabold text-white text-base">
                  Quick Practice Quiz: {miniQuiz.topic_name}
                </h4>
                {miniQuiz.questions.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-2xl border border-white/10 bg-white/[0.02] space-y-2.5">
                    <p className="font-bold text-sm text-white">
                      {idx + 1}. {q.question_text}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {['A', 'B', 'C', 'D'].map((opt) => {
                        const chosen = miniAnswers[idx] === opt;
                        const isCorrectOpt = q.correct_option === opt;
                        let style = 'border-white/10 bg-white/[0.03] text-slate-300';
                        if (miniSubmitted) {
                          if (isCorrectOpt) style = 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 font-bold';
                          else if (chosen) style = 'border-red-400/50 bg-red-500/15 text-red-200';
                        } else if (chosen) {
                          style = 'border-indigo-500 bg-indigo-500/20 text-white font-bold';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={miniSubmitted}
                            onClick={() => setMiniAnswers((prev) => ({ ...prev, [idx]: opt }))}
                            className={`text-left p-2.5 rounded-xl border text-xs transition cursor-pointer ${style}`}
                          >
                            <strong className="mr-1.5">{opt}.</strong>
                            {q[`option_${opt.toLowerCase()}`]}
                          </button>
                        );
                      })}
                    </div>
                    {miniSubmitted && q.explanation && (
                      <p className="text-xs text-slate-400 bg-white/5 p-2 rounded-lg">{q.explanation}</p>
                    )}
                  </div>
                ))}
                {!miniSubmitted ? (
                  <button
                    onClick={() => setMiniSubmitted(true)}
                    className="px-5 py-2.5 rounded-xl shimmer-btn text-white text-xs font-bold cursor-pointer"
                  >
                    Check Answers
                  </button>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-xs font-bold">
                    Practice Score:{' '}
                    {miniQuiz.questions.filter((q, idx) => miniAnswers[idx] === q.correct_option).length} /{' '}
                    {miniQuiz.questions.length}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Result Modal */}
      {resultModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="dark-panel rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-extrabold text-lg text-white">{resultModal.title}</h3>
                <p className="text-xs text-slate-400">{resultModal.course_title}</p>
              </div>
              <button onClick={() => setResultModal(null)} className="p-1.5 rounded-xl bg-white/10 text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            {!resultModal.results_released ? (
              <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-400/25 text-amber-200 text-sm flex items-center gap-3">
                <Lock className="h-5 w-5 shrink-0" />
                <span>{resultModal.message}</span>
              </div>
            ) : (
              <>
                <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase">Graded Score</p>
                    <p className="text-2xl font-extrabold text-white">
                      {resultModal.score}/{resultModal.total_marks} ({resultModal.percentage}%)
                    </p>
                  </div>
                  <span
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                      resultModal.passed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {resultModal.passed ? 'PASSED' : 'NEEDS IMPROVEMENT'}
                  </span>
                </div>

                {resultModal.ai_feedback && (
                  <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-400/25 text-sm text-indigo-200">
                    {resultModal.ai_feedback}
                  </div>
                )}

                <div className="space-y-3">
                  {resultModal.questions.map((q, idx) => (
                    <div key={q.id} className="p-4 rounded-2xl border border-white/10 bg-white/[0.02] space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-sm text-white">
                          {idx + 1}. {q.question_text}
                        </p>
                        {q.is_correct ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-400">
                        Your Answer: <strong className="text-white">{q.selected_option || 'Unanswered'}</strong> | Correct Answer:{' '}
                        <strong className="text-emerald-300">{q.correct_option}</strong>
                      </p>
                      {q.explanation && <p className="text-xs text-slate-300 bg-white/5 p-2.5 rounded-xl">{q.explanation}</p>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
