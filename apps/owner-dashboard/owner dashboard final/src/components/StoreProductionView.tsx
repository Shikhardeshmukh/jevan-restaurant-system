import React, { useMemo, useState } from 'react';
import {
  Barcode,
  Box,
  ChevronDown,
  CookingPot,
  Download,
  FileSearch,
  FileSpreadsheet,
  Info,
  Plus,
  Printer,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  INITIAL_MANAGE_STOCK_ITEMS,
  INITIAL_PRODUCTION_RECIPES,
  StoreProductionRecipe,
} from '../data/jevanStoreData';
import { formatINR } from '../utils/format';

export type StoreProductionRoute =
  | 'store-production-master'
  | 'store-production-execution'
  | 'store-barcode-generation';

interface StoreProductionViewProps {
  route: StoreProductionRoute;
  onActionToast: (msg: string) => void;
}

interface BarcodeQueueItem {
  id: string;
  rawMaterialName: string;
  prints: number;
  barcode: string;
}

const EmptyProductionGraphic: React.FC<{ label: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="relative flex h-24 w-24 items-center justify-center">
      <span className="absolute left-2 top-2 h-3.5 w-3.5 rounded-full bg-[#681D1C]/10" />
      <span className="absolute right-2 top-1 h-4 w-4 rounded-full bg-[#681D1C]/10" />
      <span className="absolute bottom-2 left-1 h-4 w-4 rounded-full bg-[#681D1C]/10" />
      <span className="absolute bottom-3 right-1 h-3 w-3 rounded-full bg-[#681D1C]/10" />
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[#681D1C]/12 bg-[#FAF7F2] text-[#7F6F69] shadow-xs">
        <FileSearch className="h-9 w-9 stroke-[1.4]" />
      </div>
    </div>
    <p className="mt-2 text-xs sm:text-sm font-medium text-[#5A4B46]">{label}</p>
  </div>
);

export const StoreProductionView: React.FC<StoreProductionViewProps> = ({
  route,
  onActionToast,
}) => {
  // ===== 1. Production Master ("Production List") state =====
  // Starts empty matching reference Screenshot 1; Action -> Add / Load Sample populates
  const [recipes, setRecipes] = useState<
    (StoreProductionRecipe & { category: string })[]
  >([]);
  const [masterQuery, setMasterQuery] = useState('');
  const [masterCategory, setMasterCategory] = useState('All');
  const [appliedMasterFilter, setAppliedMasterFilter] = useState({
    query: '',
    category: 'All',
  });
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [filesMenuOpen, setFilesMenuOpen] = useState(false);
  const [addRecipeModalOpen, setAddRecipeModalOpen] = useState(false);
  const [newRecipeName, setNewRecipeName] = useState('Makhani Base Gravy');
  const [newRecipeCategory, setNewRecipeCategory] = useState('Base Gravies');
  const [newRecipeBatch, setNewRecipeBatch] = useState('10 kg');
  const [newRecipeIngredients, setNewRecipeIngredients] = useState(
    'Tomato (6 kg), Butter (1 kg), Cream (1.2 ltr)'
  );
  const [newRecipeCost, setNewRecipeCost] = useState('1480');

  // ===== 2. Production Execution state =====
  const [productionType, setProductionType] = useState('Direct Production');
  const [execExcelMenuOpen, setExecExcelMenuOpen] = useState(false);
  const [execPlanMenuOpen, setExecPlanMenuOpen] = useState(false);
  const [execSearch, setExecSearch] = useState('');
  const [withStockAndPrice, setWithStockAndPrice] = useState(false);
  const [availableProcesses, setAvailableProcesses] = useState<
    (StoreProductionRecipe & { currentStock: string })[]
  >([]);
  const [readyQueue, setReadyQueue] = useState<
    (StoreProductionRecipe & { currentStock: string; qtyMultiplier: number })[]
  >([]);

  // ===== 3. Barcode Generation state =====
  const [bulkUpload, setBulkUpload] = useState(false);
  const [selectedRawMaterialId, setSelectedRawMaterialId] = useState('');
  const [printCount, setPrintCount] = useState('1');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeQueue, setBarcodeQueue] = useState<BarcodeQueueItem[]>([]);
  const [barcodeConfigOpen, setBarcodeConfigOpen] = useState(false);
  const [printerSettingsOpen, setPrinterSettingsOpen] = useState(false);
  const [barcodeFormat, setBarcodeFormat] = useState<'CODE128' | 'EAN13' | 'QR'>('CODE128');
  const [labelSize, setLabelSize] = useState('50mm x 25mm');
  const [printerName, setPrinterName] = useState('TSC TTP-244 Pro Thermal');

  const filteredMasterRecipes = useMemo(() => {
    return recipes.filter((r) => {
      if (
        appliedMasterFilter.category !== 'All' &&
        r.category !== appliedMasterFilter.category
      ) {
        return false;
      }
      if (
        appliedMasterFilter.query.trim() &&
        !r.outputItem
          .toLowerCase()
          .includes(appliedMasterFilter.query.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [recipes, appliedMasterFilter]);

  const filteredAvailableProcesses = useMemo(() => {
    if (!execSearch.trim()) return availableProcesses;
    const q = execSearch.trim().toLowerCase();
    return availableProcesses.filter((p) => p.outputItem.toLowerCase().includes(q));
  }, [availableProcesses, execSearch]);

  const loadSampleMasterRecipes = () => {
    setRecipes(
      INITIAL_PRODUCTION_RECIPES.map((r, i) => ({
        ...r,
        category: i === 0 ? 'Base Gravies' : i === 1 ? 'Marinades' : 'Spice Blends',
      }))
    );
    setActionMenuOpen(false);
    onActionToast('Loaded sample Jevan Store production recipes.');
  };

  const handleCreateRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    const created = {
      id: `prod-${Date.now()}`,
      outputItem: newRecipeName.trim() || 'Custom Batch Prep',
      category: newRecipeCategory,
      batchSize: newRecipeBatch.trim() || '5 kg',
      ingredientsSummary: newRecipeIngredients.trim() || 'Raw Material Mix',
      costPerBatch: Number(newRecipeCost) || 0,
      lastRun: 'Just added',
    };
    setRecipes((prev) => [created, ...prev]);
    setAddRecipeModalOpen(false);
    onActionToast(`Added "${created.outputItem}" to Production List.`);
  };

  const handleLoadExecutionProcesses = (sourceLabel?: string) => {
    const basePool =
      recipes.length > 0
        ? recipes
        : INITIAL_PRODUCTION_RECIPES;
    setAvailableProcesses(
      basePool.map((p, idx) => ({
        ...p,
        currentStock: idx === 0 ? '12.5 kg' : idx === 1 ? '4.0 kg' : '2.2 kg',
      }))
    );
    onActionToast(
      sourceLabel || `Loaded ${basePool.length} ${productionType} processes.`
    );
  };

  // ==================== 1. PRODUCTION MASTER ("Production List") ====================
  if (route === 'store-production-master') {
    return (
      <div className="space-y-3.5">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-lg font-bold text-[#1F1210]">
            Production List
          </h1>

          <div className="flex items-center gap-2">
            {/* Action Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setActionMenuOpen((v) => !v);
                  setFilesMenuOpen(false);
                }}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <span>Action</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {actionMenuOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-52 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setActionMenuOpen(false);
                      setAddRecipeModalOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#681D1C] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New Production</span>
                  </button>
                  <button
                    type="button"
                    onClick={loadSampleMasterRecipes}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <CookingPot className="h-3.5 w-3.5 text-[#5A4B46]" />
                    <span>Load Sample Recipes</span>
                  </button>
                </div>
              )}
            </div>

            {/* Files Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setFilesMenuOpen((v) => !v);
                  setActionMenuOpen(false);
                }}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#5A4B46]" />
                <span>Files</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {filesMenuOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-48 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setFilesMenuOpen(false);
                      onActionToast('Exported Production List sheet.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#15965B]" />
                    <span>Export Excel (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={loadSampleMasterRecipes}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#681D1C]" />
                    <span>Import Production Sheet</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Card */}
        <div className="jevan-card overflow-hidden">
          <div className="flex flex-wrap items-end gap-3 border-b border-[#681D1C]/10 px-4 py-4">
            <div className="w-48">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Search Production
              </label>
              <input
                type="text"
                value={masterQuery}
                onChange={(e) => setMasterQuery(e.target.value)}
                placeholder=""
                className="jevan-glass-subtle h-9 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none focus:ring-1 focus:ring-[#681D1C]/40"
              />
            </div>

            <div className="w-44">
              <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#1F1210]">
                <span>Category</span>
                <span title="Filter conversion recipes by kitchen category">
                  <Info className="h-3.5 w-3.5 text-[#5A4B46]" />
                </span>
              </label>
              <select
                value={masterCategory}
                onChange={(e) => setMasterCategory(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="All">All</option>
                <option value="Base Gravies">Base Gravies</option>
                <option value="Marinades">Marinades</option>
                <option value="Spice Blends">Spice Blends</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setAppliedMasterFilter({
                  query: masterQuery,
                  category: masterCategory,
                })
              }
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>

            <button
              type="button"
              onClick={() => {
                setMasterQuery('');
                setMasterCategory('All');
                setAppliedMasterFilter({ query: '', category: 'All' });
              }}
              className="jevan-btn-glass h-9 rounded-lg px-5 text-xs font-semibold text-[#1F1210] cursor-pointer"
            >
              Clear
            </button>
          </div>

          {filteredMasterRecipes.length === 0 ? (
            <EmptyProductionGraphic label="Convert Raw Material Management Record Not Found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-[#681D1C]/10 bg-[#F4F0EA]/70 font-bold text-[#1F1210]">
                    <th className="px-4 py-3">Output Item</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Batch Yield</th>
                    <th className="px-4 py-3">Raw Materials Required</th>
                    <th className="px-4 py-3 text-right">Batch Cost</th>
                    <th className="px-4 py-3">Last Run</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#681D1C]/8">
                  {filteredMasterRecipes.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#FAF7F2]/80">
                      <td className="px-4 py-3.5 font-semibold text-[#1F1210]">
                        {rec.outputItem}
                      </td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">{rec.category}</td>
                      <td className="px-4 py-3.5 font-medium">{rec.batchSize}</td>
                      <td className="px-4 py-3.5 text-[#5A4B46]">
                        {rec.ingredientsSummary}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold tabular-nums text-[#681D1C]">
                        {formatINR(rec.costPerBatch)}
                      </td>
                      <td className="px-4 py-3.5 text-[#7F6F69]">{rec.lastRun}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add Production Modal */}
        {addRecipeModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
            onClick={() => setAddRecipeModalOpen(false)}
          >
            <div
              className="jevan-glass-popover w-full max-w-md rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
                <h3 className="font-display text-base font-bold text-[#1F1210]">
                  Add Production Recipe
                </h3>
                <button
                  type="button"
                  onClick={() => setAddRecipeModalOpen(false)}
                  className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleCreateRecipe} className="p-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Output Item Name
                  </label>
                  <input
                    required
                    type="text"
                    value={newRecipeName}
                    onChange={(e) => setNewRecipeName(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Category
                    </label>
                    <select
                      value={newRecipeCategory}
                      onChange={(e) => setNewRecipeCategory(e.target.value)}
                      className="jevan-btn-glass h-9.5 w-full rounded-xl px-2.5 text-xs font-medium"
                    >
                      <option value="Base Gravies">Base Gravies</option>
                      <option value="Marinades">Marinades</option>
                      <option value="Spice Blends">Spice Blends</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                      Batch Yield
                    </label>
                    <input
                      required
                      type="text"
                      value={newRecipeBatch}
                      onChange={(e) => setNewRecipeBatch(e.target.value)}
                      className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Ingredients Summary
                  </label>
                  <input
                    required
                    type="text"
                    value={newRecipeIngredients}
                    onChange={(e) => setNewRecipeIngredients(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                    Estimated Batch Cost (₹)
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={newRecipeCost}
                    onChange={(e) => setNewRecipeCost(e.target.value)}
                    className="jevan-glass-subtle h-9.5 w-full rounded-xl px-3 text-xs focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddRecipeModalOpen(false)}
                    className="jevan-btn-glass rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    Save Production
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 2. PRODUCTION EXECUTION (Screenshot 2) ====================
  if (route === 'store-production-execution') {
    return (
      <div className="jevan-card overflow-hidden">
        {/* Top Bar: Production Type + Search | Production Via Excel + Generate Production Plan */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#681D1C]/10 px-4 py-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <label className="mb-1.5 block text-[11px] font-bold text-[#1F1210]">
                Production Type
              </label>
              <select
                value={productionType}
                onChange={(e) => setProductionType(e.target.value)}
                className="jevan-btn-glass h-9 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
              >
                <option value="Direct Production">Direct Production</option>
                <option value="Batch Production">Batch Production</option>
                <option value="Semi-Finished Prep">Semi-Finished Prep</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => handleLoadExecutionProcesses()}
              className="h-9 rounded-lg border border-[#681D1C] bg-white px-5 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
            >
              Search
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Production Via Excel */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setExecExcelMenuOpen((v) => !v);
                  setExecPlanMenuOpen(false);
                }}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#5A4B46]" />
                <span>Production Via Excel</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {execExcelMenuOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-48 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setExecExcelMenuOpen(false);
                      onActionToast('Downloaded Production Excel template.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[#15965B]" />
                    <span>Download Template</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExecExcelMenuOpen(false);
                      handleLoadExecutionProcesses('Imported processes from Excel queue.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#1F1210] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#681D1C]" />
                    <span>Upload Batch Sheet</span>
                  </button>
                </div>
              )}
            </div>

            {/* Generate Production Plan */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setExecPlanMenuOpen((v) => !v);
                  setExecExcelMenuOpen(false);
                }}
                className="jevan-btn-glass inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#5A4B46]" />
                <span>Generate Production Plan</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#5A4B46]" />
              </button>
              {execPlanMenuOpen && (
                <div className="jevan-glass-popover absolute right-0 top-11 z-30 w-52 rounded-xl p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setExecPlanMenuOpen(false);
                      handleLoadExecutionProcesses('Generated Daily Prep Production Plan.');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#681D1C] hover:bg-[#F7EAE0]/70 cursor-pointer"
                  >
                    <CookingPot className="h-3.5 w-3.5" />
                    <span>Auto-Generate Daily Plan</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Two-Pane Split Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#681D1C]/10 min-h-[430px]">
          {/* Left Pane: Select Production Processes */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#681D1C]/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7EAE0] text-[#681D1C]">
                  <Box className="h-4 w-4" />
                </span>
                <span className="text-xs sm:text-[13px] font-bold text-[#1F1210]">
                  Select Production Processes
                </span>
              </div>

              <input
                type="text"
                value={execSearch}
                onChange={(e) => setExecSearch(e.target.value)}
                placeholder="Search"
                className="jevan-glass-subtle h-8.5 w-44 rounded-lg px-3 text-xs text-[#1F1210] placeholder:text-[#A5A0A2] focus:outline-none"
              />
            </div>

            <div className="flex-1 p-4">
              {filteredAvailableProcesses.length === 0 ? (
                <EmptyProductionGraphic label="No Data Available" />
              ) : (
                <div className="space-y-2.5">
                  {filteredAvailableProcesses.map((proc) => {
                    const alreadyQueued = readyQueue.some((q) => q.id === proc.id);
                    return (
                      <div
                        key={proc.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#681D1C]/12 bg-[#FAF7F2] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1F1210]">
                            {proc.outputItem}
                          </p>
                          <p className="text-[11px] text-[#5A4B46] truncate">
                            Batch: {proc.batchSize} · {proc.ingredientsSummary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (alreadyQueued) return;
                            setReadyQueue((prev) => [
                              ...prev,
                              { ...proc, qtyMultiplier: 1 },
                            ]);
                          }}
                          disabled={alreadyQueued}
                          className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                            alreadyQueued
                              ? 'bg-[#E6F6EE] text-[#15965B] cursor-default'
                              : 'jevan-btn-primary'
                          }`}
                        >
                          {alreadyQueued ? 'Added' : '+ Queue'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Ready For Production */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#681D1C]/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7EAE0] text-[#681D1C]">
                    <CookingPot className="h-4 w-4" />
                  </span>
                  <span className="text-xs sm:text-[13px] font-bold text-[#1F1210]">
                    Ready For Production
                  </span>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1210] cursor-pointer">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={withStockAndPrice}
                    onClick={() => setWithStockAndPrice((v) => !v)}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      withStockAndPrice ? 'bg-[#681D1C]' : 'bg-[#D6D0CC]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        withStockAndPrice ? 'translate-x-4.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  <span>With Stock &amp; Price</span>
                </label>
              </div>

              <div className="p-4">
                {readyQueue.length === 0 ? (
                  <EmptyProductionGraphic label="No Data Available" />
                ) : (
                  <div className="space-y-2.5">
                    {readyQueue.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#681D1C]/12 bg-[#FAF7F2] px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#1F1210]">
                            {item.outputItem}
                          </p>
                          <p className="text-[11px] text-[#5A4B46]">
                            Yield: {item.batchSize} × {item.qtyMultiplier}
                            {withStockAndPrice &&
                              ` · Stock: ${item.currentStock} · ${formatINR(
                                item.costPerBatch * item.qtyMultiplier
                              )}`}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            value={item.qtyMultiplier}
                            onChange={(e) => {
                              const nextQty = Math.max(1, Number(e.target.value) || 1);
                              setReadyQueue((prev) =>
                                prev.map((q) =>
                                  q.id === item.id ? { ...q, qtyMultiplier: nextQty } : q
                                )
                              );
                            }}
                            className="jevan-glass-subtle h-8 w-16 rounded-lg px-2 text-center text-xs font-semibold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setReadyQueue((prev) => prev.filter((q) => q.id !== item.id))
                            }
                            className="rounded-lg p-1.5 text-[#DC4545] hover:bg-[#FEE2E2] cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Action Buttons matching Screenshot 2 */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#681D1C]/10 bg-[#FAF7F2]/80 px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setReadyQueue([]);
                  setAvailableProcesses([]);
                  onActionToast('Cleared production execution queue.');
                }}
                className="jevan-btn-glass h-9 rounded-lg px-4 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  onActionToast(
                    'Raised direct Purchase Order for missing raw material quantities.'
                  )
                }
                className="jevan-btn-glass h-9 rounded-lg px-4 text-xs font-semibold text-[#1F1210] cursor-pointer"
              >
                Raise Direct PO
              </button>

              <button
                type="button"
                onClick={() => {
                  if (readyQueue.length === 0) {
                    onActionToast(
                      'Click Search or Generate Production Plan and queue a process first.'
                    );
                    return;
                  }
                  const count = readyQueue.length;
                  setReadyQueue([]);
                  onActionToast(
                    `Converted ${count} batch(es) to production & deducted raw materials.`
                  );
                }}
                className="jevan-btn-primary h-9 rounded-lg px-4 text-xs font-semibold cursor-pointer"
              >
                Convert To Production
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. BARCODE GENERATION (Screenshot 3) ====================
  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-[#1F1210]">
          Barcode Generation
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBarcodeConfigOpen(true)}
            className="h-9 rounded-lg border border-[#681D1C] bg-white px-4 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
          >
            Barcode Configuration
          </button>
          <button
            type="button"
            onClick={() => setPrinterSettingsOpen(true)}
            className="h-9 rounded-lg border border-[#681D1C] bg-white px-4 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
          >
            Printer Settings
          </button>
        </div>
      </div>

      {/* Top Card: Select Raw Materials */}
      <div className="jevan-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#681D1C]/10 px-5 py-3.5">
          <h2 className="font-display text-xs sm:text-[13px] font-bold text-[#1F1210]">
            Select Raw Materials
          </h2>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1210] cursor-pointer">
            <button
              type="button"
              role="switch"
              aria-checked={bulkUpload}
              onClick={() => setBulkUpload((v) => !v)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                bulkUpload ? 'bg-[#681D1C]' : 'bg-[#D6D0CC]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  bulkUpload ? 'translate-x-4.5' : 'translate-x-0.5'
                }`}
              />
            </button>
            <span>Bulk Upload</span>
          </label>
        </div>

        {bulkUpload ? (
          <div className="p-6 text-center space-y-3">
            <p className="text-xs text-[#5A4B46]">
              Upload a CSV sheet with Raw Material, Barcode &amp; Print Count columns to
              populate labels in bulk.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <label className="jevan-btn-primary inline-flex h-9 items-center gap-2 rounded-xl px-4 text-xs font-semibold cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Barcode CSV</span>
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setBarcodeQueue(
                        INITIAL_MANAGE_STOCK_ITEMS.slice(0, 4).map((it) => ({
                          id: `bq-${it.id}`,
                          rawMaterialName: it.name,
                          prints: 2,
                          barcode: it.barcode,
                        }))
                      );
                      setBulkUpload(false);
                      onActionToast(`Loaded 4 label items from "${file.name}".`);
                    }
                  }}
                />
              </label>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 px-5 py-4">
              <div>
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#1F1210]">
                  <span>Raw Material</span>
                  <span className="text-[#DC4545]">*</span>
                  <Info className="h-3.5 w-3.5 text-[#5A4B46]" />
                </label>
                <select
                  value={selectedRawMaterialId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedRawMaterialId(id);
                    const found = INITIAL_MANAGE_STOCK_ITEMS.find((i) => i.id === id);
                    setBarcodeInput(found ? found.barcode : '');
                  }}
                  className="jevan-btn-glass h-9.5 w-full rounded-lg px-2.5 text-xs font-medium text-[#1F1210]"
                >
                  <option value="">Select Raw Material</option>
                  {INITIAL_MANAGE_STOCK_ITEMS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#1F1210]">
                  <span>Number of prints</span>
                  <span className="text-[#DC4545]">*</span>
                  <Info className="h-3.5 w-3.5 text-[#5A4B46]" />
                </label>
                <input
                  type="number"
                  min="1"
                  value={printCount}
                  onChange={(e) => setPrintCount(e.target.value)}
                  className="jevan-glass-subtle h-9.5 w-full rounded-lg px-3 text-xs text-[#1F1210] tabular-nums focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-[#1F1210]">
                  <span>Raw Material Barcode</span>
                  <span className="text-[#DC4545]">*</span>
                  <Info className="h-3.5 w-3.5 text-[#5A4B46]" />
                </label>
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder=""
                  className="jevan-glass-subtle h-9.5 w-full rounded-lg px-3 text-xs text-[#1F1210] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-[#681D1C]/10 px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  const mat = INITIAL_MANAGE_STOCK_ITEMS.find(
                    (i) => i.id === selectedRawMaterialId
                  );
                  if (!mat || !barcodeInput.trim()) {
                    onActionToast('Select a Raw Material and barcode value first.');
                    return;
                  }
                  const qty = Math.max(1, Number(printCount) || 1);
                  setBarcodeQueue((prev) => [
                    ...prev,
                    {
                      id: `bq-${Date.now()}`,
                      rawMaterialName: mat.name,
                      prints: qty,
                      barcode: barcodeInput.trim(),
                    },
                  ]);
                  setSelectedRawMaterialId('');
                  setPrintCount('1');
                  setBarcodeInput('');
                  onActionToast(`Added ${mat.name} (${qty} label prints).`);
                }}
                className="h-9 rounded-lg border border-[#681D1C] bg-white px-6 text-xs font-semibold text-[#681D1C] transition-colors hover:bg-[#681D1C] hover:text-white cursor-pointer"
              >
                Add
              </button>
            </div>
          </>
        )}
      </div>

      {/* Bottom Card: Selected Raw Material Summary */}
      <div className="jevan-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5">
          <h2 className="font-display text-xs sm:text-[13px] font-bold text-[#1F1210]">
            Selected Raw Material Summary
          </h2>

          <button
            type="button"
            onClick={() => setBarcodeQueue([])}
            className="text-xs font-semibold text-[#3B2E2A] underline underline-offset-4 hover:text-[#681D1C] cursor-pointer"
          >
            Clear All
          </button>
        </div>

        <div className="overflow-x-auto px-5 pb-4">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="bg-[#F4F0EA]/85 font-bold text-[#1F1210]">
                <th className="px-4 py-3">Raw Material</th>
                <th className="px-4 py-3">Number Of Prints</th>
                <th className="px-4 py-3">Raw Material Barcode</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#681D1C]/8">
              {barcodeQueue.length > 0 &&
                barcodeQueue.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAF7F2]/80">
                    <td className="px-4 py-3 font-semibold text-[#1F1210]">
                      {row.rawMaterialName}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.prints}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#681D1C]">
                        <Barcode className="h-4 w-4" />
                        {row.barcode}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setBarcodeQueue((prev) => prev.filter((q) => q.id !== row.id))
                        }
                        className="rounded-lg p-1.5 text-[#DC4545] hover:bg-[#FEE2E2] cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {barcodeQueue.length === 0 ? (
            <EmptyProductionGraphic label="No Raw Material Added" />
          ) : (
            <div className="mt-4 flex justify-end border-t border-[#681D1C]/10 pt-3">
              <button
                type="button"
                onClick={() =>
                  onActionToast(
                    `Sent ${barcodeQueue.reduce((s, r) => s + r.prints, 0)} ${barcodeFormat} labels to ${printerName}.`
                  )
                }
                className="jevan-btn-primary inline-flex h-9 items-center gap-2 rounded-xl px-5 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Barcodes</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Barcode Configuration Modal */}
      {barcodeConfigOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setBarcodeConfigOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-sm rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#1F1210]">
                <Settings2 className="h-4 w-4 text-[#681D1C]" />
                <span>Barcode Configuration</span>
              </h3>
              <button
                type="button"
                onClick={() => setBarcodeConfigOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Barcode Standard
                </label>
                <select
                  value={barcodeFormat}
                  onChange={(e) =>
                    setBarcodeFormat(e.target.value as 'CODE128' | 'EAN13' | 'QR')
                  }
                  className="jevan-btn-glass h-9 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  <option value="CODE128">CODE128 (Recommended)</option>
                  <option value="EAN13">EAN-13</option>
                  <option value="QR">QR Label</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Label Sticker Size
                </label>
                <select
                  value={labelSize}
                  onChange={(e) => setLabelSize(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  <option value="50mm x 25mm">50mm x 25mm (Standard)</option>
                  <option value="38mm x 25mm">38mm x 25mm</option>
                  <option value="75mm x 50mm">75mm x 50mm (Carton)</option>
                </select>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBarcodeConfigOpen(false);
                    onActionToast(`Saved barcode config (${barcodeFormat}, ${labelSize}).`);
                  }}
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printer Settings Modal */}
      {printerSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1210]/40 p-4 backdrop-blur-xs"
          onClick={() => setPrinterSettingsOpen(false)}
        >
          <div
            className="jevan-glass-popover w-full max-w-sm rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#681D1C]/12 bg-[#F7EAE0]/60 px-5 py-3.5">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#1F1210]">
                <Printer className="h-4 w-4 text-[#681D1C]" />
                <span>Printer Settings</span>
              </h3>
              <button
                type="button"
                onClick={() => setPrinterSettingsOpen(false)}
                className="jevan-btn-glass rounded-lg p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F1210]">
                  Active Thermal Label Printer
                </label>
                <select
                  value={printerName}
                  onChange={(e) => setPrinterName(e.target.value)}
                  className="jevan-btn-glass h-9 w-full rounded-xl px-2.5 text-xs font-medium"
                >
                  <option value="TSC TTP-244 Pro Thermal">TSC TTP-244 Pro Thermal</option>
                  <option value="Zebra ZD220 Barcode Printer">Zebra ZD220 Barcode Printer</option>
                  <option value="Browser Print / PDF">Browser Print / PDF</option>
                </select>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPrinterSettingsOpen(false);
                    onActionToast(`Selected printer: ${printerName}.`);
                  }}
                  className="jevan-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Apply Printer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
