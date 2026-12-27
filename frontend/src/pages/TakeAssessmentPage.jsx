import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import { Clock, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';

export default function TakeAssessmentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [assessment, setAssessment] = useState(null);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    api
      .post(`/api/student/assessments/${id}/start`)
      .then((res) => {
        setAssessment(res.data);
        setRemainingSeconds(res.data.remaining_seconds);
        const initial = {};
        res.data.questions.forEach((q) => {
          if (q.selected_option) initial[q.id] = q.selected_option;
        });
        setAnswers(initial);
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Unable to start assessment');
      });
  }, [id]);

  useEffect(() => {
    if (remainingSeconds === null) return;
    if (remainingSeconds <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      handleSubmit(true);
      return;
    }
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [remainingSeconds]);

  const handleSelectOption = async (questionId, option) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    try {
      await api.post(`/api/student/assessments/${id}/answer`, {
        question_id: questionId,
        selected_option: option,
      });
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save answer');
    }
  };

  const handleSubmit = async (isAuto = false) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.post(`/api/student/assessments/${id}/submit`);
      navigate('/student', { replace: true });
    } catch (err) {
      if (!isAuto) {
        setError(err.response?.data?.detail || 'Submission failed');
        setSubmitting(false);
      } else {
        navigate('/student', { replace: true });
      }
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (error) {
    return (
      <Layout title="Assessment">
        <div className="max-w-lg mx-auto dark-panel rounded-3xl p-8 text-center space-y-4">
          <AlertCircle className="h-11 w-11 text-red-400 mx-auto" />
          <p className="text-white font-bold">{error}</p>
          <button
            onClick={() => navigate('/student')}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
          >
            Back to Student Portal
          </button>
        </div>
      </Layout>
    );
  }

  if (!assessment) {
    return (
      <Layout title="Loading Assessment...">
        <p className="text-sm text-slate-400">Preparing your timed assessment session...</p>
      </Layout>
    );
  }

  const currentQ = assessment.questions[activeIdx];

  return (
    <Layout title={assessment.title} subtitle="Answers & timer auto-save continuously across refreshes">
      {/* Sticky Exam HUD */}
      <div className="sticky top-16 z-20 dark-panel rounded-2xl p-3.5 sm:p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-slate-400 font-medium">
          Answered <strong className="text-white">{Object.keys(answers).length}</strong> /{' '}
          <strong className="text-white">{assessment.questions.length}</strong>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-bold text-sm ${
              remainingSeconds < 60
                ? 'bg-red-500/20 text-red-300 border border-red-400/30 animate-pulse'
                : 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30'
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatTime(remainingSeconds ?? 0)}
          </div>
          <button
            onClick={() => handleSubmit(false)}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 text-xs sm:text-sm font-extrabold shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? 'AI Grading...' : 'Submit'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        <div className="dark-panel rounded-2xl p-4 h-fit">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Question Navigator</p>
          <div className="grid grid-cols-5 lg:grid-cols-4 gap-2">
            {assessment.questions.map((q, idx) => {
              const isAnswered = Boolean(answers[q.id]);
              const isCurrent = idx === activeIdx;
              return (
                <button
                  key={q.id}
                  onClick={() => setActiveIdx(idx)}
                  className={`h-9 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isCurrent
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : isAnswered
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : 'bg-white/5 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          {currentQ && (
            <div className="dark-panel rounded-3xl p-5 sm:p-7 space-y-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-lg">
                  <Sparkles className="h-3 w-3" /> {currentQ.topic_name || 'AI Question'}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  Question {activeIdx + 1} of {assessment.questions.length} • {currentQ.marks} Mark(s)
                </span>
              </div>

              <p className="text-base sm:text-lg font-bold text-white leading-relaxed">{currentQ.question_text}</p>

              <div className="space-y-2.5">
                {['A', 'B', 'C', 'D'].map((opt) => {
                  const selected = answers[currentQ.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(currentQ.id, opt)}
                      className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border text-sm transition cursor-pointer flex items-start gap-3 ${
                        selected
                          ? 'border-indigo-500 bg-indigo-500/20 text-white font-bold'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-slate-300'
                      }`}
                    >
                      <span
                        className={`h-6 w-6 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                          selected ? 'bg-indigo-500 text-white' : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {opt}
                      </span>
                      <span>{currentQ[`option_${opt.toLowerCase()}`]}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between pt-3 border-t border-white/10">
                <button
                  disabled={activeIdx === 0}
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-xl bg-white/10 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  ← Previous
                </button>
                <button
                  disabled={activeIdx === assessment.questions.length - 1}
                  onClick={() => setActiveIdx((i) => Math.min(assessment.questions.length - 1, i + 1))}
                  className="px-4 py-2 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
