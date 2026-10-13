import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Sparkles, Target, Brain, Clock3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const INTERESTS = [
  'Artificial Intelligence', 'Programming', 'Computer Science', 'Psychology',
  'Business', 'History', 'Science', 'Self Improvement', 'Literature',
  'Fiction', 'Philosophy', 'Data Science', 'Design', 'Finance',
];

const GENRES = [
  'Fiction', 'Mystery', 'Science Fiction', 'Fantasy', 'Biography',
  'History', 'Psychology', 'Self Help', 'Technology', 'Academic',
];

const GOALS = [
  'Learn something new', 'Prepare for academics', 'Build a skill',
  'Research a topic', 'Read for leisure', 'Explore new subjects',
];

function ChoiceCard({ label, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group rounded-2xl border p-4 text-left transition-all ${
        selected
          ? 'border-purple-500 bg-purple-50 shadow-lg shadow-purple-100'
          : 'border-gray-200 bg-white hover:-translate-y-0.5 hover:border-purple-300 hover:shadow-md'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-gray-800">{label}</span>
        <span className={`flex h-6 w-6 items-center justify-center rounded-full border ${selected ? 'border-purple-600 bg-purple-600 text-white' : 'border-gray-300 text-transparent'}`}>
          <Check className="h-4 w-4" />
        </span>
      </div>
    </button>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const [profile, setProfile] = useState(null);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    interests: [],
    preferredGenres: [],
    learningGoals: [],
    skillLevel: 'beginner',
    preferredLength: 'any',
    purpose: 'any',
  });

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }

    const load = async () => {
      try {
        const response = await api.get('/api/auth/personalization', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const p = response.data?.personalization;
        setProfile(p);
        setForm({
          interests: p?.interests || [],
          preferredGenres: p?.preferredGenres || [],
          learningGoals: p?.learningGoals || [],
          skillLevel: p?.skillLevel === 'not-specified' ? 'beginner' : (p?.skillLevel || 'beginner'),
          preferredLength: p?.readingPreferences?.preferredLength || 'any',
          purpose: p?.readingPreferences?.purpose || 'any',
        });
      } catch (err) {
        console.error('Onboarding load error:', err);
      }
    };

    load();
  }, [navigate, token]);

  const userName = localStorage.getItem('username') || 'Reader';

  const toggle = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].includes(value)
        ? current[field].filter((item) => item !== value)
        : [...current[field], value],
    }));
  };

  const canContinue = useMemo(() => {
    if (step === 1) return form.interests.length > 0;
    if (step === 2) return form.learningGoals.length > 0;
    return true;
  }, [form, step]);

  const save = async () => {
    try {
      setSaving(true);
      setError('');

      await api.put('/api/auth/personalization', {
        interests: form.interests,
        preferredTopics: form.interests,
        preferredGenres: form.preferredGenres,
        learningGoals: form.learningGoals,
        skillLevel: form.skillLevel,
        readingPreferences: {
          preferredLength: form.preferredLength,
          difficulty: form.skillLevel,
          purpose: form.purpose,
          language: 'English',
        },
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      navigate('/home');
    } catch (err) {
      console.error('Onboarding save error:', err);
      setError(err.response?.data?.message || 'Unable to save your preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d1a] text-white">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="absolute -bottom-40 -right-20 h-[32rem] w-[32rem] rounded-full bg-blue-600/15 blur-3xl" />
      </div>

      <main className="relative mx-auto flex min-h-screen max-w-6xl items-center px-5 py-10">
        <div className="grid w-full gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <section className="hidden rounded-[2rem] border border-white/10 bg-white/[0.04] p-8 lg:flex lg:flex-col lg:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 shadow-xl">
                  <BookOpen className="h-6 w-6" />
                </div>
                <span className="text-xl font-bold tracking-tight">LIBRIS</span>
              </div>

              <div className="mt-20">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-purple-300">Personalize your journey</p>
                <h1 className="mt-4 text-5xl font-bold leading-tight">Let's make LIBRIS understand you.</h1>
                <p className="mt-5 max-w-md text-lg leading-8 text-slate-300">Tell us what you care about and what you want to achieve. Your answers will shape your first recommendations.</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-sm text-slate-300">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><Sparkles className="mb-3 h-5 w-5 text-purple-300" />Personalized</div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><Target className="mb-3 h-5 w-5 text-blue-300" />Goal-aware</div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><Brain className="mb-3 h-5 w-5 text-pink-300" />Adaptive</div>
            </div>
          </section>

          <section className="rounded-[2rem] bg-white p-6 text-gray-900 shadow-2xl sm:p-9">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-purple-600">Welcome, {userName}</p>
                <h2 className="mt-1 text-3xl font-bold">Build your reader profile</h2>
              </div>
              <span className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-500">{step}/3</span>
            </div>

            <div className="mb-8 h-2 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-gradient-to-r from-purple-600 to-blue-500 transition-all" style={{ width: `${(step / 3) * 100}%` }} />
            </div>

            {step === 1 && (
              <div>
                <div className="mb-6 flex items-start gap-3">
                  <Sparkles className="mt-1 h-6 w-6 text-purple-600" />
                  <div><h3 className="text-xl font-bold">What are you interested in?</h3><p className="mt-1 text-gray-500">Choose a few topics so LIBRIS can understand your starting point.</p></div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {INTERESTS.map((item) => <ChoiceCard key={item} label={item} selected={form.interests.includes(item)} onClick={() => toggle('interests', item)} />)}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="mb-6 flex items-start gap-3">
                  <Target className="mt-1 h-6 w-6 text-purple-600" />
                  <div><h3 className="text-xl font-bold">What do you want from LIBRIS?</h3><p className="mt-1 text-gray-500">Your goals will influence recommendations and future learning paths.</p></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {GOALS.map((item) => <ChoiceCard key={item} label={item} selected={form.learningGoals.includes(item)} onClick={() => toggle('learningGoals', item)} />)}
                </div>

                <h4 className="mb-3 mt-8 font-bold">Current level</h4>
                <div className="grid grid-cols-3 gap-3">
                  {['beginner', 'intermediate', 'advanced'].map((item) => <ChoiceCard key={item} label={item[0].toUpperCase() + item.slice(1)} selected={form.skillLevel === item} onClick={() => setForm((c) => ({ ...c, skillLevel: item }))} />)}
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <div className="mb-6 flex items-start gap-3">
                  <Clock3 className="mt-1 h-6 w-6 text-purple-600" />
                  <div><h3 className="text-xl font-bold">What kind of reading suits you?</h3><p className="mt-1 text-gray-500">These preferences help us rank resources more intelligently.</p></div>
                </div>

                <h4 className="mb-3 font-bold">Preferred length</h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {['short', 'medium', 'long', 'any'].map((item) => <ChoiceCard key={item} label={item[0].toUpperCase() + item.slice(1)} selected={form.preferredLength === item} onClick={() => setForm((c) => ({ ...c, preferredLength: item }))} />)}
                </div>

                <h4 className="mb-3 mt-8 font-bold">Preferred genres</h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {GENRES.map((item) => <ChoiceCard key={item} label={item} selected={form.preferredGenres.includes(item)} onClick={() => toggle('preferredGenres', item)} />)}
                </div>

                <h4 className="mb-3 mt-8 font-bold">Main reading purpose</h4>
                <select value={form.purpose} onChange={(e) => setForm((c) => ({ ...c, purpose: e.target.value }))} className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 outline-none focus:border-purple-500">
                  <option value="any">A bit of everything</option>
                  <option value="learning">Learning</option>
                  <option value="academic">Academic</option>
                  <option value="research">Research</option>
                  <option value="skill-building">Skill building</option>
                  <option value="leisure">Leisure</option>
                  <option value="exploration">Exploration</option>
                </select>
              </div>
            )}

            {error && <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{error}</div>}

            <div className="mt-9 flex items-center justify-between gap-3">
              <button type="button" disabled={step === 1 || saving} onClick={() => setStep((s) => s - 1)} className="rounded-xl px-5 py-3 font-semibold text-gray-500 hover:bg-gray-100 disabled:invisible">Back</button>
              {step < 3 ? (
                <button type="button" disabled={!canContinue} onClick={() => setStep((s) => s + 1)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40">Continue <ArrowRight className="h-4 w-4" /></button>
              ) : (
                <button type="button" disabled={saving} onClick={save} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-3 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 disabled:opacity-50">{saving ? 'Saving...' : 'Start my LIBRIS journey'} <ArrowRight className="h-4 w-4" /></button>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
