import { useState, useEffect } from 'react';
import { useStore } from '../context/StoreContext';

export function NotebookScreen() {
  const { notes, saveNote, deleteNote } = useStore();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const activeNotes = notes
    .filter((n) => !n.is_deleted)
    .filter(
      (n) =>
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.body.toLowerCase().includes(searchQuery.toLowerCase()),
    );

  // Default selection
  useEffect(() => {
    if (activeNotes.length > 0 && (!selectedId || !activeNotes.some((n) => n.id === selectedId))) {
      setSelectedId(activeNotes[0].id);
    }
  }, [activeNotes, selectedId]);

  const selectedNote = notes.find((n) => n.id === selectedId && !n.is_deleted);

  const handleCreateNote = async () => {
    const newId = 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4);
    await saveNote(newId, 'নতুন নোট', '');
    setSelectedId(newId);
  };

  const handleTitleChange = (val: string) => {
    if (!selectedNote) return;
    void saveNote(selectedNote.id, val, selectedNote.body);
  };

  const handleBodyChange = (val: string) => {
    if (!selectedNote) return;
    void saveNote(selectedNote.id, selectedNote.title, val);
  };

  const handleDelete = async (id: string) => {
    await deleteNote(id);
    if (selectedId === id) {
      const remaining = activeNotes.filter((n) => n.id !== id);
      setSelectedId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  return (
    <div className="flex flex-col h-full gap-gutter-md max-w-6xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-sm bg-light-surface-container-lowest p-gutter-md rounded-2xl border border-light-outline-variant shadow-sm">
        <div>
          <h1 className="font-headline text-[24px] font-bold text-light-on-surface">
            নোটবুক (ক্লাউড সিংক)
          </h1>
          <p className="font-label text-[13px] text-light-on-surface-variant">
            ফায়ারবেস ক্লাউডের সাথে রিয়েল-টাইম সিংক হয়। ইন্টারনেট ছাড়াও কাজ করে এবং অনলাইনে আসলেই সিংক হয়ে যায়।
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCreateNote()}
          className="flex items-center gap-2 bg-light-primary text-light-on-primary px-4 py-2.5 rounded-xl font-title text-[14px] font-semibold hover:opacity-95 transition-all shadow-sm active:scale-95 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span>নতুন নোট তৈরি করুন</span>
        </button>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md flex-1 min-h-[500px]">
        {/* Sidebar */}
        <div className="md:col-span-5 lg:col-span-4 flex flex-col gap-gutter-sm bg-light-surface-container-lowest p-gutter-md rounded-2xl border border-light-outline-variant shadow-sm overflow-hidden">
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined absolute left-3.5 text-[20px] text-light-on-surface-variant pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নোট খুঁজুন..."
              className="w-full h-11 pl-11 pr-4 rounded-xl border border-light-outline-variant bg-light-surface-container-low font-body text-[14px] text-light-on-surface outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-2 overflow-y-auto flex-1 pr-1">
            {activeNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-light-on-surface-variant gap-2">
                <span className="material-symbols-outlined text-[40px] opacity-40">
                  note_stack_add
                </span>
                <p className="font-label text-[14px]">কোনো নোট পাওয়া যায়নি</p>
              </div>
            ) : (
              activeNotes.map((note) => {
                const isSelected = note.id === selectedId;
                const dateStr = new Date(note.updated_at).toLocaleString('bn-BD', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={note.id}
                    onClick={() => setSelectedId(note.id)}
                    className={`group relative flex flex-col gap-1 p-3.5 rounded-xl cursor-pointer border transition-all ${
                      isSelected
                        ? 'bg-light-primary/10 border-light-primary shadow-sm'
                        : 'bg-light-surface-container-low/60 border-light-outline-variant/60 hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-title text-[15px] font-semibold text-light-on-surface truncate">
                        {note.title.trim() || 'শিরোনামহীন নোট'}
                      </h3>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(note.id);
                        }}
                        aria-label="নোট ডিলিট করুন"
                        className="opacity-0 group-hover:opacity-100 p-1 text-light-on-surface-variant hover:text-rose-600 transition-opacity rounded"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                    <p className="font-body text-[13px] text-light-on-surface-variant line-clamp-2">
                      {note.body.trim() || 'কিছু লেখা হয়নি...'}
                    </p>
                    <span className="font-label text-[11px] text-light-on-surface-variant/70 pt-1">
                      আপডেট: {dateStr}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Editor */}
        <div className="md:col-span-7 lg:col-span-8 flex flex-col gap-gutter-sm bg-light-surface-container-lowest p-gutter-lg rounded-2xl border border-light-outline-variant shadow-sm">
          {selectedNote ? (
            <div className="flex flex-col gap-gutter-md h-full">
              <div className="flex items-center justify-between gap-4 border-b border-light-outline-variant pb-3">
                <input
                  type="text"
                  value={selectedNote.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="নোটের শিরোনাম লিখুন..."
                  className="w-full font-headline text-[22px] font-bold text-light-on-surface bg-transparent outline-none border-none placeholder:text-light-on-surface-variant/40"
                />
                <button
                  type="button"
                  onClick={() => void handleDelete(selectedNote.id)}
                  aria-label="নোট ডিলিট করুন"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors text-[13px] font-label font-medium shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                  <span>মুছে ফেলুন</span>
                </button>
              </div>

              <textarea
                value={selectedNote.body}
                onChange={(e) => handleBodyChange(e.target.value)}
                placeholder="এখানে আপনার নোট বিস্তারিত লিখুন... (ক্লাউডে সাথে সাথেই সিংক হবে)"
                className="w-full flex-1 font-body text-[15px] text-light-on-surface bg-transparent outline-none resize-none leading-relaxed placeholder:text-light-on-surface-variant/40 min-h-[350px]"
              />

              <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant/60 font-label text-[12px] text-light-on-surface-variant">
                <span className="flex items-center gap-1 text-emerald-600 font-semibold">
                  <span className="material-symbols-outlined text-[16px]">cloud_done</span>
                  ফায়ারবেস ক্লাউডে সিংক সম্পন্ন
                </span>
                <span>
                  সর্বশেষ আপডেট:{' '}
                  {new Date(selectedNote.updated_at).toLocaleTimeString('bn-BD', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-20 text-center text-light-on-surface-variant gap-3">
              <span className="material-symbols-outlined text-[48px] opacity-40">
                edit_note
              </span>
              <p className="font-headline text-[18px] font-semibold">কোনো নোট সিলেক্ট করা হয়নি</p>
              <p className="font-body text-[14px] max-w-xs">
                বাম দিকের তালিকা থেকে একটি নোট সিলেক্ট করুন অথবা নতুন নোট তৈরি করুন।
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
