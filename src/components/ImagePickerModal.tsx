import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { BUILTIN_REAL_PEOPLE_MEDIA, readFileAsCustomMedia } from '../services/mediaLibrary';
import { MediaAsset } from '../types';

interface ImagePickerModalProps {
  isOpen: boolean;
  targetLabel: string;
  currentImageId?: string;
  customImages: MediaAsset[];
  onSelect: (imageId: string | undefined, newCustomAsset?: MediaAsset) => void;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Toutes les photos' },
  { id: 'entrepreneur', label: 'Auteur & Dirigeant' },
  { id: 'team', label: 'Atelier & Équipe' },
  { id: 'wellness', label: 'Clarté & Routine' },
  { id: 'finance', label: 'Stratégie & Finance' },
  { id: 'creator', label: 'Studio & Vidéo' },
  { id: 'custom', label: 'Mes imports' },
];

export const ImagePickerModal: React.FC<ImagePickerModalProps> = ({
  isOpen,
  targetLabel,
  currentImageId,
  customImages,
  onSelect,
  onClose,
}) => {
  const [filter, setFilter] = useState<string>('all');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const allAssets = [...customImages, ...BUILTIN_REAL_PEOPLE_MEDIA];
  const filtered = filter === 'all' ? allAssets : allAssets.filter((a) => a.category === filter);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const asset = await readFileAsCustomMedia(file);
      onSelect(asset.id, asset);
      onClose();
    } catch (err: any) {
      setUploadError(err?.message || 'Impossible de charger cette image.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[#FAF9F6] dark:bg-[#14161B] border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        {/* En-tête */}
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-serif-display font-bold text-[#141414] dark:text-white">
              Sélectionner une image réelle
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Emplacement ciblé : <span className="font-medium text-stone-800 dark:text-stone-200">{targetLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-200/70 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barre filtres + bouton import */}
        <div className="px-6 py-3 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#101216]">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setFilter(c.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filter === c.id
                    ? 'bg-[#141414] text-white dark:bg-[#F4F3EE] dark:text-[#141414]'
                    : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#C2410C] hover:bg-[#9A3412] text-white cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Importer une photo
            </button>
            {currentImageId && (
              <button
                type="button"
                onClick={() => {
                  onSelect(undefined);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Retirer
              </button>
            )}
          </div>
        </div>

        {uploadError && (
          <div className="px-6 py-2 text-xs text-red-700 bg-red-50 dark:bg-red-950/40 dark:text-red-300">
            {uploadError}
          </div>
        )}

        {/* Grille de portraits & scènes humaines réelles */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-stone-500">
              <ImagePlus className="w-8 h-8 mx-auto mb-2 opacity-40" />
              Aucune image dans cette catégorie. Importez la vôtre ou sélectionnez « Toutes les photos ».
            </div>
          ) : (
            filtered.map((asset) => {
              const isSelected = asset.id === currentImageId;
              return (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset.id);
                    onClose();
                  }}
                  className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer bg-white dark:bg-[#191C23] ${
                    isSelected
                      ? 'border-[#C2410C] ring-2 ring-[#C2410C]/30'
                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600'
                  }`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-stone-900">
                    <img
                      src={asset.src}
                      alt={asset.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    {isSelected && (
                      <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-[#C2410C] text-white flex items-center justify-center shadow">
                        <Check className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="text-sm font-semibold text-[#141414] dark:text-white line-clamp-1">
                      {asset.title}
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 line-clamp-2">
                      {asset.description}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
