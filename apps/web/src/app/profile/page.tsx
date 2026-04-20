import ProfileClient from './ProfileClient';

export default function ProfilePage() {
  return (
    <main className="min-h-screen bg-background text-text-1 pb-24">
      <div className="max-w-2xl mx-auto px-4 pt-14">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-text-3 mb-1">Профіль</p>
          <h1 className="text-[32px] font-bold tracking-tight leading-tight">Налаштування</h1>
        </div>
        <ProfileClient />
      </div>
    </main>
  );
}
