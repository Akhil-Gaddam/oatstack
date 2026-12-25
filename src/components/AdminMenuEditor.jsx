import { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';

const EMPTY_PRODUCT_FORM = {
  id: '',
  name: '',
  category: 'Oat Bowls',
  price: 79,
  displayPrice: 89,
  description: '',
  prepNote: '',
  image: '/images/sunrise_overnight_oats.jpg',
  ingredientsText: '',
  calories: '400 kcal',
  protein: '15.0 g',
  carbs: '50.0 g',
  fibre: '8.0 g',
  veg: true,
  isBestSeller: false,
};

function toFormState(product) {
  return {
    id: product.id,
    name: product.name,
    category: product.category || 'Oat Bowls',
    price: product.price ?? 79,
    displayPrice: product.displayPrice ?? product.price ?? 89,
    description: product.description || '',
    prepNote: product.prepNote || '',
    image: product.image || '/images/sunrise_overnight_oats.jpg',
    ingredientsText: Array.isArray(product.ingredients)
      ? product.ingredients.join(', ')
      : '',
    calories: product.nutrition?.calories || '—',
    protein: product.nutrition?.protein || '—',
    carbs: product.nutrition?.carbs || '—',
    fibre: product.nutrition?.fibre || '—',
    veg: product.veg !== false,
    isBestSeller: Boolean(product.isBestSeller),
  };
}

export default function AdminMenuEditor() {
  const {
    allProducts,
    products,
    isProductHidden,
    toggleProductHidden,
    builderOptions,
    saveProduct,
    deleteProduct,
    saveBuilderOptions,
    resetMenuToDefaults,
    deletedBackups,
    restoreBackup,
  } = useStore();

  const [editorTab, setEditorTab] = useState('items');
  const [editingForm, setEditingForm] = useState(null);
  const [saveBanner, setSaveBanner] = useState('');

  const [builderDraft, setBuilderDraft] = useState(builderOptions);

  useEffect(() => {
    setBuilderDraft(builderOptions);
  }, [builderOptions]);

  const showSavedFeedback = (msg) => {
    setSaveBanner(msg);
    setTimeout(() => setSaveBanner(''), 2600);
  };

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 480;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setEditingForm((prev) => (prev ? { ...prev, image: compressed } : prev));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveItem = (event) => {
    event.preventDefault();
    if (!editingForm || !editingForm.name.trim()) return;
    const parsedIngredients = editingForm.ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    saveProduct({
      id: editingForm.id,
      name: editingForm.name.trim(),
      category: editingForm.category.trim() || 'Oat Bowls',
      badgeLabel: `${editingForm.category.trim() || 'Oat Bowls'} · Fresh Daily`,
      price: Math.max(0, Number(editingForm.price) || 0),
      displayPrice: Math.max(
        Math.max(0, Number(editingForm.price) || 0),
        Number(editingForm.displayPrice) || 0
      ),
      description: editingForm.description.trim(),
      prepNote: editingForm.prepNote.trim(),
      image: editingForm.image.trim() || '/images/sunrise_overnight_oats.jpg',
      ingredients: parsedIngredients,
      veg: editingForm.veg,
      isBestSeller: editingForm.isBestSeller,
      inStock: true,
      nutrition: {
        isPlaceholder: false,
        statusLabel: '1 Serving',
        note: 'Approximate nutrition for 1 full serving prepared fresh with our standard recipe.',
        calories: editingForm.calories.trim() || '—',
        protein: editingForm.protein.trim() || '—',
        carbs: editingForm.carbs.trim() || '—',
        fibre: editingForm.fibre.trim() || '—',
      },
    });
    const label = editingForm.name.trim();
    setEditingForm(null);
    showSavedFeedback(`Saved "${label}" — updated live on every customer page!`);
  };

  const handleDeleteItem = (product) => {
    if (products.length <= 1) {
      window.alert('At least 1 item must remain in your menu.');
      return;
    }
    if (
      window.confirm(
        `Delete "${product.name}" from your live menu? This removes it immediately for all customers.`
      )
    ) {
      deleteProduct(product.id);
      if (editingForm?.id === product.id) setEditingForm(null);
      showSavedFeedback(`Removed "${product.name}" from live menu.`);
    }
  };

  const updateBuilderRow = (groupKey, idx, field, value) => {
    setBuilderDraft((prev) => ({
      ...prev,
      [groupKey]: prev[groupKey].map((row, i) =>
        i === idx
          ? {
              ...row,
              [field]: field === 'priceDelta' ? Number(value) || 0 : value,
            }
          : row
      ),
    }));
  };

  const addBuilderRow = (groupKey) => {
    const newId = `${groupKey.slice(0, 4)}-${Date.now().toString(36).slice(-4)}`;
    const newRow =
      groupKey === 'toppings'
        ? { id: newId, name: 'New Topping', priceDelta: 0 }
        : { id: newId, name: 'New Option', subtitle: 'Freshly added', priceDelta: 0 };
    setBuilderDraft((prev) => ({
      ...prev,
      [groupKey]: [...prev[groupKey], newRow],
    }));
  };

  const removeBuilderRow = (groupKey, idx) => {
    if (builderDraft[groupKey].length <= 1) {
      window.alert('Keep at least 1 option in this group.');
      return;
    }
    setBuilderDraft((prev) => ({
      ...prev,
      [groupKey]: prev[groupKey].filter((_, i) => i !== idx),
    }));
  };

  const handleSaveBuilder = (event) => {
    event.preventDefault();
    saveBuilderOptions(builderDraft);
    showSavedFeedback('Custom Stack ingredients & rates updated live for all customers!');
  };

  const menuBackups = (deletedBackups || []).filter(
    (b) => b.type === 'menu_item' || b.type === 'menu_reset'
  );
  const latestMenuBackup = menuBackups[0] || null;

  const handleUndoLastMenuAction = () => {
    if (!latestMenuBackup) return;
    const result = restoreBackup(latestMenuBackup.id);
    if (result?.ok) {
      showSavedFeedback(result.message);
    }
  };

  const handleResetDefaults = () => {
    if (
      window.confirm(
        'Reset all Menu items, prices, ingredients, and Custom Stack options back to the built-in defaults? (You can Undo anytime from the Undo button or Recycle Bin.)'
      )
    ) {
      resetMenuToDefaults();
      setEditingForm(null);
      showSavedFeedback(
        'Menu & Custom Stack options reset. Tap "Undo Last" to restore your previous menu anytime!'
      );
    }
  };

  return (
    <div className="bg-surface-container rounded-2xl border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-gutter-lg">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-primary" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-primary">
              Menu &amp; Ingredients Manager (Live to All Customers)
            </h2>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            Add new dishes or edit prices, descriptions, photos, nutrition, and Custom Bowl bases/toppings — changes sync immediately across every customer page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEditorTab('items')}
            className={`px-4 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
              editorTab === 'items'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            Menu Items ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setEditorTab('builder')}
            className={`px-4 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
              editorTab === 'builder'
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary'
            }`}
          >
            Custom Bowl Ingredients
          </button>
          {latestMenuBackup && (
            <button
              type="button"
              onClick={handleUndoLastMenuAction}
              title={`Restore: ${latestMenuBackup.label}`}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-accent text-on-accent font-label text-label-sm font-bold hover:opacity-95 shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo Last ({menuBackups.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant hover:border-primary text-on-surface font-label text-label-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Menu</span>
          </button>
        </div>
      </div>

      {saveBanner && (
        <div
          role="status"
          className="bg-primary-container text-on-primary-container border border-primary/30 rounded-xl px-4 py-2.5 flex items-center gap-2 font-label text-label-sm"
        >
          <Check className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{saveBanner}</span>
        </div>
      )}

      {/* TAB 1: Menu Items CRUD */}
      {editorTab === 'items' && (
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-body text-body-sm text-on-surface-variant">
              Edit any item below or add a brand-new item to your Menu &amp; Home pages.
            </span>
            <button
              type="button"
              onClick={() => setEditingForm({ ...EMPTY_PRODUCT_FORM })}
              className="inline-flex items-center gap-1.5 bg-accent text-on-accent px-4 py-2 rounded-full font-label text-label-sm font-bold hover:opacity-95"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add New Menu Item</span>
            </button>
          </div>

          {editingForm && (
            <form
              onSubmit={handleSaveItem}
              className="bg-surface-container-low rounded-xl border-2 border-primary/40 p-4 sm:p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-outline-variant pb-2">
                <h3 className="font-title text-title-md text-primary font-bold">
                  {editingForm.id ? `Edit Item: ${editingForm.name}` : 'Create New Menu Item'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingForm(null)}
                  className="inline-flex items-center gap-1 text-on-surface-variant hover:text-primary font-label text-label-sm"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Close</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingForm.name}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Berry Crunch Protein Bowl"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Category
                  </label>
                  <input
                    type="text"
                    value={editingForm.category}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    placeholder="e.g. Oat Bowls"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="font-label text-label-sm text-on-surface">
                      Selling Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={editingForm.price}
                      onChange={(e) =>
                        setEditingForm((prev) => ({ ...prev, price: e.target.value }))
                      }
                      className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label text-label-sm text-on-surface">
                      Crossed Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editingForm.displayPrice}
                      onChange={(e) =>
                        setEditingForm((prev) => ({
                          ...prev,
                          displayPrice: e.target.value,
                        }))
                      }
                      className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-body-sm text-on-surface focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Short Description
                  </label>
                  <textarea
                    rows={2}
                    value={editingForm.description}
                    onChange={(e) =>
                      setEditingForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Shown on Menu cards and Product Details"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Ingredients (comma-separated, shown on Product Details)
                  </label>
                  <textarea
                    rows={2}
                    value={editingForm.ingredientsText}
                    onChange={(e) =>
                      setEditingForm((prev) => ({
                        ...prev,
                        ingredientsText: e.target.value,
                      }))
                    }
                    placeholder="Plain Rolled Oats, Milk, Banana, Dates, Almonds"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 text-body-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              {/* Nutrition + Image */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Calories
                  </label>
                  <input
                    type="text"
                    value={editingForm.calories}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, calories: e.target.value }))
                    }
                    placeholder="e.g. 597 kcal"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-body-sm text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Protein
                  </label>
                  <input
                    type="text"
                    value={editingForm.protein}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, protein: e.target.value }))
                    }
                    placeholder="e.g. 20.0 g"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-body-sm text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Carbs
                  </label>
                  <input
                    type="text"
                    value={editingForm.carbs}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, carbs: e.target.value }))
                    }
                    placeholder="e.g. 89.4 g"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-body-sm text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface">
                    Fibre
                  </label>
                  <input
                    type="text"
                    value={editingForm.fibre}
                    onChange={(e) =>
                      setEditingForm((prev) => ({ ...prev, fibre: e.target.value }))
                    }
                    placeholder="e.g. 13.2 g"
                    className="rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-body-sm text-on-surface"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 bg-surface-container border border-outline-variant hover:border-primary px-3.5 py-2 rounded-full font-label text-label-sm text-primary">
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                  {editingForm.image && (
                    <img
                      src={editingForm.image}
                      alt="Item preview"
                      className="w-10 h-10 rounded-md object-cover border border-outline-variant"
                    />
                  )}
                  <label className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingForm.isBestSeller}
                      onChange={(e) =>
                        setEditingForm((prev) => ({
                          ...prev,
                          isBestSeller: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-primary rounded"
                    />
                    <span>Show in Home Best Sellers</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingForm.veg}
                      onChange={(e) =>
                        setEditingForm((prev) => ({ ...prev, veg: e.target.checked }))
                      }
                      className="w-4 h-4 accent-primary rounded"
                    />
                    <span>100% Vegetarian</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingForm(null)}
                    className="px-4 py-2 rounded-full border border-outline-variant font-label text-label-sm text-on-surface"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-5 py-2 rounded-full font-label text-label-sm font-bold hover:opacity-95"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>Save Live to Store</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Menu Items List (includes Hidden / Draft items so owner can Show anytime) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(allProducts || products).map((product) => {
              const hidden = isProductHidden?.(product.id);
              return (
                <div
                  key={product.id}
                  className={`rounded-xl border p-3.5 flex items-start justify-between gap-3 ${
                    hidden
                      ? 'bg-surface-container border-dashed border-accent/60 opacity-90'
                      : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`w-16 h-16 rounded-lg object-cover shrink-0 border border-outline-variant ${
                        hidden ? 'grayscale opacity-75' : ''
                      }`}
                    />
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-title text-title-md text-primary font-semibold truncate">
                          {product.name}
                        </span>
                        {hidden && (
                          <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-[10px] font-bold uppercase tracking-wide shrink-0">
                            Hidden
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-label-sm text-primary">
                        {formatPrice(product.price)}{' '}
                        {product.displayPrice > product.price && (
                          <del className="text-on-surface-variant ml-1">
                            {formatPrice(product.displayPrice)}
                          </del>
                        )}{' '}
                        · {product.category}
                      </span>
                      <span className="text-label-sm text-on-surface-variant truncate">
                        Ingredients:{' '}
                        {product.ingredients?.length
                          ? product.ingredients.join(', ')
                          : 'None listed'}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {product.nutrition?.calories} · {product.nutrition?.protein} protein
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleProductHidden?.(product.id)}
                      className={`inline-flex items-center justify-center gap-1 px-3 py-1 rounded-full font-label text-label-sm border ${
                        hidden
                          ? 'bg-primary text-on-primary border-primary font-bold hover:opacity-95'
                          : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-accent hover:text-accent'
                      }`}
                    >
                      {hidden ? (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Show</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingForm(toFormState(product))}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1 rounded-full bg-surface-container border border-primary text-primary font-label text-label-sm hover:bg-primary-container"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(product)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1 rounded-full border border-error text-error font-label text-label-sm hover:bg-error/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Build Your Bowl (Custom Stack) Ingredients & Rates */}
      {editorTab === 'builder' && (
        <form onSubmit={handleSaveBuilder} className="flex flex-col gap-5">
          <div className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-title text-title-md text-primary">
                Base Custom Bowl Price (₹)
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Starting price before adding any extra charges from Bases, Spreads, or Toppings.
              </span>
            </div>
            <input
              type="number"
              min={0}
              value={builderDraft.basePrice}
              onChange={(e) =>
                setBuilderDraft((prev) => ({
                  ...prev,
                  basePrice: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-28 rounded-md border border-outline-variant bg-surface-container px-3 py-2 font-mono text-title-md text-primary text-right"
            />
          </div>

          {[
            { key: 'bases', title: 'Step 1: Bases', hasSubtitle: true },
            {
              key: 'proteins',
              title: 'Step 2: Spreads / Sweeteners',
              hasSubtitle: true,
            },
            { key: 'toppings', title: 'Step 3: Toppings & Seeds', hasSubtitle: false },
          ].map((section) => (
            <div
              key={section.key}
              className="bg-surface-container-low rounded-xl border border-outline-variant p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-primary font-bold">
                  {section.title}
                </h3>
                <button
                  type="button"
                  onClick={() => addBuilderRow(section.key)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Option</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {builderDraft[section.key].map((row, idx) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-surface-container rounded-lg border border-outline-variant p-2.5"
                  >
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        updateBuilderRow(section.key, idx, 'name', e.target.value)
                      }
                      placeholder="Ingredient name"
                      className={`${
                        section.hasSubtitle ? 'sm:col-span-4' : 'sm:col-span-8'
                      } rounded-md border border-outline-variant bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface`}
                    />
                    {section.hasSubtitle && (
                      <input
                        type="text"
                        value={row.subtitle || ''}
                        onChange={(e) =>
                          updateBuilderRow(section.key, idx, 'subtitle', e.target.value)
                        }
                        placeholder="Short note"
                        className="sm:col-span-5 rounded-md border border-outline-variant bg-surface-container-low px-3 py-1.5 text-body-sm text-on-surface"
                      />
                    )}
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <span className="font-mono text-label-sm text-on-surface-variant">
                        +₹
                      </span>
                      <input
                        type="number"
                        value={row.priceDelta}
                        onChange={(e) =>
                          updateBuilderRow(
                            section.key,
                            idx,
                            'priceDelta',
                            e.target.value
                          )
                        }
                        className="w-full rounded-md border border-outline-variant bg-surface-container-low px-2.5 py-1.5 font-mono text-body-sm text-on-surface"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeBuilderRow(section.key, idx)}
                      aria-label={`Remove ${row.name}`}
                      className="sm:col-span-1 inline-flex items-center justify-center p-1.5 text-error hover:bg-error/10 rounded-md"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full font-label text-label-md font-bold hover:opacity-95"
            >
              <Save className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Save Build Your Stack Changes</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
