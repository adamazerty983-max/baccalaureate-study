import React, { useState } from 'react';
import { Check, Puzzle, Plus, Trash2, X } from 'lucide-react';
import { AppLanguage, UserPlugin } from '../../types';
import { createPlugin, removePlugin, setPluginEnabled } from '../../utils/plugins';

interface PluginsTabProps {
  plugins: UserPlugin[];
  language: AppLanguage;
  onChange: (plugins: UserPlugin[]) => void;
}

export const PluginsTab: React.FC<PluginsTabProps> = ({ plugins, language, onChange }) => {
  const isAr = language === 'ar';
  const isFr = language === 'fr';
  const copy = isAr
    ? { title: 'الإضافات', subtitle: 'أدر إضافاتك وخصّص مساحة عملك.', add: 'إضافة plugin', installed: 'الإضافات المثبتة', emptyTitle: 'لا توجد إضافات بعد', empty: 'أنشئ إضافة خاصة بك لتظهر هنا وتتمكن من تفعيلها أو تعطيلها.', name: 'اسم الإضافة', description: 'الوصف', icon: 'أيقونة (رمز تعبيري)', create: 'إنشاء الإضافة', cancel: 'إلغاء', enabled: 'مفعّلة', disabled: 'معطّلة', remove: 'إزالة الإضافة', count: 'إضافة', note: 'تُحفظ الإضافات ضمن إعداداتك. إنشاء وظيفة برمجية فعلية للإضافة يتم بشكل منفصل.' }
    : isFr
      ? { title: 'Plugins', subtitle: 'Gérez vos plugins et personnalisez votre espace.', add: 'Ajouter un plugin', installed: 'Plugins installés', emptyTitle: 'Aucun plugin pour le moment', empty: 'Créez votre plugin pour le voir ici et pouvoir l’activer ou le désactiver.', name: 'Nom du plugin', description: 'Description', icon: 'Icône (emoji)', create: 'Créer le plugin', cancel: 'Annuler', enabled: 'Activé', disabled: 'Désactivé', remove: 'Supprimer le plugin', count: 'plugin(s)', note: 'Les plugins sont enregistrés dans vos paramètres. Le code fonctionnel d’un plugin est créé séparément.' }
      : { title: 'Plugins', subtitle: 'Manage your plugins and customize your workspace.', add: 'Add plugin', installed: 'Installed plugins', emptyTitle: 'No plugins yet', empty: 'Create a plugin to see it here and enable or disable it.', name: 'Plugin name', description: 'Description', icon: 'Icon (emoji)', create: 'Create plugin', cancel: 'Cancel', enabled: 'Enabled', disabled: 'Disabled', remove: 'Remove plugin', count: 'plugin(s)', note: 'Plugins are saved in your settings. Building a plugin’s actual functionality is a separate step.' };

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('🧩');
  const [error, setError] = useState('');

  const handleCreate = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError(isAr ? 'أدخل اسم الإضافة.' : isFr ? 'Saisissez un nom de plugin.' : 'Enter a plugin name.');
      return;
    }
    onChange([createPlugin({ name, description, icon }), ...plugins]);
    setName('');
    setDescription('');
    setIcon('🧩');
    setError('');
    setIsCreating(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16" dir={isAr ? 'rtl' : 'ltr'}>
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-[#1A2535] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-teal-500/20 bg-teal-500/10 text-teal-400">
            <Puzzle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">{copy.title}</h1>
            <p className="mt-1 text-xs text-slate-400">{copy.subtitle}</p>
          </div>
        </div>
        <button type="button" onClick={() => { setIsCreating((value) => !value); setError(''); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-teal-500">
          {isCreating ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {isCreating ? copy.cancel : copy.add}
        </button>
      </section>

      {isCreating && (
        <form onSubmit={handleCreate} className="space-y-4 rounded-2xl border border-teal-500/25 bg-[#1A2535] p-5" aria-label={copy.add}>
          <div className="grid gap-4 sm:grid-cols-[100px_1fr]">
            <label className="space-y-1.5 text-xs font-semibold text-slate-300">
              <span>{copy.icon}</span>
              <input value={icon} onChange={(event) => setIcon(event.target.value)} maxLength={8} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-center text-lg text-white outline-none focus:border-teal-500" />
            </label>
            <label className="space-y-1.5 text-xs font-semibold text-slate-300">
              <span>{copy.name}</span>
              <input autoFocus required value={name} onChange={(event) => setName(event.target.value)} maxLength={60} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500" />
            </label>
          </div>
          <label className="block space-y-1.5 text-xs font-semibold text-slate-300">
            <span>{copy.description}</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={180} rows={2} className="w-full resize-y rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-teal-500" />
          </label>
          {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
          <div className="flex justify-end">
            <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-500"><Check className="h-4 w-4" />{copy.create}</button>
          </div>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#151E2D]" aria-labelledby="installed-plugins-title">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 id="installed-plugins-title" className="text-sm font-bold text-white">{copy.installed}</h2>
          <span className="rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-[10px] font-semibold text-slate-400">{plugins.length} {copy.count}</span>
        </div>
        {plugins.length === 0 ? (
          <div role="status" className="px-5 py-12 text-center">
            <Puzzle className="mx-auto h-9 w-9 text-slate-600" />
            <h3 className="mt-3 text-sm font-semibold text-slate-200">{copy.emptyTitle}</h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-400">{copy.empty}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800">
            {plugins.map((plugin) => (
              <li key={plugin.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-xl" aria-hidden="true">{plugin.icon || '🧩'}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-white">{plugin.name}</h3>
                    <span className="rounded-full border border-teal-500/20 bg-teal-500/10 px-2 py-0.5 text-[9px] font-bold text-teal-300">{isAr ? 'مخصص' : isFr ? 'PERSONNALISÉ' : 'CUSTOM'}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{plugin.description || copy.title}</p>
                </div>
                <button type="button" role="switch" aria-checked={plugin.enabled} aria-label={`${plugin.name}: ${plugin.enabled ? copy.enabled : copy.disabled}`} onClick={() => onChange(setPluginEnabled(plugins, plugin.id, !plugin.enabled))} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400 ${plugin.enabled ? 'bg-teal-500' : 'bg-slate-700'}`}>
                  <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${plugin.enabled ? 'start-6' : 'start-1'}`} />
                </button>
                <button type="button" onClick={() => onChange(removePlugin(plugins, plugin.id))} aria-label={copy.remove + ': ' + plugin.name} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="px-1 text-[11px] leading-5 text-slate-500">{copy.note}</p>
    </div>
  );
};
