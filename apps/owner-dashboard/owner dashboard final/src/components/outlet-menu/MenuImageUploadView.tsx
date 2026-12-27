import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  OutletMenuCategory,
  OutletMenuItem,
} from '../../data/outletOperationsData';
import { formatINR } from '../../utils/format';

interface MenuImageUploadViewProps {
  outletName: string;
  categories: OutletMenuCategory[];
  menuItems: OutletMenuItem[];
  onSaveDishCoverImage: (
    dishId: string,
    imageUrl: string | undefined,
    imageLabel?: string
  ) => void;
  onActionToast: (msg: string) => void;
}

export const MenuImageUploadView: React.FC<MenuImageUploadViewProps> = ({
  outletName,
  categories,
  menuItems,
  onSaveDishCoverImage,
  onActionToast,
}) => {
  const availableCategoryNames = useMemo(() => {
    const names = new Set<string>(categories.map((c) => c.name));
    for (const item of menuItems) names.add(item.category);
    return Array.from(names);
  }, [categories, menuItems]);

  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const withDishes = availableCategoryNames.find((name) =>
      menuItems.some((m) => m.category === name)
    );
    return withDishes ?? availableCategoryNames[0] ?? 'Special Thalis';
  });

  const dishesInCategory = useMemo(
    () => menuItems.filter((m) => m.category === selectedCategory),
    [menuItems, selectedCategory]
  );

  const [selectedDishId, setSelectedDishId] = useState<string>(
    () => dishesInCategory[0]?.id ?? ''
  );

  useEffect(() => {
    if (!dishesInCategory.some((d) => d.id === selectedDishId)) {
      setSelectedDishId(dishesInCategory[0]?.id ?? '');
    }
  }, [dishesInCategory, selectedDishId]);

  const activeDish = useMemo(
    () => dishesInCategory.find((d) => d.id === selectedDishId) ?? null,
    [dishesInCategory, selectedDishId]
  );

  const [draftImageUrl, setDraftImageUrl] = useState('');
  const [draftImageLabel, setDraftImageLabel] = useState('');
  const [galleryScope, setGalleryScope] = useState<'category' | 'all'>(
    'category'
  );

  useEffect(() => {
    setDraftImageUrl(activeDish?.imageUrl ?? '');
    setDraftImageLabel(activeDish?.imageLabel ?? '');
  }, [activeDish]);

  const handleFilePick = (files: FileList | null) => {
    if (!files || files.length === 0 || !activeDish) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftImageUrl(reader.result);
        setDraftImageLabel(file.name);
        onSaveDishCoverImage(activeDish.id, reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDish) return;
    const trimmed = draftImageUrl.trim();
    if (!trimmed) {
      onActionToast('Please upload an image file or enter a valid Image URL.');
      return;
    }
    onSaveDishCoverImage(
      activeDish.id,
      trimmed,
      draftImageLabel.trim() || `${activeDish.name} Cover`
    );
  };

  const handleRemoveCover = () => {
    if (!activeDish) return;
    setDraftImageUrl('');
    setDraftImageLabel('');
    onSaveDishCoverImage(activeDish.id, undefined, undefined);
  };

  const galleryItems = useMemo(
    () =>
      galleryScope === 'category'
        ? dishesInCategory
        : menuItems,
    [galleryScope, dishesInCategory, menuItems]
  );

  return (
    <div className="space-y-4">
      {/* Guided 3-Step Uploader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* STEP 1: Select Category */}
        <div className="jevan-card p-4 space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#681D1C] text-[11px] font-bold text-white">
                1
              </span>
              Select Category
            </h2>
            <span className="text-[11px] font-semibold text-[#7F6F69]">
              {availableCategoryNames.length} Categories
            </span>
          </div>

          <select
            aria-label="Select menu category for image upload"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
          >
            {availableCategoryNames.map((name) => {
              const count = menuItems.filter((m) => m.category === name).length;
              return (
                <option key={name} value={name}>
                  {name} ({count} dishes)
                </option>
              );
            })}
          </select>

          <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
            {availableCategoryNames.map((name) => {
              const catDishes = menuItems.filter((m) => m.category === name);
              const coveredCount = catDishes.filter((m) => m.hasImage).length;
              const isSelected = selectedCategory === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedCategory(name)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#681D1C] bg-[#F7EAE0]/75 text-[#1F1210]'
                      : 'border-[#681D1C]/12 bg-white hover:bg-[#FAF6F0]'
                  }`}
                >
                  <span className="font-semibold truncate">{name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-[#681D1C] text-white'
                        : 'bg-[#FAF6F0] text-[#5A4B46]'
                    }`}
                  >
                    {coveredCount}/{catDishes.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* STEP 2: Select Dish */}
        <div className="jevan-card p-4 space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#681D1C] text-[11px] font-bold text-white">
                2
              </span>
              Select Dish
            </h2>
            <span className="text-[11px] font-semibold text-[#7F6F69]">
              {dishesInCategory.length} Dish
              {dishesInCategory.length === 1 ? '' : 'es'}
            </span>
          </div>

          {dishesInCategory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#681D1C]/20 bg-[#FAF6F0] p-6 text-center text-xs text-[#7F6F69]">
              No dishes added under <strong>{selectedCategory}</strong> yet.
              Add dishes in <strong>Menu Add</strong> first.
            </div>
          ) : (
            <>
              <select
                aria-label="Select dish in chosen category"
                value={selectedDishId}
                onChange={(e) => setSelectedDishId(e.target.value)}
                className="w-full rounded-xl border border-[#681D1C]/18 bg-white px-3 py-2 text-xs font-semibold text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
              >
                {dishesInCategory.map((dish) => (
                  <option key={dish.id} value={dish.id}>
                    {dish.name} — {formatINR(dish.price)}
                  </option>
                ))}
              </select>

              <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                {dishesInCategory.map((dish) => {
                  const isSelected = dish.id === activeDish?.id;
                  return (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() => setSelectedDishId(dish.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[#681D1C] bg-[#F7EAE0]/75'
                          : 'border-[#681D1C]/12 bg-white hover:bg-[#FAF6F0]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-xs border ${
                            dish.veg ? 'border-[#15965B]' : 'border-[#DC4545]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              dish.veg ? 'bg-[#15965B]' : 'bg-[#DC4545]'
                            }`}
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#1F1210] truncate">
                            {dish.name}
                          </p>
                          <p className="text-[10.5px] text-[#7F6F69]">
                            {formatINR(dish.price)}
                            {dish.shortCode ? ` • ${dish.shortCode}` : ''}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          dish.hasImage
                            ? 'bg-[#E6F6EE] text-[#15965B]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {dish.hasImage ? 'Cover Set' : 'No Cover'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* STEP 3: Upload Cover Image of Dish */}
        <div className="jevan-card p-4 space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#1F1210] flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#681D1C] text-[11px] font-bold text-white">
                3
              </span>
              Upload Cover Image
            </h2>
            {activeDish?.hasImage && (
              <button
                type="button"
                onClick={handleRemoveCover}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC4545] hover:underline cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            )}
          </div>

          {!activeDish ? (
            <div className="rounded-xl border border-dashed border-[#681D1C]/20 bg-[#FAF6F0] p-8 text-center text-xs text-[#7F6F69]">
              Select a category and dish first to upload its cover image.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {/* Live Cover Preview */}
              <div className="relative h-40 w-full overflow-hidden rounded-xl border border-[#681D1C]/15 bg-[#FAF6F0]">
                {draftImageUrl ? (
                  <img
                    src={draftImageUrl}
                    alt={activeDish.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#7F6F69]">
                    <ImageIcon className="h-8 w-8 text-[#681D1C]/45" />
                    <span className="text-[11px] font-semibold">
                      {activeDish.hasImage
                        ? activeDish.imageLabel ?? 'Catalog Cover Ready'
                        : 'No Dish Cover Uploaded Yet'}
                    </span>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1F1210]/85 via-[#1F1210]/40 to-transparent p-3 text-white">
                  <p className="text-[10px] uppercase tracking-wider text-white/80">
                    {activeDish.category}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-xs truncate">
                      {activeDish.name}
                    </p>
                    <span className="font-bold tabular-nums text-xs">
                      {formatINR(activeDish.price)}
                    </span>
                  </div>
                </div>
              </div>

              {/* File Upload Button */}
              <label className="jevan-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer">
                <Upload className="h-4 w-4" />
                {activeDish.hasImage
                  ? `Replace Cover Image for ${activeDish.name}`
                  : `Upload Cover Image for ${activeDish.name}`}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFilePick(e.target.files)}
                />
              </label>

              {/* Or Paste Image URL */}
              <form onSubmit={handleApplyUrl} className="space-y-2 pt-1">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-[#5A4B46]">
                  <Link2 className="h-3 w-3" />
                  Or paste Cover Image URL
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={draftImageUrl}
                    onChange={(e) => setDraftImageUrl(e.target.value)}
                    placeholder="https://... dish cover URL"
                    className="flex-1 rounded-xl border border-[#681D1C]/18 bg-white px-3 py-1.5 text-xs text-[#1F1210] focus:border-[#681D1C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="jevan-btn-glass rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#15965B]" />
                    Save
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Category Cover Gallery */}
      <div className="jevan-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#1F1210]">
              Dish Cover Gallery — {outletName}
            </h3>
            <p className="text-[11px] text-[#5A4B46]">
              Click any dish card to upload or update its cover photo
            </p>
          </div>

          <div className="jevan-glass-subtle inline-flex rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setGalleryScope('category')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                galleryScope === 'category'
                  ? 'jevan-btn-primary'
                  : 'text-[#5A4B46]'
              }`}
            >
              {selectedCategory} ({dishesInCategory.length})
            </button>
            <button
              type="button"
              onClick={() => setGalleryScope('all')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                galleryScope === 'all' ? 'jevan-btn-primary' : 'text-[#5A4B46]'
              }`}
            >
              All Dishes ({menuItems.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {galleryItems.map((item) => {
            const isSelected = item.id === activeDish?.id;
            return (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedCategory(item.category);
                  setSelectedDishId(item.id);
                }}
                className={`rounded-2xl border p-3 flex flex-col justify-between gap-2.5 cursor-pointer transition-all bg-white/95 ${
                  isSelected
                    ? 'border-[#681D1C] ring-2 ring-[#681D1C]/25 shadow-sm'
                    : 'border-[#681D1C]/12 hover:border-[#681D1C]/35'
                }`}
              >
                <div>
                  <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-xl border border-[#681D1C]/10 bg-[#FAF6F0]">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : item.hasImage ? (
                      <div className="flex flex-col items-center gap-1 text-[#681D1C]">
                        <ImageIcon className="h-6 w-6" />
                        <span className="text-[10.5px] font-semibold px-2 text-center">
                          {item.imageLabel ?? 'Cover Image Set'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-[#7F6F69]">
                        <ImageIcon className="h-6 w-6 opacity-50" />
                        <span className="text-[10.5px]">No Cover Image</span>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-bold text-[#1F1210] truncate">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-[#5A4B46]">
                    {item.category} • {formatINR(item.price)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
