import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PAGE_SIZE = 30;
const CATEGORIES = ['Earrings', 'Pendants', 'Rings', 'Mangalsutra', 'Chains', 'Bracelets', 'Necklace', 'Hara', 'Bangles', 'Silver', 'Diamond', 'Custom'];
const TYPE_OPTIONS = ['festival', 'lightweight', 'daily wear', 'fancy', 'normal'];
const METAL_OPTIONS = ['gold', 'silver', 'diamond', 'platinum', 'rose gold'];
const GENDER_OPTIONS = ['Unisex', 'Women', 'Men'];
const EMPTY_FILTERS = {
  category: '',
  subCategory: '',
  type: '',
  metal: '',
  gender: '',
  design: '',
  weightMin: '',
  weightMax: '',
  searchId: '',
};

const toLines = (values) => (Array.isArray(values) ? values : []).join('\n');
const splitLines = (value) => value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

const toDraft = (item) => ({
  id: item.id ?? '',
  name: item.name ?? '',
  categoryMain: item.category?.main ?? '',
  categorySub: item.category?.sub ?? '',
  useNewCategorySub: false,
  newCategorySub: '',
  type: String(item.type ?? 'normal').toLowerCase(),
  metal: String(item.metal ?? 'gold').toLowerCase(),
  carat: String(item.carat ?? ''),
  weight: String(item.weight ?? ''),
  stoneWeight: item.stoneWeight === null || item.stoneWeight === undefined ? '' : String(item.stoneWeight),
  gender: item.gender ?? 'Unisex',
  isOurDesign: item.isOurDesign !== false,
  orderNo: item.orderNo === null || item.orderNo === undefined ? '' : String(item.orderNo),
  images: toLines(item.images?.length ? item.images : (item.image ? [item.image] : [])),
  videos: toLines(item.videos),
});

function BulkEditCatalogue() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savingIds, setSavingIds] = useState([]);
  const [rowMessages, setRowMessages] = useState({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterDraft, setFilterDraft] = useState(EMPTY_FILTERS);
  const [activeFilters, setActiveFilters] = useState(EMPTY_FILTERS);
  const [availableSubCategories, setAvailableSubCategories] = useState([]);
  const [subCategoriesByMain, setSubCategoriesByMain] = useState({});
  const [previewImage, setPreviewImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const loadRequestId = useRef(0);

  const loadItems = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), sortField: 'id', sortOrder: 'asc' });
      if (search.trim()) params.set('search', search.trim());
      if (activeFilters.category) params.set('catagories', activeFilters.category);
      if (activeFilters.subCategory === '__none__') params.set('subCategory', '__none__');
      else if (activeFilters.subCategory) params.set('subCategory', activeFilters.subCategory);
      if (activeFilters.type) params.set('type', activeFilters.type);
      if (activeFilters.metal) params.set('metal', activeFilters.metal);
      if (activeFilters.gender) params.set('gender', activeFilters.gender);
      if (activeFilters.design) params.set('design', activeFilters.design);
      if (activeFilters.searchId.trim()) params.set('searchId', activeFilters.searchId.trim());
      if (activeFilters.weightMin !== '') params.set('weightMin', activeFilters.weightMin);
      if (activeFilters.weightMax !== '') params.set('weightMax', activeFilters.weightMax);
      const response = await axios.get(`/api/jewellery?${params.toString()}`);
      if (requestId !== loadRequestId.current) return;
      const data = response.data;
      const fetchedItems = Array.isArray(data) ? data : (data.items || []);
      setItems(fetchedItems);
      setDrafts(Object.fromEntries(fetchedItems.map((item) => [item._id, toDraft(item)])));
      setTotalItems(Array.isArray(data) ? data.length : (data.totalItems || data.total || 0));
      setTotalPages(Array.isArray(data) ? 1 : Math.max(1, data.totalPages || 1));
      setAvailableSubCategories(activeFilters.category && Array.isArray(data.subCategories) ? data.subCategories : []);
      const categoriesOnPage = [...new Set(fetchedItems.map((item) => item.category?.main).filter(Boolean))];
      const subcategoryResults = await Promise.all(categoriesOnPage.map(async (category) => {
        try {
          const subcategoryResponse = await axios.get('/api/jewellery', {
            params: { catagories: category, page: 1, pageSize: 1 },
          });
          return [category, subcategoryResponse.data?.subCategories || []];
        } catch (error) {
          console.error(`Failed to load subcategories for ${category}:`, error);
          return [category, []];
        }
      }));
      if (requestId !== loadRequestId.current) return;
      setSubCategoriesByMain(Object.fromEntries(subcategoryResults));
      setRowMessages({});
    } catch (error) {
      if (requestId !== loadRequestId.current) return;
      console.error('Failed to load jewellery for bulk editing:', error);
      setLoadError(error.response?.data?.error || 'Could not load catalogue items. Please try again.');
      setItems([]);
      setDrafts({});
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, [page, search, activeFilters]);

  useEffect(() => {
    if (!filterDraft.category) {
      setAvailableSubCategories([]);
      return undefined;
    }

    let isCurrent = true;
    axios.get('/api/jewellery', {
      params: { catagories: filterDraft.category, page: 1, pageSize: 1 },
    }).then((response) => {
      if (isCurrent) {
        setAvailableSubCategories(response.data?.subCategories || []);
      }
    }).catch((error) => {
      console.error('Failed to load subcategories for bulk-edit filter:', error);
    });

    return () => { isCurrent = false; };
  }, [filterDraft.category]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    if (!previewImage) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setPreviewImage(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImage]);

  const updateDraft = (id, field, value) => {
    setDrafts((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
        ...(field === 'categoryMain' ? {
          categorySub: '',
          useNewCategorySub: false,
          newCategorySub: '',
        } : {}),
      },
    }));
    setRowMessages((previous) => ({ ...previous, [id]: '' }));
  };

  const saveItem = async (item) => {
    const draft = drafts[item._id];
    if (!draft) return;

    if (!draft.id.trim() || !draft.name.trim() || !draft.categoryMain.trim() || draft.weight === '' || !draft.metal || draft.carat === '') {
      setRowMessages((previous) => ({ ...previous, [item._id]: 'Fill in ID, name, category, weight, metal, and carat.' }));
      return;
    }

    setSavingIds((previous) => [...previous, item._id]);
    setRowMessages((previous) => ({ ...previous, [item._id]: '' }));
    try {
      const images = splitLines(draft.images);
      const payload = {
        id: draft.id.trim(),
        name: draft.name.trim(),
        category: {
          main: draft.categoryMain.trim(),
          sub: (draft.useNewCategorySub ? draft.newCategorySub : draft.categorySub).trim(),
        },
        type: draft.type,
        metal: draft.metal,
        carat: Number(draft.carat),
        weight: Number(draft.weight),
        stoneWeight: draft.stoneWeight === '' ? null : Number(draft.stoneWeight),
        gender: draft.gender,
        isOurDesign: draft.isOurDesign,
        orderNo: draft.orderNo === '' ? null : Number(draft.orderNo),
        images,
        image: images[0] || null,
        videos: splitLines(draft.videos),
      };
      const token = localStorage.getItem('token');
      const response = await axios.put(`/api/jewellery/${item._id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const updatedItem = response.data;
      setItems((previous) => previous.map((entry) => entry._id === item._id ? updatedItem : entry));
      setDrafts((previous) => ({ ...previous, [item._id]: toDraft(updatedItem) }));
      setRowMessages((previous) => ({ ...previous, [item._id]: 'Saved' }));
    } catch (error) {
      console.error('Failed to save catalogue item:', error);
      setRowMessages((previous) => ({
        ...previous,
        [item._id]: error.response?.data?.error || error.response?.data?.message || 'Save failed. Check this row and try again.',
      }));
    } finally {
      setSavingIds((previous) => previous.filter((id) => id !== item._id));
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const updateFilter = (field, value) => {
    setFilterDraft((previous) => ({
      ...previous,
      [field]: value,
      ...(field === 'category' ? { subCategory: '' } : {}),
    }));
  };

  const applyFilters = (event) => {
    event.preventDefault();
    if (filterDraft.weightMin !== '' && filterDraft.weightMax !== '' && Number(filterDraft.weightMin) > Number(filterDraft.weightMax)) {
      window.alert('Minimum weight must be less than or equal to maximum weight.');
      return;
    }
    setPage(1);
    setActiveFilters({ ...filterDraft });
  };

  const clearFilters = () => {
    setFilterDraft(EMPTY_FILTERS);
    setActiveFilters(EMPTY_FILTERS);
    setSearch('');
    setSearchInput('');
    setPage(1);
  };

  const inputClass = 'w-full min-w-28 rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-sm text-gray-800 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-100';
  const selectClass = `${inputClass} min-w-32`;

  return (
    <main className="min-h-screen bg-[#fff8e6] text-[#2e2e2e]">
      <header className="sticky top-0 z-30 border-b border-amber-300 bg-white/95 px-4 py-4 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate('/catalogue')} className="rounded-full border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-amber-500 hover:text-amber-700">
              ← Catalogue
            </button>
            <div>
              <h1 className="text-xl font-bold text-[#7f1a2b] sm:text-2xl">Bulk Edit Catalogue</h1>
              <p className="text-sm text-gray-600">Edit a row and save that item individually.</p>
            </div>
          </div>
          <form onSubmit={handleSearch} className="flex w-full max-w-md gap-2 sm:w-auto">
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search item name" className={inputClass} />
            <button type="submit" className="shrink-0 rounded-lg bg-[#7f1a2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a52438]">Search</button>
          </form>
        </div>
      </header>

      <section className="mx-auto max-w-[1800px] p-4 sm:p-6">
        <form onSubmit={applyFilters} className="mb-5 rounded-xl border border-amber-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-[#7f1a2b]">Filter items to edit</h2>
              <p className="text-xs text-gray-500">Filters combine together. Apply to show only matching rows.</p>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="rounded-lg bg-[#7f1a2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a52438]">Apply filters</button>
              <button type="button" onClick={clearFilters} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-amber-500">Clear</button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            <label className="text-xs font-semibold text-gray-600">Category
              <select value={filterDraft.category} onChange={(event) => updateFilter('category', event.target.value)} className={`${selectClass} mt-1`}>
                <option value="">All categories</option>
                {CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Subcategory
              <select value={filterDraft.subCategory} onChange={(event) => updateFilter('subCategory', event.target.value)} disabled={!filterDraft.category} className={`${selectClass} mt-1 disabled:cursor-not-allowed disabled:bg-gray-100`}>
                <option value="">All subcategories</option>
                <option value="__none__">No subcategory</option>
                {availableSubCategories.map((subCategory) => <option key={subCategory} value={subCategory}>{subCategory}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Type
              <select value={filterDraft.type} onChange={(event) => updateFilter('type', event.target.value)} className={`${selectClass} mt-1`}>
                <option value="">All types</option>
                {TYPE_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Metal
              <select value={filterDraft.metal} onChange={(event) => updateFilter('metal', event.target.value)} className={`${selectClass} mt-1`}>
                <option value="">All metals</option>
                {METAL_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Gender
              <select value={filterDraft.gender} onChange={(event) => updateFilter('gender', event.target.value)} className={`${selectClass} mt-1`}>
                <option value="">All genders</option>
                {GENDER_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Design ownership
              <select value={filterDraft.design} onChange={(event) => updateFilter('design', event.target.value)} className={`${selectClass} mt-1`}>
                <option value="">All designs</option>
                <option value="our">In House</option>
                <option value="Others">Others</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-gray-600">Minimum weight (g)
              <input type="number" min="0" step="0.01" value={filterDraft.weightMin} onChange={(event) => updateFilter('weightMin', event.target.value)} placeholder="No minimum" className={`${inputClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold text-gray-600">Maximum weight (g)
              <input type="number" min="0" step="0.01" value={filterDraft.weightMax} onChange={(event) => updateFilter('weightMax', event.target.value)} placeholder="No maximum" className={`${inputClass} mt-1`} />
            </label>
            <label className="text-xs font-semibold text-gray-600">Exact / partial item ID
              <input value={filterDraft.searchId} onChange={(event) => updateFilter('searchId', event.target.value)} placeholder="Search by ID" className={`${inputClass} mt-1`} />
            </label>
          </div>
        </form>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
          <span>{loading ? 'Loading items…' : `${items.length} matching rows shown • ${totalItems} total matches`}</span>
          <span>Page {page} of {totalPages}</span>
        </div>

        {loadError && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{loadError}</div>}

        {loading ? (
          <div className="rounded-xl bg-white py-16 text-center text-gray-600 shadow-sm">Loading catalogue items…</div>
        ) : items.length === 0 ? (
          <div className="rounded-xl bg-white py-16 text-center text-gray-600 shadow-sm">No jewellery items found.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-amber-200 bg-white shadow-sm">
            <table className="w-full min-w-[2100px] border-collapse text-left">
              <thead className="bg-[#f9faf7] text-xs uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="border-b border-gray-200 p-3">Photo</th>
                  <th className="border-b border-gray-200 p-3">ID</th>
                  <th className="border-b border-gray-200 p-3">Name</th>
                  <th className="border-b border-gray-200 p-3">Category</th>
                  <th className="border-b border-gray-200 p-3">Subcategory</th>
                  <th className="border-b border-gray-200 p-3">Type</th>
                  <th className="border-b border-gray-200 p-3">Metal</th>
                  <th className="border-b border-gray-200 p-3">Carat</th>
                  <th className="border-b border-gray-200 p-3">Weight (g)</th>
                  <th className="border-b border-gray-200 p-3">Stone (g)</th>
                  <th className="border-b border-gray-200 p-3">Gender</th>
                  <th className="border-b border-gray-200 p-3">Design</th>
                  <th className="border-b border-gray-200 p-3">Order no.</th>
                  <th className="border-b border-gray-200 p-3">Views</th>
                  <th className="border-b border-gray-200 p-3">Image URLs (one per line)</th>
                  <th className="border-b border-gray-200 p-3">Video URLs (one per line)</th>
                  <th className="border-b border-gray-200 bg-[#f9faf7] p-3">Save</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const draft = drafts[item._id] || toDraft(item);
                  const firstImage = splitLines(draft.images)[0] || '/no-image.png';
                  const saving = savingIds.includes(item._id);
                  const message = rowMessages[item._id];
                  return (
                    <tr key={item._id} className="align-top odd:bg-white even:bg-amber-50/30">
                      <td className="border-b border-gray-100 p-3">
                        <button type="button" onClick={() => setPreviewImage(firstImage)} className="block rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500" aria-label={`Preview ${item.name}`}>
                          <img src={firstImage} alt={item.name} className="h-20 w-20 cursor-zoom-in rounded-lg bg-gray-100 object-contain" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/no-image.png'; }} />
                        </button>
                      </td>
                      <td className="border-b border-gray-100 p-3"><input aria-label={`ID for ${item.name}`} value={draft.id} onChange={(event) => updateDraft(item._id, 'id', event.target.value)} className={inputClass} /></td>
                      <td className="border-b border-gray-100 p-3"><input aria-label={`Name for ${item.name}`} value={draft.name} onChange={(event) => updateDraft(item._id, 'name', event.target.value)} className={`${inputClass} min-w-44`} /></td>
                      <td className="border-b border-gray-100 p-3"><input aria-label={`Category for ${item.name}`} value={draft.categoryMain} onChange={(event) => updateDraft(item._id, 'categoryMain', event.target.value)} className={inputClass} /></td>
                      <td className="border-b border-gray-100 p-3">
                        {draft.useNewCategorySub ? (
                          <div className="min-w-40 space-y-2">
                            <input aria-label={`New subcategory for ${item.name}`} value={draft.newCategorySub} onChange={(event) => updateDraft(item._id, 'newCategorySub', event.target.value)} placeholder="New subcategory" className={inputClass} />
                            <button type="button" onClick={() => setDrafts((previous) => ({ ...previous, [item._id]: { ...previous[item._id], useNewCategorySub: false, newCategorySub: '' } }))} className="text-xs font-semibold text-amber-700 hover:text-amber-900">Choose existing instead</button>
                          </div>
                        ) : (
                          <select aria-label={`Subcategory for ${item.name}`} value={draft.categorySub} onChange={(event) => {
                            if (event.target.value === '__new__') {
                              setDrafts((previous) => ({ ...previous, [item._id]: { ...previous[item._id], useNewCategorySub: true, newCategorySub: '' } }));
                            } else {
                              updateDraft(item._id, 'categorySub', event.target.value);
                            }
                          }} className={selectClass}>
                            <option value="">No subcategory</option>
                            {(subCategoriesByMain[draft.categoryMain] || []).map((subCategory) => <option key={subCategory} value={subCategory}>{subCategory}</option>)}
                            {draft.categorySub && !(subCategoriesByMain[draft.categoryMain] || []).includes(draft.categorySub) && <option value={draft.categorySub}>{draft.categorySub}</option>}
                            <option value="__new__">＋ New subcategory…</option>
                          </select>
                        )}
                      </td>
                      <td className="border-b border-gray-100 p-3"><select aria-label={`Type for ${item.name}`} value={draft.type} onChange={(event) => updateDraft(item._id, 'type', event.target.value)} className={selectClass}>{TYPE_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}</select></td>
                      <td className="border-b border-gray-100 p-3"><select aria-label={`Metal for ${item.name}`} value={draft.metal} onChange={(event) => updateDraft(item._id, 'metal', event.target.value)} className={selectClass}>{METAL_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}</select></td>
                      <td className="border-b border-gray-100 p-3"><select aria-label={`Carat for ${item.name}`} value={draft.carat} onChange={(event) => updateDraft(item._id, 'carat', event.target.value)} className={selectClass}><option value="">Select</option><option value="22">22K</option><option value="18">18K</option></select></td>
                      <td className="border-b border-gray-100 p-3"><input aria-label={`Weight for ${item.name}`} type="number" min="0" step="0.01" value={draft.weight} onChange={(event) => updateDraft(item._id, 'weight', event.target.value)} className={`${inputClass} w-28 min-w-24`} /></td>
                      <td className="border-b border-gray-100 p-3"><input aria-label={`Stone weight for ${item.name}`} type="number" min="0" step="0.01" value={draft.stoneWeight} onChange={(event) => updateDraft(item._id, 'stoneWeight', event.target.value)} className={`${inputClass} w-28 min-w-24`} /></td>
                      <td className="border-b border-gray-100 p-3"><select aria-label={`Gender for ${item.name}`} value={draft.gender} onChange={(event) => updateDraft(item._id, 'gender', event.target.value)} className={selectClass}>{GENDER_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}</select></td>
                      <td className="border-b border-gray-100 p-3"><label className="flex min-w-28 items-center gap-2 pt-2 text-sm"><input type="checkbox" checked={draft.isOurDesign} onChange={(event) => updateDraft(item._id, 'isOurDesign', event.target.checked)} className="h-4 w-4 accent-amber-600" />In House</label></td>
                      <td className="border-b border-gray-100 p-3"><input aria-label={`Order number for ${item.name}`} type="number" value={draft.orderNo} onChange={(event) => updateDraft(item._id, 'orderNo', event.target.value)} className={`${inputClass} w-28 min-w-24`} /></td>
                      <td className="border-b border-gray-100 p-3"><span className="inline-block min-w-16 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-600">{item.clickCount || 0}</span></td>
                      <td className="border-b border-gray-100 p-3"><textarea aria-label={`Image URLs for ${item.name}`} rows={3} value={draft.images} onChange={(event) => updateDraft(item._id, 'images', event.target.value)} className={`${inputClass} min-w-56 resize-y`} /></td>
                      <td className="border-b border-gray-100 p-3"><textarea aria-label={`Video URLs for ${item.name}`} rows={3} value={draft.videos} onChange={(event) => updateDraft(item._id, 'videos', event.target.value)} className={`${inputClass} min-w-56 resize-y`} /></td>
                      <td className="border-b border-gray-100 p-3">
                        <div className="flex min-w-28 flex-col gap-2">
                          <button type="button" onClick={() => saveItem(item)} disabled={saving} className="rounded-lg bg-[#7f1a2b] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a52438] disabled:cursor-wait disabled:opacity-60">{saving ? 'Saving…' : 'Save row'}</button>
                          {message && <span role="status" className={`max-w-40 text-xs ${message === 'Saved' ? 'text-green-700' : 'text-red-700'}`}>{message}</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex items-center justify-center gap-3">
          <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50">← Previous</button>
          <span className="text-sm text-gray-600">{page} / {totalPages}</span>
          <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50">Next →</button>
          <button type="button" onClick={loadItems} disabled={loading} className="rounded-lg border border-amber-500 bg-white px-4 py-2 text-sm font-semibold text-amber-700 disabled:opacity-50">Refresh</button>
        </div>
      </section>

      {previewImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Jewellery image preview"
          onClick={() => setPreviewImage(null)}
        >
          <button type="button" onClick={() => setPreviewImage(null)} className="absolute right-4 top-4 rounded-full bg-white/15 px-4 py-2 text-xl font-bold text-white hover:bg-white/25" aria-label="Close image preview">✕</button>
          <img
            src={previewImage}
            alt="Jewellery item preview"
            className="max-h-[90vh] max-w-[95vw] rounded-lg object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </main>
  );
}

export default BulkEditCatalogue;
