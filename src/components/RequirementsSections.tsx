import React, { useState } from 'react';
import {
  Check,
  Edit3,
  HelpCircle,
  MoveRight,
  Trash2,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  ConfirmedItem,
  MissingItem,
  MissingPriority,
  UnclearItem,
} from '../lib/types';
import type { SelectedHighlight } from './MessageEvidenceViewer';

interface RequirementsSectionsProps {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  selectedHighlight: SelectedHighlight | null;
  onSelectQuote: (item: { id: string; start?: number; end?: number; label: string }) => void;
  onEditConfirmed: (id: string, requirement: string) => void;
  onEditUnclear: (id: string, requirement: string, clarifyingQuestion: string) => void;
  onEditMissing: (id: string, item: string, question: string, priority: MissingPriority) => void;
  onDeleteItem: (section: 'confirmed' | 'unclear' | 'missing', id: string) => void;
  onMoveItem: (
    from: 'confirmed' | 'unclear' | 'missing',
    to: 'confirmed' | 'unclear' | 'missing',
    id: string
  ) => void;
}

export const RequirementsSections: React.FC<RequirementsSectionsProps> = ({
  confirmed,
  unclear,
  missing,
  selectedHighlight,
  onSelectQuote,
  onEditConfirmed,
  onEditUnclear,
  onEditMissing,
  onDeleteItem,
  onMoveItem,
}) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSecondary, setDraftSecondary] = useState('');
  const [draftPriority, setDraftPriority] = useState<MissingPriority>('high');
  const [openMoveMenu, setOpenMoveMenu] = useState<string | null>(null);

  const startEdit = (
    key: string,
    title: string,
    secondary = '',
    priority: MissingPriority = 'high'
  ) => {
    setEditingKey(key);
    setDraftTitle(title);
    setDraftSecondary(secondary);
    setDraftPriority(priority);
    setOpenMoveMenu(null);
  };

  return (
    <div className="space-y-6">
      {/* 1. CONFIRMED SECTION */}
      <section aria-labelledby="confirmed-heading" className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex items-center justify-between gap-2 border-b border-[#8FA3BF]/35 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-5 w-6 items-center justify-center rounded-full bg-[#22C55E] text-white">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </span>
            <h3 id="confirmed-heading" className="stamp-confirmed rounded px-2 py-0.5 font-mono text-xs font-bold uppercase">
              Confirmed
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#15803D] dark:text-[#4ADE80]">
            {confirmed.length} {confirmed.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {confirmed.length === 0 ? (
          <p className="mt-4 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
            No confirmed requirements backed by clear quotes yet.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#8FA3BF]/30">
            <AnimatePresence initial={false}>
              {confirmed.map((item) => {
                const key = `confirmed-${item.id}`;
                const isSelected = selectedHighlight?.id === item.id;
                const isEditing = editingKey === key;

                return (
                  <motion.li
                    key={key}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className={`py-3.5 first:pt-1 last:pb-1 transition-colors ${
                      isSelected ? 'rounded-[8px] bg-[#07A99C]/10 px-3' : ''
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          aria-label="Edit confirmed requirement"
                          className="w-full rounded-[8px] border border-[#8FA3BF] bg-white px-3 py-1.5 text-sm text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (draftTitle.trim()) {
                                onEditConfirmed(item.id, draftTitle.trim());
                              }
                              setEditingKey(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-[6px] bg-[#07A99C] px-2.5 py-1 text-xs font-bold text-[#0B2A5B] hover:bg-[#06968A]"
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#8FA3BF]/60 px-2.5 py-1 text-xs font-medium text-[#0B2A5B] hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectQuote({
                              id: item.id,
                              start: item.start,
                              end: item.end,
                              label: item.requirement,
                            })
                          }
                          className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#07A99C] rounded"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B2A5B]/70 dark:text-slate-400">
                            <span className="font-mono font-bold text-[#15803D] dark:text-[#4ADE80]">
                              {item.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.category}</span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#0B2A5B] dark:text-white">
                            {item.requirement}
                          </p>
                          {/* Dotted connector + verbatim source quote */}
                          <div className="mt-2 flex items-center gap-2 text-xs">
                            <span className="hidden sm:inline-block w-8 border-b border-dotted border-[#8FA3BF]" />
                            <p className="font-mono text-[#0B2A5B]/80 dark:text-slate-300">
                              &ldquo;{item.evidence}&rdquo;
                            </p>
                          </div>
                        </button>

                        <ItemControls
                          itemKey={key}
                          currentSection="confirmed"
                          openMoveMenu={openMoveMenu}
                          setOpenMoveMenu={setOpenMoveMenu}
                          onEdit={() => startEdit(key, item.requirement)}
                          onDelete={() => onDeleteItem('confirmed', item.id)}
                          onMove={(to) => {
                            setOpenMoveMenu(null);
                            onMoveItem('confirmed', to, item.id);
                          }}
                        />
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {/* 2. UNCLEAR SECTION */}
      <section aria-labelledby="unclear-heading" className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex items-center justify-between gap-2 border-b border-[#8FA3BF]/35 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-5 w-6 items-center justify-center rounded-full bg-[#F5A623] text-[#0B2A5B]">
              <HelpCircle className="h-3.5 w-3.5 stroke-[2.5]" />
            </span>
            <h3 id="unclear-heading" className="stamp-unclear rounded px-2 py-0.5 font-mono text-xs font-bold uppercase">
              Unclear
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#9A5B00] dark:text-[#FBBF24]">
            {unclear.length} {unclear.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {unclear.length === 0 ? (
          <p className="mt-4 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
            No ambiguous requirements remaining.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#8FA3BF]/30">
            <AnimatePresence initial={false}>
              {unclear.map((item) => {
                const key = `unclear-${item.id}`;
                const isSelected = selectedHighlight?.id === item.id;
                const isEditing = editingKey === key;

                return (
                  <motion.li
                    key={key}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className={`py-3.5 first:pt-1 last:pb-1 transition-colors ${
                      isSelected ? 'rounded-[8px] bg-[#07A99C]/10 px-3' : ''
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          aria-label="Edit unclear requirement"
                          className="w-full rounded-[8px] border border-[#8FA3BF] bg-white px-3 py-1.5 text-sm text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <input
                          type="text"
                          value={draftSecondary}
                          onChange={(e) => setDraftSecondary(e.target.value)}
                          aria-label="Edit clarifying question"
                          placeholder="Clarifying question..."
                          className="w-full rounded-[8px] border border-[#8FA3BF] bg-white px-3 py-1.5 text-xs text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (draftTitle.trim()) {
                                onEditUnclear(item.id, draftTitle.trim(), draftSecondary.trim());
                              }
                              setEditingKey(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-[6px] bg-[#07A99C] px-2.5 py-1 text-xs font-bold text-[#0B2A5B] hover:bg-[#06968A]"
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#8FA3BF]/60 px-2.5 py-1 text-xs font-medium text-[#0B2A5B] hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectQuote({
                              id: item.id,
                              start: item.start,
                              end: item.end,
                              label: item.requirement,
                            })
                          }
                          className="flex-1 text-left focus-visible:outline-2 focus-visible:outline-[#07A99C] rounded"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B2A5B]/70 dark:text-slate-400">
                            <span className="font-mono font-bold text-[#9A5B00] dark:text-[#FBBF24]">
                              {item.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="highlighter-amber font-mono font-medium text-[#0B2A5B] dark:text-amber-100">
                              &ldquo;{item.evidence}&rdquo;
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold text-[#0B2A5B] dark:text-white">
                            {item.requirement}
                          </p>
                          <p className="mt-1 text-xs text-[#0B2A5B]/70 dark:text-slate-400">
                            Why unclear: {item.reason}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2 text-xs">
                            <span className="hidden sm:inline-block w-6 border-b border-dotted border-[#8FA3BF]" />
                            <p className="font-semibold text-[#06756C] dark:text-[#07A99C]">
                              Ask: {item.clarifying_question}
                            </p>
                          </div>
                        </button>

                        <ItemControls
                          itemKey={key}
                          currentSection="unclear"
                          openMoveMenu={openMoveMenu}
                          setOpenMoveMenu={setOpenMoveMenu}
                          onEdit={() => startEdit(key, item.requirement, item.clarifying_question)}
                          onDelete={() => onDeleteItem('unclear', item.id)}
                          onMove={(to) => {
                            setOpenMoveMenu(null);
                            onMoveItem('unclear', to, item.id);
                          }}
                        />
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>

      {/* 3. MISSING SECTION */}
      <section aria-labelledby="missing-heading" className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex items-center justify-between gap-2 border-b border-[#8FA3BF]/35 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-5 w-6 items-center justify-center rounded-full bg-[#EF4444] text-white">
              <X className="h-3.5 w-3.5 stroke-[3]" />
            </span>
            <h3 id="missing-heading" className="stamp-missing rounded px-2 py-0.5 font-mono text-xs font-bold uppercase">
              Missing
            </h3>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#B91C1C] dark:text-[#F87171]">
            {missing.length} {missing.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {missing.length === 0 ? (
          <p className="mt-4 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
            No missing requirements detected.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#8FA3BF]/30">
            <AnimatePresence initial={false}>
              {missing.map((item) => {
                const key = `missing-${item.id}`;
                const isEditing = editingKey === key;
                const priorityTone =
                  item.priority === 'high'
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : item.priority === 'medium'
                      ? 'text-[#9A5B00] dark:text-[#FBBF24]'
                      : 'text-[#0B2A5B]/70 dark:text-slate-400';

                return (
                  <motion.li
                    key={key}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="py-3.5 first:pt-1 last:pb-1"
                  >
                    {isEditing ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          aria-label="Edit missing item"
                          className="w-full rounded-[8px] border border-[#8FA3BF] bg-white px-3 py-1.5 text-sm text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={draftSecondary}
                            onChange={(e) => setDraftSecondary(e.target.value)}
                            aria-label="Edit generated question"
                            className="flex-1 rounded-[8px] border border-[#8FA3BF] bg-white px-3 py-1.5 text-xs text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          />
                          <select
                            value={draftPriority}
                            onChange={(e) => setDraftPriority(e.target.value as MissingPriority)}
                            aria-label="Priority"
                            className="rounded-[8px] border border-[#8FA3BF] bg-white px-2.5 py-1.5 text-xs text-[#0B2A5B] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            <option value="high">High priority</option>
                            <option value="medium">Medium priority</option>
                            <option value="low">Low priority</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (draftTitle.trim()) {
                                onEditMissing(
                                  item.id,
                                  draftTitle.trim(),
                                  draftSecondary.trim(),
                                  draftPriority
                                );
                              }
                              setEditingKey(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-[6px] bg-[#07A99C] px-2.5 py-1 text-xs font-bold text-[#0B2A5B] hover:bg-[#06968A]"
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingKey(null)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#8FA3BF]/60 px-2.5 py-1 text-xs font-medium text-[#0B2A5B] hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <X className="h-3.5 w-3.5" /> Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-[#0B2A5B] dark:text-slate-300">
                              {item.id}
                            </span>
                            <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
                            <span className={`font-semibold capitalize ${priorityTone}`}>
                              {item.priority} priority
                            </span>
                            <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
                            <span className="text-[#0B2A5B]/70 dark:text-slate-400">
                              {item.category}
                            </span>
                            <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
                            <span className="font-mono text-[11px] text-[#0B2A5B]/60 dark:text-slate-400">
                              no quote — question generated
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#0B2A5B] dark:text-white">
                            {item.item}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2 text-xs">
                            <span className="hidden sm:inline-block w-6 border-b border-dotted border-[#8FA3BF]" />
                            <p className="font-semibold text-[#06756C] dark:text-[#07A99C]">
                              Ask: {item.question}
                            </p>
                          </div>
                        </div>

                        <ItemControls
                          itemKey={key}
                          currentSection="missing"
                          openMoveMenu={openMoveMenu}
                          setOpenMoveMenu={setOpenMoveMenu}
                          onEdit={() => startEdit(key, item.item, item.question, item.priority)}
                          onDelete={() => onDeleteItem('missing', item.id)}
                          onMove={(to) => {
                            setOpenMoveMenu(null);
                            onMoveItem('missing', to, item.id);
                          }}
                        />
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </section>
    </div>
  );
};

interface ItemControlsProps {
  itemKey: string;
  currentSection: 'confirmed' | 'unclear' | 'missing';
  openMoveMenu: string | null;
  setOpenMoveMenu: (k: string | null) => void;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (to: 'confirmed' | 'unclear' | 'missing') => void;
}

const ItemControls: React.FC<ItemControlsProps> = ({
  itemKey,
  currentSection,
  openMoveMenu,
  setOpenMoveMenu,
  onEdit,
  onDelete,
  onMove,
}) => {
  const isOpen = openMoveMenu === itemKey;
  const moveRef = React.useRef<HTMLDivElement | null>(null);
  const targets = (['confirmed', 'unclear', 'missing'] as const).filter(
    (s) => s !== currentSection
  );

  React.useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (moveRef.current && !moveRef.current.contains(e.target as Node)) {
        setOpenMoveMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMoveMenu(null);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, setOpenMoveMenu]);

  return (
    <div className="no-print relative flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={onEdit}
        aria-label="Edit item"
        title="Edit item"
        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[6px] p-1.5 text-[#8FA3BF] transition-colors hover:bg-[#0B2A5B]/5 hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <Edit3 className="h-3.5 w-3.5" />
      </button>

      <div className="relative" ref={moveRef}>
        <button
          type="button"
          onClick={() => setOpenMoveMenu(isOpen ? null : itemKey)}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-label="Move to another section"
          title="Move to..."
          className="inline-flex min-h-[36px] items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-medium text-[#0B2A5B]/75 transition-colors hover:bg-[#0B2A5B]/5 hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <MoveRight className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Move</span>
        </button>

        {isOpen && (
          <div
            role="menu"
            aria-label="Move item to section"
            className="absolute right-0 z-20 mt-1 w-40 rounded-[8px] border border-[#0B2A5B]/20 bg-white py-1 shadow-md dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="px-3 py-1 text-[11px] font-semibold text-[#8FA3BF]">Move to...</p>
            {targets.map((target) => (
              <button
                key={target}
                type="button"
                role="menuitem"
                onClick={() => onMove(target)}
                className="block w-full px-3 py-2 text-left text-xs capitalize text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:bg-[#FAFAF7] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {target}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete item"
        title="Delete item"
        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[6px] p-1.5 text-[#8FA3BF] transition-colors hover:bg-[#EF4444]/10 hover:text-[#EF4444] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:hover:text-red-400"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
