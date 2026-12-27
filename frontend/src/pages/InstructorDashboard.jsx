import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import ProfilePanel from '../components/ProfilePanel';
import api from '../api/client';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  X,
  Plus,
  BookOpen,
  FileText,
  ClipboardCheck,
  BarChart3,
  Download,
  Eye,
  EyeOff,
  Send,
  CalendarClock,
  Ban,
  RefreshCw,
  UserCircle,
  Upload,
} from 'lucide-react';

export default function InstructorDashboard() {
  const [tab, setTab] = useState('assessments');
  const [courses, setCourses] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [analytics, setAnalytics] = useState({
    summary: {},
    topic_performance: [],
    score_distribution: [],
    enrolled_students: [],
    student_results: [],
  });
  const [selectedCourseFilter, setSelectedCourseFilter] = useState('');
  const [message, setMessage] = useState({ text: '', type: 'info' });
  const [feedbackPreview, setFeedbackPreview] = useState(null);
  const [readingMaterial, setReadingMaterial] = useState(null);
  const [scheduling, setScheduling] = useState(false);

  const [topicForm, setTopicForm] = useState({ course_id: '', name: '', description: '' });
  const [matForm, setMatForm] = useState({ course_id: '', topic_id: '', title: '', content_text: '', file: null });

  const [assessForm, setAssessForm] = useState({
    course_id: '',
    title: '',
    description: '',
    duration_minutes: 20,
    passing_marks: 50,
    marks_per_question: 1,
    question_count: 5,
    difficulty: 'mixed',
    scheduled_start: '',
    deadline_at: '',
    topic_ids: [],
  });

  const [revokeModal, setRevokeModal] = useState(null);
  const [rescheduleModal, setRescheduleModal] = useState(null);

  const notify = (text, type = 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: 'info' }), 5000);
  };

  const loadAll = async () => {
    const [cRes, mRes, aRes, anRes] = await Promise.all([
      api.get('/api/instructor/courses'),
      api.get('/api/instructor/materials', { params: { course_id: selectedCourseFilter || undefined } }),
      api.get('/api/instructor/assessments', { params: { course_id: selectedCourseFilter || undefined } }),
      api.get('/api/instructor/analytics', { params: { course_id: selectedCourseFilter || undefined } }),
    ]);
    setCourses(cRes.data);
    setMaterials(mRes.data);
    setAssessments(aRes.data);
    setAnalytics(anRes.data);
  };

  useEffect(() => {
    loadAll();
  }, [selectedCourseFilter]);

  const currentMatTopics = courses.find((c) => String(c.id) === String(matForm.course_id))?.topics || [];
  const currentAssessTopics = courses.find((c) => String(c.id) === String(assessForm.course_id))?.topics || [];

  const handleAddTopic = async (e) => {
    e.preventDefault();
    await api.post('/api/instructor/topics', { ...topicForm, course_id: Number(topicForm.course_id) });
    setTopicForm({ course_id: '', name: '', description: '' });
    notify('Course topic added.', 'success');
    loadAll();
  };

  const handleAddMaterial = async (e) => {
    e.preventDefault();
    if (matForm.file) {
      const fd = new FormData();
      fd.append('course_id', matForm.course_id);
      fd.append('title', matForm.title);
      if (matForm.topic_id) fd.append('topic_id', matForm.topic_id);
      if (matForm.content_text) fd.append('content_text', matForm.content_text);
      fd.append('file', matForm.file);
      await api.post('/api/instructor/materials/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } else {
      await api.post('/api/instructor/materials', {
        course_id: Number(matForm.course_id),
        topic_id: matForm.topic_id ? Number(matForm.topic_id) : null,
        title: matForm.title,
        content_type: 'pdf',
        content_text: matForm.content_text,
      });
    }
    setMatForm({ course_id: '', topic_id: '', title: '', content_text: '', file: null });
    notify('Learning material published.', 'success');
    loadAll();
  };

  const toggleTopicSelection = (tid) => {
    setAssessForm((prev) => {
      const exists = prev.topic_ids.includes(tid);
      return {
        ...prev,
        topic_ids: exists ? prev.topic_ids.filter((id) => id !== tid) : [...prev.topic_ids, tid],
      };
    });
  };

  const selectAllTopics = () => {
    const allIds = currentAssessTopics.map((t) => t.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => assessForm.topic_ids.includes(id));
    setAssessForm((prev) => ({
      ...prev,
      topic_ids: allSelected ? [] : allIds,
    }));
  };

  const toUtcIso = (localVal) => (localVal ? new Date(localVal).toISOString() : null);

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    setScheduling(true);
    try {
      const res = await api.post('/api/instructor/assessments', {
        course_id: Number(assessForm.course_id),
        title: assessForm.title,
        description: assessForm.description,
        duration_minutes: Number(assessForm.duration_minutes),
        passing_marks: Number(assessForm.passing_marks),
        marks_per_question: Number(assessForm.marks_per_question),
        question_count: Number(assessForm.question_count),
        difficulty: assessForm.difficulty,
        scheduled_start: toUtcIso(assessForm.scheduled_start),
        deadline_at: toUtcIso(assessForm.deadline_at),
        topic_ids: assessForm.topic_ids,
      });
      setAssessForm({
        course_id: '',
        title: '',
        description: '',
        duration_minutes: 20,
        passing_marks: 50,
        marks_per_question: 1,
        question_count: 5,
        difficulty: 'mixed',
        scheduled_start: '',
        deadline_at: '',
        topic_ids: [],
      });
      notify(`Scheduled assessment created (${res.data.question_count} questions generated dynamically).`, 'success');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to create assessment', 'error');
    } finally {
      setScheduling(false);
    }
  };

  const togglePublish = async (a) => {
    try {
      await api.patch(`/api/instructor/assessments/${a.id}`, { is_published: !a.is_published });
      notify(a.is_published ? 'Assessment unpublished.' : 'Assessment published to enrolled students!', 'success');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.detail || 'Could not update publish status', 'error');
    }
  };

  const toggleReleaseResults = async (a) => {
    await api.patch(`/api/instructor/assessments/${a.id}`, { results_released: !a.results_released });
    notify(a.results_released ? 'Results hidden from students.' : 'Results & explanations published to students!', 'success');
    loadAll();
  };

  const handleRevokeSubmit = async (e) => {
    e.preventDefault();
    const res = await api.post(`/api/instructor/assessments/${revokeModal.id}/revoke`, {
      reason: revokeModal.reason,
      reset_attempts: revokeModal.reset_attempts,
    });
    setRevokeModal(null);
    notify(`${res.data.message} (${res.data.cleared_attempts} attempt(s) cleared)`, 'success');
    loadAll();
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/api/instructor/assessments/${rescheduleModal.id}/reschedule`, {
        scheduled_start: toUtcIso(rescheduleModal.scheduled_start),
        deadline_at: toUtcIso(rescheduleModal.deadline_at),
        duration_minutes: Number(rescheduleModal.duration_minutes),
        reset_attempts: rescheduleModal.reset_attempts,
      });
      setRescheduleModal(null);
      notify('Assessment rescheduled and republished to students!', 'success');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to reschedule assessment', 'error');
    }
  };

  const downloadMaterial = async (m, format = 'pdf') => {
    if (m.file_url && format === 'original') {
      const a = document.createElement('a');
      a.href = m.file_url;
      a.download = m.title;
      a.click();
      return;
    }
    const res = await api.get(`/api/instructor/materials/${m.id}/download`, {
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

  const exportCSV = () => {
    const rows = [
      ['Student', 'Roll Number', 'Course', 'Assessment', 'Score', 'Total', 'Percentage', 'Passed'],
      ...analytics.student_results.map((r) => [
        r.student_name,
        r.roll_number || '',
        r.course_title,
        r.assessment_title,
        r.score,
        r.total_marks,
        `${r.percentage}%`,
        r.passed ? 'Pass' : 'Fail',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student_performance_report.csv';
    a.click();
  };

  const navTabs = [
    { id: 'assessments', label: 'Schedule & Control', icon: CalendarClock },
    { id: 'materials', label: 'Materials (PDF/DOC)', icon: BookOpen },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
  ];

  const heroBanner = (
    <div className="hero-obsidian rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
      <svg className="absolute right-6 bottom-0 opacity-20 pointer-events-none hidden sm:block" width="220" height="125" viewBox="0 0 220 125" fill="none">
        <path d="M10 105 C 55 25, 100 115, 145 30 S 190 65, 210 15" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="145" cy="30" r="5" fill="#22D3EE" />
        <circle cx="210" cy="15" r="5" fill="#34D399" />
      </svg>
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 mb-3">
            Faculty Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Course, Assessment &amp; Analytics Studio</h1>
          <p className="text-sm text-slate-400 mt-1">
            Schedule randomized multi-topic assessments, upload PDF/DOC study guides, and publish graded results
          </p>
        </div>
        <select
          value={selectedCourseFilter}
          onChange={(e) => setSelectedCourseFilter(e.target.value)}
          className="dark-input px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
        >
          <option value="">All Assigned Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <Layout hero={heroBanner}>
      {message.text && (
        <div
          className={`mb-5 p-3.5 rounded-2xl border text-sm font-semibold flex items-center justify-between ${
            message.type === 'error'
              ? 'bg-red-500/15 border-red-400/30 text-red-300'
              : 'bg-indigo-500/15 border-indigo-400/30 text-indigo-300'
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage({ text: '', type: 'info' })} className="ml-3 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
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
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1120]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-4 px-1 py-1.5">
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

      {/* TAB 1: SCHEDULE ASSESSMENT (QUESTIONS GENERATED ONLY DURING SCHEDULING) */}
      {tab === 'assessments' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateAssessment} className="dark-panel rounded-2xl p-5 sm:p-6 space-y-3.5 h-fit">
            <h2 className="font-bold text-white flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-indigo-400" /> Schedule Assessment
            </h2>
            <p className="text-xs text-slate-400">
              Select topics and difficulty. Questions are generated automatically during scheduling and randomized per student.
            </p>
            <select
              required
              value={assessForm.course_id}
              onChange={(e) => setAssessForm({ ...assessForm, course_id: e.target.value, topic_ids: [] })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="">Select Course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Assessment Title"
              value={assessForm.title}
              onChange={(e) => setAssessForm({ ...assessForm, title: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Questions / Student</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={assessForm.question_count}
                  onChange={(e) => setAssessForm({ ...assessForm, question_count: e.target.value })}
                  className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Difficulty</label>
                <select
                  value={assessForm.difficulty}
                  onChange={(e) => setAssessForm({ ...assessForm, difficulty: e.target.value })}
                  className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
                >
                  <option value="mixed">Mixed</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Duration (mins)</label>
                <input
                  type="number"
                  min={1}
                  value={assessForm.duration_minutes}
                  onChange={(e) => setAssessForm({ ...assessForm, duration_minutes: e.target.value })}
                  className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Passing %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={assessForm.passing_marks}
                  onChange={(e) => setAssessForm({ ...assessForm, passing_marks: e.target.value })}
                  className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Scheduled Start Time</label>
                <input
                  type="datetime-local"
                  value={assessForm.scheduled_start}
                  onChange={(e) => setAssessForm({ ...assessForm, scheduled_start: e.target.value })}
                  className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase">Submission Deadline</label>
                <input
                  type="datetime-local"
                  value={assessForm.deadline_at}
                  onChange={(e) => setAssessForm({ ...assessForm, deadline_at: e.target.value })}
                  className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-bold text-slate-300">
                  Select Topics ({assessForm.topic_ids.length} selected)
                </p>
                {currentAssessTopics.length > 0 && (
                  <button
                    type="button"
                    onClick={selectAllTopics}
                    className="text-xs font-bold text-indigo-400 hover:underline cursor-pointer"
                  >
                    {currentAssessTopics.every((t) => assessForm.topic_ids.includes(t.id))
                      ? 'Deselect All'
                      : 'Select All Topics'}
                  </button>
                )}
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5 border border-white/10 rounded-xl p-2.5 bg-white/[0.02]">
                {currentAssessTopics.length === 0 ? (
                  <p className="text-xs text-slate-500">Select a course above to choose topics.</p>
                ) : (
                  currentAssessTopics.map((t) => (
                    <label key={t.id} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer p-1.5 hover:bg-white/5 rounded-lg">
                      <input
                        type="checkbox"
                        checked={assessForm.topic_ids.includes(t.id)}
                        onChange={() => toggleTopicSelection(t.id)}
                        className="accent-indigo-500"
                      />
                      <span>{t.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <button
              disabled={scheduling}
              className="w-full py-2.5 rounded-xl shimmer-btn disabled:opacity-60 text-white text-sm font-bold cursor-pointer"
            >
              {scheduling ? 'Generating & Scheduling...' : 'Schedule Randomized Assessment'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3.5">
            {assessments.length === 0 ? (
              <div className="dark-panel rounded-2xl p-10 text-center">
                <ClipboardCheck className="h-8 w-8 text-indigo-400 mx-auto mb-2" />
                <p className="font-bold text-white">No Assessments Scheduled Yet</p>
                <p className="text-sm text-slate-400 mt-1">Select topics on the left to schedule your first randomized assessment.</p>
              </div>
            ) : (
              assessments.map((a) => (
                <div key={a.id} className="dark-panel rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-indigo-300">{a.course_title}</span>
                        {a.is_revoked && (
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-400/30">
                            REVOKED
                          </span>
                        )}
                      </div>
                      <h3 className="font-extrabold text-white text-lg">{a.title}</h3>
                      <p className="text-xs text-slate-400">
                        {a.question_count} Questions • {a.duration_minutes} mins • Pass: {a.passing_marks}% • {a.attempt_count} Attempts
                      </p>
                      {a.is_revoked && a.revoke_reason && (
                        <p className="text-xs text-red-300 bg-red-500/10 border border-red-400/20 px-2.5 py-1.5 rounded-lg mt-1">
                          Reason: {a.revoke_reason}
                        </p>
                      )}
                      {(a.scheduled_start || a.deadline_at) && (
                        <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
                          {a.scheduled_start && (
                            <span className="px-2 py-0.5 rounded-md bg-white/5 text-slate-300 border border-white/10">
                              Starts: {new Date(a.scheduled_start + 'Z').toLocaleString()}
                            </span>
                          )}
                          {a.deadline_at && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/20">
                              Deadline: {new Date(a.deadline_at + 'Z').toLocaleString()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {!a.is_revoked && (
                        <button
                          onClick={() => togglePublish(a)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                            a.is_published
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                              : 'bg-indigo-600 text-white'
                          }`}
                        >
                          <Send className="h-3.5 w-3.5" />
                          {a.is_published ? 'Published' : 'Publish Test'}
                        </button>
                      )}
                      <button
                        onClick={() => toggleReleaseResults(a)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                          a.results_released
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-400/30'
                            : 'bg-white/10 text-white hover:bg-white/15'
                        }`}
                      >
                        {a.results_released ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        {a.results_released ? 'Results Published' : 'Publish Results'}
                      </button>
                      {!a.is_revoked && (
                        <button
                          onClick={() =>
                            setRevokeModal({
                              id: a.id,
                              title: a.title,
                              reason: 'Technical issue encountered; assessment will be rescheduled.',
                              reset_attempts: true,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-400/25 text-xs font-bold cursor-pointer"
                        >
                          <Ban className="h-3.5 w-3.5" /> Revoke
                        </button>
                      )}
                      <button
                        onClick={() =>
                          setRescheduleModal({
                            id: a.id,
                            title: a.title,
                            scheduled_start: '',
                            deadline_at: '',
                            duration_minutes: a.duration_minutes,
                            reset_attempts: false,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-400/25 text-xs font-bold cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MATERIALS (UPLOAD PDF/DOC & DOWNLOAD PDF/DOC) */}
      {tab === 'materials' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-6">
            <form onSubmit={handleAddTopic} className="dark-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-indigo-400" /> Add Course Topic
              </h2>
              <select
                required
                value={topicForm.course_id}
                onChange={(e) => setTopicForm({ ...topicForm, course_id: e.target.value })}
                className="dark-input w-full px-3.5 py-2 rounded-xl text-sm"
              >
                <option value="">Select Course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Topic Name"
                value={topicForm.name}
                onChange={(e) => setTopicForm({ ...topicForm, name: e.target.value })}
                className="dark-input w-full px-3.5 py-2 rounded-xl text-sm"
              />
              <button className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-bold cursor-pointer">
                Add Topic
              </button>
            </form>

            <form onSubmit={handleAddMaterial} className="dark-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-white flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-400" /> Upload Course Material (PDF / DOC)
              </h2>
              <select
                required
                value={matForm.course_id}
                onChange={(e) => setMatForm({ ...matForm, course_id: e.target.value, topic_id: '' })}
                className="dark-input w-full px-3.5 py-2 rounded-xl text-sm"
              >
                <option value="">Select Course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
              <select
                value={matForm.topic_id}
                onChange={(e) => setMatForm({ ...matForm, topic_id: e.target.value })}
                className="dark-input w-full px-3.5 py-2 rounded-xl text-sm"
              >
                <option value="">Select Topic (Optional)</option>
                {currentMatTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Material Title"
                value={matForm.title}
                onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                className="dark-input w-full px-3.5 py-2 rounded-xl text-sm"
              />
              <textarea
                rows={4}
                placeholder="Detailed study notes / diagrams..."
                value={matForm.content_text}
                onChange={(e) => setMatForm({ ...matForm, content_text: e.target.value })}
                className="dark-input w-full px-3.5 py-2 rounded-xl text-sm"
              />
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl dark-input text-xs text-slate-300 cursor-pointer">
                <Upload className="h-4 w-4 text-indigo-400" />
                <span>{matForm.file ? matForm.file.name : 'Attach PDF / DOC / DOCX (Optional)'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md"
                  onChange={(e) => setMatForm({ ...matForm, file: e.target.files?.[0] || null })}
                  className="hidden"
                />
              </label>
              <button className="w-full py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer">
                Publish Material
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 space-y-3.5">
            {materials.map((m) => (
              <div
                key={m.id}
                onClick={() => setReadingMaterial(m)}
                className="dark-panel rounded-2xl p-5 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-bold text-cyan-300 bg-cyan-500/15 px-2.5 py-1 rounded-lg">
                    {m.course_title} {m.topic_name ? `• ${m.topic_name}` : ''}
                  </span>
                  <h3 className="font-bold text-white text-lg mt-2">{m.title}</h3>
                  <p className="text-sm text-slate-400 mt-1 line-clamp-2">{m.content_text || 'Click to open document'}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setReadingMaterial(m);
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
        </div>
      )}

      {/* TAB 3: ANALYTICS & ENROLLED STUDENTS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Courses', val: analytics.summary.total_courses ?? 0, accent: 'from-indigo-500 to-violet-500' },
              { label: 'Enrolled Students', val: analytics.summary.total_enrolled_students ?? 0, accent: 'from-cyan-500 to-blue-500' },
              { label: 'Attempts', val: analytics.summary.total_attempts ?? 0, accent: 'from-amber-500 to-orange-500' },
              { label: 'Avg Score', val: `${analytics.summary.avg_score ?? 0}%`, accent: 'from-fuchsia-500 to-pink-500' },
              { label: 'Pass Rate', val: `${analytics.summary.pass_rate ?? 0}%`, accent: 'from-emerald-500 to-teal-500' },
            ].map((k) => (
              <div key={k.label} className="dark-panel rounded-2xl p-5 relative overflow-hidden">
                <div className={`h-1 w-12 rounded-full bg-gradient-to-r ${k.accent} mb-3`} />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{k.label}</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 dark-panel rounded-2xl p-5 sm:p-6">
              <h2 className="font-bold text-white mb-4">Topic-Wise Class Accuracy (%)</h2>
              {analytics.topic_performance.length === 0 ? (
                <p className="text-sm text-slate-400">No attempt data available yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.topic_performance}>
                      <defs>
                        <linearGradient id="topicGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                          <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.8} />
                        </linearGradient>
                      </defs>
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
                      <Bar dataKey="accuracy_percentage" name="Accuracy %" fill="url(#topicGrad)" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="dark-panel rounded-2xl p-5 sm:p-6">
              <h2 className="font-bold text-white mb-4">Score Distribution</h2>
              {analytics.score_distribution?.every((d) => d.count === 0) ? (
                <p className="text-sm text-slate-400">No graded attempts yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.score_distribution}
                        dataKey="count"
                        nameKey="band"
                        innerRadius={48}
                        outerRadius={78}
                        paddingAngle={4}
                      >
                        {['#ef4444', '#f59e0b', '#38bdf8', '#10b981'].map((col, idx) => (
                          <Cell key={idx} fill={col} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          border: '1px solid rgba(255,255,255,0.12)',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Enrolled Students & Individual Analytics */}
          <div className="dark-panel rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-white">Enrolled Students &amp; Progress</h2>
                <p className="text-xs text-slate-400">Students enrolled in your assigned courses with live performance telemetry</p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                {analytics.enrolled_students?.length ?? 0} Students
              </span>
            </div>

            {!analytics.enrolled_students || analytics.enrolled_students.length === 0 ? (
              <p className="text-sm text-slate-400">No students enrolled in your courses yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {analytics.enrolled_students.map((stu) => (
                  <div key={stu.student_id} className="p-4 rounded-2xl border border-white/10 bg-white/[0.03] space-y-3">
                    <div className="flex items-center gap-3">
                      {stu.avatar_url ? (
                        <img src={stu.avatar_url} alt={stu.name} className="h-10 w-10 rounded-xl object-cover" />
                      ) : (
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white font-bold text-sm flex items-center justify-center">
                          {(stu.name || 'S')[0]}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-white text-sm truncate">{stu.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {stu.roll_number || stu.user_code || stu.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {stu.courses.map((cname) => (
                        <span key={cname} className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300">
                          {cname}
                        </span>
                      ))}
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">Avg Mastery ({stu.attempts_count} tests)</span>
                        <span className="font-bold text-white">{stu.avg_percentage}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            stu.avg_percentage >= 50
                              ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                              : 'bg-gradient-to-r from-red-500 to-amber-500'
                          }`}
                          style={{ width: `${Math.min(100, stu.avg_percentage)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="dark-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h2 className="font-bold text-white">Student Submissions</h2>
              <button
                onClick={exportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white/[0.03] text-slate-400 text-xs uppercase border-b border-white/10">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Assessment</th>
                    <th className="px-5 py-3">Score</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Evaluation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {analytics.student_results.map((r) => (
                    <tr key={r.attempt_id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-white">{r.student_name}</p>
                        <p className="text-xs text-slate-400">{r.roll_number || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-200">{r.assessment_title}</p>
                        <p className="text-xs text-slate-400">{r.course_title}</p>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-white">
                        {r.score}/{r.total_marks} ({r.percentage}%)
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            r.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'
                          }`}
                        >
                          {r.passed ? 'Passed' : 'Failed'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => setFeedbackPreview(r)}
                          className="text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
                        >
                          View Evaluation
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PROFILE */}
      {tab === 'profile' && <ProfilePanel />}

      {/* Material Reader Modal */}
      {readingMaterial && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="dark-panel rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <span className="text-xs font-bold text-cyan-300">
                  {readingMaterial.course_title} {readingMaterial.topic_name ? `• ${readingMaterial.topic_name}` : ''}
                </span>
                <h3 className="font-extrabold text-xl text-white mt-1">{readingMaterial.title}</h3>
              </div>
              <button onClick={() => setReadingMaterial(null)} className="p-1.5 rounded-xl bg-white/10 text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            {readingMaterial.content_text && (
              <pre className="font-mono text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap bg-white/[0.03] border border-white/10 rounded-2xl p-4 overflow-x-auto">
                {readingMaterial.content_text}
              </pre>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                onClick={() => downloadMaterial(readingMaterial, 'pdf')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl shimmer-btn text-white text-xs font-bold cursor-pointer"
              >
                <Download className="h-4 w-4" /> Download PDF
              </button>
              <button
                onClick={() => downloadMaterial(readingMaterial, 'doc')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-500/20 text-cyan-300 text-xs font-bold cursor-pointer"
              >
                <Download className="h-4 w-4" /> Download DOC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Modal */}
      {revokeModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleRevokeSubmit} className="dark-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
                <Ban className="h-5 w-5 text-red-400" /> Revoke Assessment
              </h3>
              <button type="button" onClick={() => setRevokeModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <textarea
              required
              rows={3}
              value={revokeModal.reason}
              onChange={(e) => setRevokeModal({ ...revokeModal, reason: e.target.value })}
              placeholder="Reason shown to students..."
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={revokeModal.reset_attempts}
                onChange={(e) => setRevokeModal({ ...revokeModal, reset_attempts: e.target.checked })}
                className="accent-red-500"
              />
              Reset affected student attempts so everyone can retake when rescheduled
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRevokeModal(null)} className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer">
                Confirm Revoke
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleRescheduleSubmit} className="dark-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-white flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-cyan-400" /> Reschedule Assessment
              </h3>
              <button type="button" onClick={() => setRescheduleModal(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">New Start Time</label>
              <input
                type="datetime-local"
                value={rescheduleModal.scheduled_start}
                onChange={(e) => setRescheduleModal({ ...rescheduleModal, scheduled_start: e.target.value })}
                className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">New Submission Deadline</label>
              <input
                type="datetime-local"
                value={rescheduleModal.deadline_at}
                onChange={(e) => setRescheduleModal({ ...rescheduleModal, deadline_at: e.target.value })}
                className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase">Duration (minutes)</label>
              <input
                type="number"
                min={1}
                value={rescheduleModal.duration_minutes}
                onChange={(e) => setRescheduleModal({ ...rescheduleModal, duration_minutes: e.target.value })}
                className="dark-input w-full mt-1 px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rescheduleModal.reset_attempts}
                onChange={(e) => setRescheduleModal({ ...rescheduleModal, reset_attempts: e.target.checked })}
                className="accent-cyan-500"
              />
              Also clear any previous attempts
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRescheduleModal(null)} className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-xs font-extrabold cursor-pointer">
                Reschedule &amp; Publish
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Evaluation Modal */}
      {feedbackPreview && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="dark-panel rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-white">Evaluation Summary</h3>
              <button onClick={() => setFeedbackPreview(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="text-xs text-slate-400">
              {feedbackPreview.student_name} • {feedbackPreview.assessment_title}
            </div>
            <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-400/25 text-sm text-indigo-200 leading-relaxed">
              {feedbackPreview.ai_feedback || 'Submission graded automatically.'}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
