import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import { Camera, Save, CheckCircle2, Lock, KeyRound, AlertCircle } from 'lucide-react';

export default function ProfilePanel() {
  const { user, updateUser } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [form, setForm] = useState({
    name: user?.name || '',
    user_code: user?.user_code || '',
    roll_number: user?.roll_number || '',
    branch: user?.branch || '',
    section: user?.section || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [pwMsg, setPwMsg] = useState({ text: '', isError: false });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await api.patch('/api/auth/profile', form);
      updateUser(res.data);
      setSavedMsg('Profile updated successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSavedMsg('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/api/auth/profile/photo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(res.data);
      setSavedMsg('Profile photo updated.');
    } finally {
      setUploading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg({ text: '', isError: false });
    try {
      const res = await api.post('/api/auth/change-password', pwForm);
      setPwForm({ current_password: '', new_password: '' });
      setPwMsg({ text: res.data.message, isError: false });
    } catch (err) {
      setPwMsg({ text: err.response?.data?.detail || 'Failed to update password', isError: true });
    }
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="dark-panel rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-white/10">
          <div className="relative w-24 h-24 shrink-0">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                className="w-24 h-24 rounded-2xl object-cover ring-2 ring-indigo-500/40"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-2xl font-extrabold flex items-center justify-center">
                {initials}
              </div>
            )}
            <label
              className="absolute -bottom-2 -right-2 h-9 w-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center cursor-pointer shadow-lg"
              title="Upload Profile Photo"
            >
              <Camera className="h-4 w-4" />
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div>
            <h2 className="text-xl font-extrabold text-white">{user?.name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            <div className="flex flex-wrap gap-2 mt-2.5">
              <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                {user?.role}
              </span>
              {user?.user_code && (
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white/5 text-slate-300 border border-white/10">
                  ID: {user.user_code}
                </span>
              )}
              {user?.roll_number && (
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white/5 text-slate-300 border border-white/10">
                  Roll: {user.roll_number}
                </span>
              )}
            </div>
            {uploading && <p className="text-xs text-indigo-400 mt-1">Uploading photo...</p>}
          </div>
        </div>

        {!isAdmin && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-indigo-500/10 border border-indigo-400/20 text-xs text-indigo-300 font-semibold">
            <Lock className="h-4 w-4 shrink-0" />
            <span>Profile details are managed by Administration. You can update your profile photo and password below.</span>
          </div>
        )}

        {savedMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-xs font-bold">
            <CheckCircle2 className="h-4 w-4" /> {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Full Name</label>
              <input
                required
                disabled={!isAdmin}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                {user?.role === 'student' ? 'Student ID' : user?.role === 'instructor' ? 'Faculty ID' : 'Admin ID'}
              </label>
              <input
                disabled={!isAdmin}
                value={form.user_code}
                onChange={(e) => setForm({ ...form, user_code: e.target.value })}
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
              />
            </div>

            {user?.role === 'student' && (
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Roll Number</label>
                <input
                  disabled={!isAdmin}
                  value={form.roll_number || 'Not Assigned'}
                  onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                  className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                {user?.role === 'student' ? 'Branch / Program' : 'Department'}
              </label>
              <input
                disabled={!isAdmin}
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                {user?.role === 'student' ? 'Section' : 'Designation / Office'}
              </label>
              <input
                disabled={!isAdmin}
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Phone Number</label>
              <input
                disabled={!isAdmin}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Bio / Additional Info</label>
            <textarea
              rows={2}
              disabled={!isAdmin}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="dark-input w-full px-3.5 py-2.5 rounded-xl text-sm disabled:opacity-65 disabled:cursor-not-allowed"
            />
          </div>

          {isAdmin && (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl shimmer-btn text-white text-sm font-bold cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          )}
        </form>
      </div>

      {/* Change Password Card */}
      <form onSubmit={handleChangePassword} className="dark-panel rounded-3xl p-6 sm:p-8 space-y-4">
        <h3 className="font-bold text-white flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-indigo-400" /> Security &amp; Password
        </h3>
        {pwMsg.text && (
          <div
            className={`flex items-center gap-2 p-3 rounded-xl text-xs font-bold border ${
              pwMsg.isError
                ? 'bg-red-500/15 border-red-400/25 text-red-300'
                : 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300'
            }`}
          >
            {pwMsg.isError ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            {pwMsg.text}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            className="dark-input px-3.5 py-2.5 rounded-xl text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password (min 6 chars)"
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            className="dark-input px-3.5 py-2.5 rounded-xl text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer">
          Update Password
        </button>
      </form>
    </div>
  );
}
