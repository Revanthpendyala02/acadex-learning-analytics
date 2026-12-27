import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import ProfilePanel from '../components/ProfilePanel';
import api from '../api/client';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import {
  Users,
  BookOpen,
  GraduationCap,
  ClipboardList,
  Plus,
  Search,
  Trash2,
  CheckCircle,
  XCircle,
  ShieldCheck,
  UserCircle,
  Edit3,
  X,
} from 'lucide-react';

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [message, setMessage] = useState('');
  const [editingUser, setEditingUser] = useState(null);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    user_code: '',
    roll_number: '',
    branch: '',
    section: '',
  });
  const [newCourse, setNewCourse] = useState({ code: '', title: '', description: '', instructor_id: '' });
  const [newEnrollment, setNewEnrollment] = useState({ student_id: '', course_id: '' });

  const loadAll = async () => {
    const [sRes, uRes, cRes, eRes] = await Promise.all([
      api.get('/api/admin/stats'),
      api.get('/api/admin/users', { params: { search: search || undefined, role: roleFilter || undefined } }),
      api.get('/api/admin/courses', { params: { search: search || undefined } }),
      api.get('/api/admin/enrollments'),
    ]);
    setStats(sRes.data);
    setUsers(uRes.data);
    setCourses(cRes.data);
    setEnrollments(eRes.data);
  };

  useEffect(() => {
    loadAll();
  }, [search, roleFilter]);

  const notify = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 4000);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/users', {
        ...newUser,
        user_code: newUser.user_code || null,
        roll_number: newUser.role === 'student' ? newUser.roll_number : null,
        branch: newUser.branch || null,
        section: newUser.section || null,
      });
      setNewUser({
        name: '',
        email: '',
        password: '',
        role: 'student',
        user_code: '',
        roll_number: '',
        branch: '',
        section: '',
      });
      notify('User created successfully.');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to create user');
    }
  };

  const toggleUserActive = async (u) => {
    await api.patch(`/api/admin/users/${u.id}`, { is_active: !u.is_active });
    loadAll();
  };

  const handleSaveUserEdit = async (e) => {
    e.preventDefault();
    await api.patch(`/api/admin/users/${editingUser.id}`, {
      name: editingUser.name,
      role: editingUser.role,
      user_code: editingUser.user_code || '',
      roll_number: editingUser.roll_number || '',
      branch: editingUser.branch || '',
      section: editingUser.section || '',
    });
    setEditingUser(null);
    notify('User record updated by Admin.');
    loadAll();
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/courses', {
        ...newCourse,
        instructor_id: newCourse.instructor_id ? Number(newCourse.instructor_id) : null,
      });
      setNewCourse({ code: '', title: '', description: '', instructor_id: '' });
      notify('Course created successfully.');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to create course');
    }
  };

  const handleEnroll = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/enrollments', {
        student_id: Number(newEnrollment.student_id),
        course_id: Number(newEnrollment.course_id),
      });
      setNewEnrollment({ student_id: '', course_id: '' });
      notify('Student enrolled successfully.');
      loadAll();
    } catch (err) {
      notify(err.response?.data?.detail || 'Failed to enroll student');
    }
  };

  const handleRemoveEnrollment = async (id) => {
    await api.delete(`/api/admin/enrollments/${id}`);
    loadAll();
  };

  const instructors = users.filter((u) => u.role === 'instructor');
  const students = users.filter((u) => u.role === 'student');

  const navTabs = [
    { id: 'users', label: 'Users', icon: Users },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'enrollments', label: 'Enrollments', icon: GraduationCap },
    { id: 'profile', label: 'My Profile', icon: UserCircle },
  ];

  const heroBanner = (
    <div className="hero-obsidian rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
      <svg className="absolute right-4 top-2 opacity-15 pointer-events-none hidden sm:block" width="180" height="120" viewBox="0 0 180 120" fill="none">
        <rect x="20" y="20" width="50" height="50" rx="10" stroke="#A78BFA" strokeWidth="1.5" />
        <rect x="85" y="45" width="70" height="50" rx="10" stroke="#22D3EE" strokeWidth="1.5" />
        <circle cx="120" cy="30" r="14" stroke="#818CF8" strokeWidth="1.5" strokeDasharray="3 3" />
      </svg>
      <div className="relative z-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-purple-500/15 border border-purple-400/25 text-purple-300 mb-3">
          <ShieldCheck className="h-3.5 w-3.5" /> Executive Administration
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Platform Control Center</h1>
        <p className="text-sm text-slate-400 mt-1">Manage students, instructors, courses, and enrollments</p>
      </div>
    </div>
  );

  return (
    <Layout hero={heroBanner}>
      {message && (
        <div className="mb-5 p-3.5 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 text-sm font-semibold">
          {message}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Students', val: stats.total_students ?? 0, icon: GraduationCap, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/20', bar: 'from-emerald-400 to-teal-400' },
          { label: 'Instructors', val: stats.total_instructors ?? 0, icon: Users, color: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/20', bar: 'from-indigo-500 to-violet-500' },
          { label: 'Courses', val: stats.total_courses ?? 0, icon: BookOpen, color: 'text-purple-300 bg-purple-500/15 border-purple-400/20', bar: 'from-purple-500 to-pink-500' },
          { label: 'Assessments', val: stats.total_assessments ?? 0, icon: ClipboardList, color: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/20', bar: 'from-cyan-400 to-blue-500' },
        ].map((k) => (
          <div key={k.label} className="dark-panel rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div className={`h-1 w-10 rounded-full bg-gradient-to-r ${k.bar}`} />
            <div className="flex items-center gap-3.5">
              <div className={`h-11 w-11 rounded-xl border flex items-center justify-center ${k.color}`}>
                <k.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{k.label}</p>
                <p className="text-2xl font-extrabold text-white">{k.val}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {courses.length > 0 && (
        <div className="dark-panel rounded-2xl p-5 mb-6">
          <h2 className="font-bold text-white text-sm mb-3">Course Enrollment Distribution</h2>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={courses.slice(0, 12)}>
                <defs>
                  <linearGradient id="adminCourseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="enrolled_count" name="Enrolled Students" fill="url(#adminCourseGrad)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Desktop Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="hidden md:flex gap-1.5 bg-[#0B1120] p-1.5 rounded-2xl border border-white/10 w-fit">
          {navTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${
                tab === t.id
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="h-4 w-4 text-slate-500 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="dark-input w-full pl-10 pr-3 py-2 rounded-xl text-sm"
            />
          </div>
          {tab === 'users' && (
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="dark-input px-3 py-2 rounded-xl text-sm font-semibold"
            >
              <option value="">All Roles</option>
              <option value="student">Students</option>
              <option value="instructor">Instructors</option>
              <option value="admin">Admins</option>
            </select>
          )}
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B1120]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-4 px-2 py-1.5">
        {navTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition ${
              tab === t.id ? 'text-indigo-300 bg-indigo-500/15' : 'text-slate-400'
            }`}
          >
            <t.icon className="h-4 w-4 mb-0.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateUser} className="dark-panel rounded-2xl p-5 sm:p-6 space-y-3 h-fit">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-400" /> Add New User
            </h2>
            <input
              required
              placeholder="Full Name"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email Address"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <input
              required
              type="password"
              placeholder="Password (min 6 chars)"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              <option value="admin">Admin</option>
            </select>
            <input
              placeholder={newUser.role === 'student' ? 'Student ID (e.g. STU-105)' : newUser.role === 'instructor' ? 'Faculty ID (e.g. FAC-103)' : 'Admin ID (e.g. ADM-002)'}
              value={newUser.user_code}
              onChange={(e) => setNewUser({ ...newUser, user_code: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            {newUser.role === 'student' && (
              <input
                placeholder="Roll Number (e.g. 2026CS005)"
                value={newUser.roll_number}
                onChange={(e) => setNewUser({ ...newUser, roll_number: e.target.value })}
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Branch / Dept"
                value={newUser.branch}
                onChange={(e) => setNewUser({ ...newUser, branch: e.target.value })}
                className="dark-input w-full px-3 py-2 rounded-xl text-sm"
              />
              <input
                placeholder="Section / Title"
                value={newUser.section}
                onChange={(e) => setNewUser({ ...newUser, section: e.target.value })}
                className="dark-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer">
              Create User
            </button>
          </form>

          <div className="lg:col-span-2 dark-panel rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-white/[0.03] text-slate-400 text-xs uppercase border-b border-white/10">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">ID / Roll</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-white">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 capitalize font-semibold text-slate-300">{u.role}</td>
                    <td className="px-5 py-3.5 text-slate-400 font-mono text-xs">
                      {u.user_code || u.roll_number || '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      {u.is_active ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full">
                          <CheckCircle className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-300 bg-red-500/15 px-2.5 py-1 rounded-full">
                          <XCircle className="h-3 w-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-3">
                      <button
                        onClick={() => setEditingUser({ ...u })}
                        className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="text-xs font-bold text-indigo-300 hover:underline cursor-pointer"
                      >
                        {u.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* COURSES TAB */}
      {tab === 'courses' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateCourse} className="dark-panel rounded-2xl p-5 sm:p-6 space-y-3 h-fit">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-400" /> Create Course
            </h2>
            <input
              required
              placeholder="Course Code (e.g. CS401)"
              value={newCourse.code}
              onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <input
              required
              placeholder="Course Title"
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <textarea
              rows={3}
              placeholder="Description"
              value={newCourse.description}
              onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <select
              value={newCourse.instructor_id}
              onChange={(e) => setNewCourse({ ...newCourse, instructor_id: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="">Assign Instructor (Optional)</option>
              {instructors.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
            <button type="submit" className="w-full py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer">
              Create Course
            </button>
          </form>

          <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 h-fit">
            {courses.map((c) => (
              <div key={c.id} className="dark-panel rounded-2xl p-5">
                <span className="text-xs font-bold text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-lg">{c.code}</span>
                <h3 className="font-extrabold text-white mt-2.5">{c.title}</h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{c.description}</p>
                <div className="mt-4 pt-3 border-t border-white/10 flex justify-between text-xs text-slate-400">
                  <span>Instructor: {c.instructor_name || 'Unassigned'}</span>
                  <span className="font-bold text-cyan-300">{c.enrolled_count} enrolled</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ENROLLMENTS TAB */}
      {tab === 'enrollments' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={handleEnroll} className="dark-panel rounded-2xl p-5 sm:p-6 space-y-3 h-fit">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-400" /> Enroll Student
            </h2>
            <select
              required
              value={newEnrollment.student_id}
              onChange={(e) => setNewEnrollment({ ...newEnrollment, student_id: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="">Select Student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.roll_number || s.email})
                </option>
              ))}
            </select>
            <select
              required
              value={newEnrollment.course_id}
              onChange={(e) => setNewEnrollment({ ...newEnrollment, course_id: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="">Select Course</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
            <button type="submit" className="w-full py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer">
              Enroll Student
            </button>
          </form>

          <div className="lg:col-span-2 dark-panel rounded-2xl overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-white/[0.03] text-slate-400 text-xs uppercase border-b border-white/10">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {enrollments.map((en) => (
                  <tr key={en.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-white">{en.student_name}</p>
                      <p className="text-xs text-slate-400">{en.roll_number || en.student_email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      <span className="text-xs font-bold text-indigo-300 mr-1.5">{en.course_code}</span>
                      {en.course_title}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => handleRemoveEnrollment(en.id)}
                        className="text-red-400 hover:text-red-300 p-1.5 rounded-lg hover:bg-red-500/10 cursor-pointer"
                        title="Remove enrollment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'profile' && <ProfilePanel />}

      {editingUser && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form onSubmit={handleSaveUserEdit} className="dark-panel rounded-3xl max-w-md w-full p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-white">Edit User Record</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              required
              value={editingUser.name}
              onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
              placeholder="Full Name"
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            <select
              value={editingUser.role}
              onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              <option value="admin">Admin</option>
            </select>
            <input
              value={editingUser.user_code || ''}
              onChange={(e) => setEditingUser({ ...editingUser, user_code: e.target.value })}
              placeholder="ID (e.g. STU-101 / FAC-101)"
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            {editingUser.role === 'student' && (
              <input
                value={editingUser.roll_number || ''}
                onChange={(e) => setEditingUser({ ...editingUser, roll_number: e.target.value })}
                placeholder="Roll Number"
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            )}
            <div className="grid grid-cols-2 gap-2">
              <input
                value={editingUser.branch || ''}
                onChange={(e) => setEditingUser({ ...editingUser, branch: e.target.value })}
                placeholder="Branch / Dept"
                className="dark-input w-full px-3 py-2 rounded-xl text-sm"
              />
              <input
                value={editingUser.section || ''}
                onChange={(e) => setEditingUser({ ...editingUser, section: e.target.value })}
                placeholder="Section / Title"
                className="dark-input w-full px-3 py-2 rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingUser(null)} className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl shimmer-btn text-white text-xs font-bold cursor-pointer">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
