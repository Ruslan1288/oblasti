import OutageClient from './OutageClient';

export default function OutagePage() {
  return (
    <main className="min-h-screen bg-[#0A0A0A] text-white pb-24">
      <div className="max-w-2xl mx-auto px-4 pt-14">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#8E8E93] mb-1">Графік світла</p>
          <h1 className="text-[32px] font-bold tracking-tight leading-tight">Відключення</h1>
        </div>
        <OutageClient />
      </div>
    </main>
  );
}
