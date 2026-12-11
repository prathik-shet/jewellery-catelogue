import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';

function UserCatalogue() {
  const [jewellery, setJewellery] = useState([]);
  const [sortOrder, setSortOrder] = useState('desc');
  const [sortByDate, setSortByDate] = useState('newest');
  const [stoneFilter, setStoneFilter] = useState('');
  const [metalFilter, setMetalFilter] = useState('');
  const [weightMin, setWeightMin] = useState(0);
  const [weightMax, setWeightMax] = useState(200);
  const [selectedCategory, setSelectedCategory] = useState([]);
  const [selectedSubCategory, setSelectedSubCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchId, setSearchId] = useState('');
  const [designFilter, setDesignFilter] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(30);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isDataFetched, setIsDataFetched] = useState(false);

  const [showSearch, setShowSearch] = useState(false);
  const [subCategories, setSubCategories] = useState([]);


  const [modalMedia, setModalMedia] = useState([]);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);

  const [isMobile, setIsMobile] = useState(false);
  const [gridCols, setGridCols] = useState(4);
  const [sortField, setSortField] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showSortPanel, setShowSortPanel] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState(-1);

  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  const categories = [
    'Earrings', 'Pendants', 'Rings', 'Mangalsutra', 'Chains',
    'Bracelets', 'Necklace', 'Hara', 'Bangles', 'Silver',
    'Diamond', 'Custom',
  ];
  const genders = ['All', 'Unisex', 'Women', 'Men'];
  const types = ['All', 'Festival', 'Lightweight', 'Daily Wear', 'Fancy', 'Normal'];
  const metals = ['All', 'Gold', 'Silver', 'Diamond', 'Platinum', 'Rose Gold'];

  useEffect(() => {
    const checkDevice = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile && gridCols > 2) {
        setGridCols(2);
      } else if (!mobile && gridCols < 2) {
        setGridCols(4);
      }
    };
    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, [gridCols]);

  const cycleGrid = () => {
    setGridCols(prev => {
      if (isMobile) {
        return prev === 1 ? 2 : 1;
      } else {
        if (prev === 2) return 3;
        if (prev === 3) return 4;
        if (prev === 4) return 6;
        return 2;
      }
    });
  };

  const getGridClasses = () => {
    if (isMobile) {
      return gridCols === 1 ? 'grid grid-cols-1' : 'grid grid-cols-2';
    } else {
      switch (gridCols) {
        case 2: return 'grid grid-cols-2 lg:grid-cols-2';
        case 3: return 'grid grid-cols-2 lg:grid-cols-3';
        case 4: return 'grid grid-cols-2 lg:grid-cols-4';
        case 6: return 'grid grid-cols-3 lg:grid-cols-6';
        default: return 'grid grid-cols-2 lg:grid-cols-4';
      }
    }
  };

  const getImageHeightClasses = () => {
    if (isMobile) {
      return gridCols === 1 ? 'h-72' : 'h-48';
    } else {
      switch (gridCols) {
        case 2: return 'h-72';
        case 3: return 'h-64';
        case 4: return 'h-56';
        case 6: return 'h-44';
        default: return 'h-56';
      }
    }
  };

  const getTextSizeClasses = () => {
    if (isMobile) {
      return gridCols === 1
        ? { title: 'text-lg', details: 'text-sm' }
        : { title: 'text-sm', details: 'text-xs' };
    } else {
      switch (gridCols) {
        case 2: return { title: 'text-lg', details: 'text-base' };
        case 3: return { title: 'text-base', details: 'text-sm' };
        case 4: return { title: 'text-sm', details: 'text-xs' };
        case 6: return { title: 'text-xs', details: 'text-xs' };
        default: return { title: 'text-sm', details: 'text-xs' };
      }
    }
  };

  const fetchJewellery = useCallback(async () => {
    setLoading(true);
    setIsDataFetched(false);
    try {
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('pageSize', itemsPerPage.toString());

      if (sortByDate) {
        params.append('sortByDate', sortByDate);
        params.append('sortField', 'createdAt');
        params.append('sortOrder', sortByDate === 'newest' ? 'desc' : 'asc');
      } else if (sortField === 'weight') {
        params.append('sortField', 'weight');
        params.append('sortOrder', sortOrder);
      }

      if (selectedCategory.length > 0) {
        params.append('catagories', selectedCategory.join(','));
      }
      if (selectedSubCategory) params.append('subCategory', selectedSubCategory);
      if (selectedType && selectedType !== 'All') params.append('type', selectedType);
      if (selectedGender && selectedGender !== 'All') params.append('gender', selectedGender);
      if (metalFilter && metalFilter !== 'All') params.append('metal', metalFilter);
      if (stoneFilter) params.append('stone', stoneFilter);
      if (designFilter) params.append('design', designFilter);
      if (weightMin > 0 || weightMax < 200) {
        params.append('weightMin', weightMin.toString());
        params.append('weightMax', weightMax.toString());
      }
      if (searchQuery) params.append('search', searchQuery.trim());
      if (searchId) params.append('searchId', searchId.trim());

      const res = await axios.get(`/api/jewellery?${params.toString()}`);
      const data = res.data;

      let items = [];
      let total = 0;
      let pages = 1;
      let availableSubCategories = [];

      if (data) {
        if (Array.isArray(data)) {
          items = data;
          total = data.length;
          pages = Math.ceil(total / itemsPerPage);
        } else if (data.items && Array.isArray(data.items)) {
          items = data.items;
          total = data.totalItems || data.total || 0;
          pages = data.totalPages || Math.ceil(total / itemsPerPage);
          availableSubCategories = data.subCategories || [];
        } else if (data.pagination && data.items) {
          items = data.items;
          total = data.pagination.totalCount;
          pages = data.pagination.totalPages;
          availableSubCategories = data.subCategories || [];
        }
      }

      setJewellery(items);
      // The API returns all subcategories for the selected main category,
      // regardless of the active subcategory filter.
      setSubCategories(
        availableSubCategories.length > 0
          ? availableSubCategories
          : Array.from(
              new Set(items
                .filter(item => selectedCategory.includes(item.category?.main))
                .map(item => item.category?.sub)
                .filter(sub => sub && sub.trim() !== '')
              )
            ).sort()
      );
      setTotalItems(total);
      setTotalPages(pages);
    } catch (error) {
      console.error('Failed to load jewellery:', error);
      setJewellery([]);
      setTotalItems(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
      setIsDataFetched(true);
    }
  }, [
    currentPage, itemsPerPage, sortField, sortOrder, sortByDate,
    selectedCategory, selectedSubCategory, selectedType, selectedGender,
    metalFilter, stoneFilter, designFilter, weightMin, weightMax,
    searchQuery, searchId,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, selectedSubCategory, selectedType, selectedGender, metalFilter, stoneFilter, designFilter, weightMin, weightMax, searchQuery, searchId, sortField, sortOrder, sortByDate]);

  useEffect(() => {
    fetchJewellery();
  }, [fetchJewellery]);

  const handleItemClick = async (item, index) => {
    setSelectedItem(item);
    setSelectedItemIndex(index);
    pushOverlayHistoryState('detail');

    try {
      const token = localStorage.getItem('token');
      await axios.patch(`/api/jewellery/${item._id}/click`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setJewellery(prev => prev.map(jewel =>
        jewel._id === item._id
          ? { ...jewel, clickCount: (jewel.clickCount || 0) + 1 }
          : jewel
      ));
    } catch (error) {
      console.error('Failed to update popularity:', error);
    }
  };

  const navigateToItem = (direction) => {
    let newIndex = selectedItemIndex;

    if (direction === 'next') {
      newIndex = selectedItemIndex + 1;
      if (newIndex >= jewellery.length) newIndex = 0;
    } else if (direction === 'prev') {
      newIndex = selectedItemIndex - 1;
      if (newIndex < 0) newIndex = jewellery.length - 1;
    }

    if (newIndex !== selectedItemIndex && jewellery[newIndex]) {
      setSelectedItem(jewellery[newIndex]);
      setSelectedItemIndex(newIndex);
      handleItemClick(jewellery[newIndex], newIndex);
    }
  };

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > 50) navigateToItem('next');
    else if (distance < -50) navigateToItem('prev');
  };

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (!selectedItem) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navigateToItem('prev');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navigateToItem('next');
      } else if (e.key === 'Escape') {
        closeSelectedItemModal();
      }
    };

    if (selectedItem) {
      document.addEventListener('keydown', handleKeyPress);
      return () => document.removeEventListener('keydown', handleKeyPress);
    }
  }, [selectedItem, selectedItemIndex, jewellery]);

  const isOverlayOpen = selectedItem || modalMedia.length > 0 || showFilterPanel || showSortPanel || showSearch;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    if (isOverlayOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '0px';
    } else {
      document.body.style.overflow = previousOverflow || '';
      document.body.style.paddingRight = previousPaddingRight || '';
    }

    return () => {
      document.body.style.overflow = previousOverflow || '';
      document.body.style.paddingRight = previousPaddingRight || '';
    };
  }, [isOverlayOpen]);

  const getItemImages = (item) => {
    if (!item) return [];
    if (Array.isArray(item.images) && item.images.length > 0) {
      return item.images.filter(Boolean);
    }
    if (item.image) return [item.image];
    return [];
  };

  const getItemVideos = (item) => {
    if (!item) return [];
    if (Array.isArray(item.videos) && item.videos.length > 0) {
      return item.videos.filter(Boolean);
    }
    return [];
  };

  const getMainImage = (item) => {
    const images = getItemImages(item);
    return images.length > 0 ? images[0] : null;
  };

  const getItemMedia = (item) => {
    if (!item) return [];
    const media = [];
    getItemImages(item).forEach((img) => {
      media.push({ type: 'image', src: img });
    });
    getItemVideos(item).forEach((vid) => {
      media.push({ type: 'video', src: vid });
    });
    return media;
  };
  const CATEGORY_IMAGES = {
  Custom: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768385032093.jpeg",
  Necklace: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383126443.jpeg",
  Mangalsutra: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383647096.jpeg",
  Earrings: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768381667017.jpeg",
  Silver: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383195535.jpeg",
  Bangles: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768384569628.jpeg",
  Chains: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768385170537.jpeg",
  Pendants: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768453799461.jpeg",
  "Rings": "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768384064227.jpeg",
  "Hara": "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768385454261.jpeg",
  "Bracelets": "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768384879673.jpeg",
  Diamond: "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/custom/1768383068506.jpeg",
};

  const goToPage = (page) => {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const getPaginationRange = () => {
    const range = [];
    const total = totalPages;
    const siblings = 1;

    if (total <= 7) {
      for (let i = 1; i <= total; i++) range.push(i);
      return range;
    }

    const left = Math.max(2, currentPage - siblings);
    const right = Math.min(total - 1, currentPage + siblings);
    const showLeftEllipsis = left > 2;
    const showRightEllipsis = right < total - 1;

    range.push(1);
    if (showLeftEllipsis) range.push('left-ellipsis');

    const start = showLeftEllipsis ? left : 2;
    const end = showRightEllipsis ? right : total - 1;
    for (let i = start; i <= end; i++) range.push(i);

    if (showRightEllipsis) range.push('right-ellipsis');
    range.push(total);

    return range;
  };

  const getFilteredSubcatagories = () => {
    if (selectedCategory.length === 0) return [];
    if (subCategories.length > 0) return subCategories;

    return Array.from(new Set(
      jewellery
        .filter(item => selectedCategory.includes(item.category?.main))
        .map(item => item.category?.sub)
        .filter(sub => sub && sub.trim() !== '')
    )).sort();
  };

  const clearAllFilters = () => {
    setSelectedCategory([]);
    setSelectedSubCategory('');
    setSelectedType('');
    setSelectedGender('');
    setStoneFilter('');
    setMetalFilter('');
    setWeightMin(0);
    setWeightMax(200);
    setSearchQuery('');
    setSearchId('');
    setDesignFilter('');
    setCurrentPage(1);
  };

  const clearAllSorts = () => {
    setSortField('');
    setSortOrder('desc');
    setSortByDate('');
    setCurrentPage(1);
  };

  const getActiveSortDescription = () => {
    if (sortByDate === 'newest') return 'Date: Newest First';
    if (sortByDate === 'oldest') return 'Date: Oldest First';
    if (sortField === 'weight' && sortOrder === 'asc') return 'Weight: Low to High';
    if (sortField === 'weight' && sortOrder === 'desc') return 'Weight: High to Low';
    return 'Date: Newest First';
  };

  const ensureBaseHistoryState = () => {
    if (typeof window === 'undefined' || !window.history) return;
    const currentState = window.history.state || {};
    if (!Object.prototype.hasOwnProperty.call(currentState, 'modalOpen')) {
      window.history.replaceState({ ...currentState, modalOpen: false }, '');
    }
  };

  const pushOverlayHistoryState = (modalType) => {
    if (typeof window === 'undefined' || !window.history) return;
    ensureBaseHistoryState();
    const currentState = window.history.state || {};
    if (currentState.modalOpen && currentState.modalType === modalType) return;
    window.history.pushState({ ...currentState, modalOpen: true, modalType }, '');
  };

  const closeModalFromHistory = () => {
    if (typeof window === 'undefined' || !window.history) return;
    if (window.history.state?.modalOpen) {
      window.history.back();
      return;
    }

    setModalMedia([]);
    setCurrentMediaIndex(0);
    setSelectedItem(null);
    setSelectedItemIndex(-1);
  };

  useEffect(() => {
    ensureBaseHistoryState();

    const handleWindowPopState = (event) => {
      const state = event.state || {};
      if (!state.modalOpen) {
        setModalMedia([]);
        setCurrentMediaIndex(0);
        setSelectedItem(null);
        setSelectedItemIndex(-1);
        return;
      }

      if (state.modalType === 'detail') {
        setModalMedia([]);
        setCurrentMediaIndex(0);
        return;
      }

      if (state.modalType === 'gallery') {
        // Keep item detail open when returning to gallery state.
        return;
      }
    };

    window.addEventListener('popstate', handleWindowPopState);
    return () => window.removeEventListener('popstate', handleWindowPopState);
  }, []);

  const openMediaModal = (media, startIndex = 0) => {
    setModalMedia(media);
    setCurrentMediaIndex(startIndex);
    pushOverlayHistoryState('gallery');
  };

  const closeMediaModal = () => {
    setModalMedia([]);
    setCurrentMediaIndex(0);
    closeModalFromHistory();
  };

  const closeSelectedItemModal = () => {
    setSelectedItem(null);
    setSelectedItemIndex(-1);
    closeModalFromHistory();
  };

  const navigateMedia = (direction) => {
    if (direction === 'next') {
      setCurrentMediaIndex(prev => (prev + 1) % modalMedia.length);
    } else {
      setCurrentMediaIndex(prev => (prev - 1 + modalMedia.length) % modalMedia.length);
    }
  };

  const shareOnWhatsApp = () => {
  if (!selectedItem) return;

  const mainImage = getMainImage(selectedItem);
  const imageUrl = mainImage || '';

  const websiteUrl = 'https://jewellery-catelogue.onrender.com/';

  const message =
    `*${selectedItem.name}*\n\n` +
    `*ID:* ${selectedItem.id}\n` +
    `*Category:* ${selectedItem.category?.main}${selectedItem.category?.sub ? ` - ${selectedItem.category.sub}` : ''}\n` +
    `*Type:* ${selectedItem.type}\n` +
    `*Gender:* ${selectedItem.gender}\n` +
    `*Purity:* ${selectedItem.carat || 'N/A'}\n` +
    `*Weight:* ${selectedItem.weight}g\n` +
    `*Stone Weight:* ${selectedItem.stoneWeight || 'N/A'}g\n` +
    `*Design:* ${selectedItem.isOurDesign === false ? 'Others' : 'In House'}\n\n` +
    (imageUrl ? `📸 Image: ${imageUrl}\n\n` : '') +
    `✨ *More designs available*\n` +
    `👉 ${websiteUrl}`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, '_blank');
};
const enquireOnWhatsApp = () => {
  if (!selectedItem) return;

  const mainImage = getMainImage(selectedItem);
  const imageUrl = mainImage || '';

  const businessNumber = '918088305913'; // country code added
  const websiteUrl = 'https://jewellery-catelogue.onrender.com/';

  const message =
    `👋 *Enquiry for Jewellery*\n\n` +
    `*${selectedItem.name}*\n\n` +
    `*ID:* ${selectedItem.id}\n` +
    `*Category:* ${selectedItem.category?.main}${selectedItem.category?.sub ? ` - ${selectedItem.category.sub}` : ''}\n` +
    `*Type:* ${selectedItem.type}\n` +
    `*Gender:* ${selectedItem.gender}\n` +
    `*Purity:* ${selectedItem.carat || 'N/A'}\n` +
    `*Weight:* ${selectedItem.weight}g\n` +
    `*Stone Weight:* ${selectedItem.stoneWeight || 'N/A'}g\n` +
    `*Design:* ${selectedItem.isOurDesign === false ? 'Others' : 'In House'}\n\n` +
    (imageUrl ? `📸 Image: ${imageUrl}\n\n` : '') +
    `🔗 Catalogue: ${websiteUrl}\n\n` +
    `Please share price and availability.`;

  const whatsappUrl = `https://wa.me/${businessNumber}?text=${encodeURIComponent(message)}`;
  window.open(whatsappUrl, '_blank');
};

const downloadImage = async () => {
  if (!selectedItem) return;

  const mainImage = getMainImage(selectedItem);
  if (!mainImage) {
    alert('No image available for download');
    return;
  }

  try {
    const filename = `${selectedItem.name || 'jewellery'}-${selectedItem.id || 'image'}.jpg`;
    const downloadUrl = `/api/jewellery/download-image/proxy?url=${encodeURIComponent(mainImage)}&filename=${encodeURIComponent(filename)}`;

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('Download failed:', error);
    alert('Failed to download image. Please try again.');
  }
};

  const getGridIcon = () => {
  const iconClass = "w-5 h-5";

  // MOBILE (toggle between list & 2-grid)
  if (isMobile) {
    return gridCols === 1 ? (
      // LIST ICON
      <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M4 6h16M4 12h16M4 18h16"
        />
      </svg>
    ) : (
      // 2 COLUMN GRID ICON
      <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M4 6h7M4 12h7M4 18h7M13 6h7M13 12h7M13 18h7"
        />
      </svg>
    );
  }

  // DESKTOP
  switch (gridCols) {
    case 2:
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M4 6h7M4 12h7M4 18h7M13 6h7M13 12h7M13 18h7"
          />
        </svg>
      );

    case 3:
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <rect x="3" y="3" width="5" height="5" strokeWidth={2} />
          <rect x="10" y="3" width="5" height="5" strokeWidth={2} />
          <rect x="17" y="3" width="5" height="5" strokeWidth={2} />
        </svg>
      );

    case 4:
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <rect x="2" y="2" width="4" height="4" strokeWidth={2} />
          <rect x="8" y="2" width="4" height="4" strokeWidth={2} />
          <rect x="14" y="2" width="4" height="4" strokeWidth={2} />
          <rect x="20" y="2" width="4" height="4" strokeWidth={2} />
        </svg>
      );

    case 6:
      return (
        <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {[1,5,9,13,17,21].map((x) => (
            <rect key={x} x={x} y="2" width="3" height="3" strokeWidth={2} />
          ))}
        </svg>
      );

    default:
      return null;
  }
};


  const toggleCategory = (cat) => {
    setSelectedCategory(prev =>
      prev.length === 1 && prev[0] === cat ? [] : [cat]
    );
    setSelectedSubCategory('');
    setSubCategories([]);
};

  return (
    <div style={{ backgroundColor: '#fff8e6' }} className="min-h-screen">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap');
        .brand-font { font-family: 'Playfair Display', serif; }

        .smooth-transition { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .hover-lift:hover { transform: translateY(-4px); }
        .hover-scale:hover { transform: scale(1.02); }

        .glass-effect {
          backdrop-filter: blur(12px);
          background: rgba(255, 255, 255, 0.95);
        }

        .gradient-gold {
          background: linear-gradient(135deg, #efb20c 0%, #fae382 100%);
        }

        .gradient-maroon {
          background: linear-gradient(135deg, #7f1a2b 0%, #a52438 100%);
        }

        .shadow-soft {
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        }

        .shadow-hover {
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }

        .overlay-button {
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.22);
          backdrop-filter: blur(12px);
        }

        .overlay-button:hover {
          background: rgba(255, 255, 255, 0.22);
        }

        .modal-thumb {
          border: 2px solid transparent;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .modal-thumb:hover {
          border-color: rgba(239, 178, 12, 0.9);
          transform: scale(1.05);
        }

        .lightbox-counter {
          background: rgba(0, 0, 0, 0.4);
          border-radius: 9999px;
          padding: 0.65rem 1rem;
        }

        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          opacity: 1;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .fade-in {
          animation: fadeIn 0.4s ease-out;
        }
      `}</style>

      <div className="sticky top-0 left-0 w-full z-[90] shadow-xl p-4 bg-[#f9faf7] text-[#2e2e2e]">

        <div className="flex items-center gap-4 justify-center sm:justify-start max-w-7xl mx-auto">
          <div className="relative">
            <img
              src="https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/desings/logo.png"
              alt="Logo"
              loading="lazy"
              className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded-full border-4 border-white shadow-2xl smooth-transition hover-scale"
            />
          </div>
          <div className="text-center sm:text-left">
            <h1
  style={{ color: '#2e2e2e' }}
  className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-black tracking-wide brand-font drop-shadow-sm"
>
  VIMALESHWARA JEWELLERS
</h1>

            <p style={{ color: '#7f1a2b' }} className="text-xs sm:text-sm font-semibold tracking-wider">Premium Jewellery Collection</p>
          </div>
        </div>
      </div>
      
      {/* ================= STICKY HEADER ================= */}
<div
  className="glass-effect sticky top-[72px] sm:top-[96px] left-0 w-full z-[85] shadow-lg p-3 border-b"
  style={{ borderColor: "#efb20c" }}
>
  <div className="w-full max-w-7xl mx-auto relative">

    {/* ================= CATEGORY SLIDER ================= */}
<div className="category-scroll overflow-x-auto no-scrollbar sm:no-scrollbar mb-3 pb-2">
  <div className="flex gap-4 px-1 sm:justify-center min-w-max pb-2">
    {categories.map((cat) => {
      const imageSrc =
        CATEGORY_IMAGES[cat] ||
        "https://vimaleshwara-gold-images.s3.ap-south-1.amazonaws.com/categories/default.jpg";

      const isActive =
        selectedCategory.length === 1 && selectedCategory[0] === cat;

      return (
        <button
          key={cat}
          onClick={() => toggleCategory(cat)}
          className="flex flex-col items-center min-w-[70px] focus:outline-none"
        >
          <div
            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden transition-all duration-200
              ${
                isActive
                  ? "border-4 border-amber-500 shadow-lg scale-105"
                  : "border-2 border-gray-300"
              }`}
          >
            <img
              src={imageSrc}
              alt={cat}
              loading="lazy"
              className="w-full h-full object-cover bg-gray-100"
            />
          </div>

          <span
            className={`mt-1.5 text-xs sm:text-sm font-semibold transition-colors
              ${isActive ? "text-amber-600" : "text-gray-700"}`}
          >
            {cat}
          </span>
        </button>
      );
    })}
  </div>
</div>



    {/* ================= CONTROL STRIP ================= */}
    <div className="flex items-center justify-center gap-2 mb-2 border rounded-xl px-3 py-2 bg-white shadow-sm">

      {/* ================= FILTER ================= */}
      <div className="relative">
        <button
          onClick={() => {
            setShowFilterPanel(!showFilterPanel);
            setShowSortPanel(false);
            setShowSearch(false);
          }}
          className="px-4 py-1.5 rounded-full border text-sm border-[#7f1a2b] text-[#7f1a2b]"
        >
          Filter
        </button>

        {showFilterPanel && (
  <div
    className="
      fixed sm:absolute
      top-16 sm:top-full
      left-1/2 -translate-x-1/2
      sm:left-0 sm:translate-x-0
      w-[92vw] sm:w-96
      bg-white border border-gray-300
      rounded-xl shadow-lg
      z-[90]
    "
  >
    {/* SCROLL CONTAINER */}
    <div
      className="
        max-h-[75vh] sm:max-h-[70vh]
        overflow-y-auto
        p-4
        pb-28
      "
    >

      {/* HEADER ROW */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-gray-700">
          Filters
        </span>

        {/* CLOSE BUTTON */}
        <button
          onClick={() => setShowFilterPanel(false)}
          className="
            w-7 h-7
            flex items-center justify-center
            rounded-full
            border border-gray-300
            text-gray-600
            hover:border-gray-400
            hover:text-gray-800
            smooth-transition
          "
          aria-label="Close filters"
        >
          ✕
        </button>
      </div>

      {/* CLEAR FILTER */}
      <button
        onClick={clearAllFilters}
        className="
          w-full mb-4 py-2 text-sm
          border border-gray-300
          rounded-lg text-gray-600
          hover:border-gray-400
          smooth-transition
        "
      >
        Clear Filters
      </button>

      <div className="space-y-4">

        {/* SUB CATEGORY */}
        {selectedCategory.length > 0 && <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Sub-Category
          </label>
          <select
            value={selectedSubCategory}
            onChange={(e) => setSelectedSubCategory(e.target.value)}
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
          >
            <option value="">All Sub-Categories</option>
            {getFilteredSubcatagories().map((sub) => (
              <option key={sub}>{sub}</option>
            ))}
          </select>
        </div>}

        {/* OCCASION */}
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Occasion
          </label>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
          >
            {types.map((t) => (
              <option key={t} value={t === "All" ? "" : t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* GENDER */}
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Gender
          </label>
          <select
            value={selectedGender}
            onChange={(e) => setSelectedGender(e.target.value)}
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
          >
            {genders.map((g) => (
              <option key={g} value={g === "All" ? "" : g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        {/* METAL */}
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Metal
          </label>
          <select
            value={metalFilter}
            onChange={(e) => setMetalFilter(e.target.value)}
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
          >
            {metals.map((m) => (
              <option key={m} value={m === "All" ? "" : m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* DESIGN OWNERSHIP */}
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Design Ownership
          </label>
          <select
            value={designFilter}
            onChange={(e) => setDesignFilter(e.target.value)}
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
          >
            <option value="">All</option>
            <option value="our">In House</option>
            <option value="Others">Others</option>
          </select>
        </div>

        {/* WEIGHT RANGE */}
        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700">
            Weight (grams)
          </label>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min="0"
              max={weightMax - 1}
              value={weightMin}
              onChange={(e) =>
                setWeightMin(Math.max(0, Math.min(Number(e.target.value), weightMax - 1)))
              }
              className="p-2 text-sm border border-gray-300 rounded-lg text-center"
              placeholder="Min"
            />

            <input
              type="number"
              min={weightMin + 1}
              max="200"
              value={weightMax}
              onChange={(e) =>
                setWeightMax(Math.max(weightMin + 1, Math.min(200, Number(e.target.value))))
              }
              className="p-2 text-sm border border-gray-300 rounded-lg text-center"
              placeholder="Max"
            />
          </div>

          <p className="mt-2 text-xs text-center text-gray-500">
            {weightMin}g – {weightMax}g
          </p>
        </div>

        {/* SEARCH BY ID */}
        <div>
          <label className="block text-sm font-semibold mb-1 text-gray-700">
            Search by ID
          </label>
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Exact ID"
            className="w-full p-2.5 text-sm border border-gray-300 rounded-lg"
          />
        </div>

      </div>
    </div>
  </div>
)}




      </div>

      {/* ================= SORT ================= */}
      <div className="relative">
        <button
          onClick={() => {
            setShowSortPanel(!showSortPanel);
            setShowFilterPanel(false);
            setShowSearch(false);
          }}
          className="px-4 py-1.5 rounded-full border text-sm border-amber-500 text-amber-600"
        >
          Sort
        </button>

       {showSortPanel && (
  <div
    className="
      absolute top-full mt-2
      left-1/2 -translate-x-1/2
      sm:left-auto sm:right-0 sm:translate-x-0
      w-[90vw] sm:w-80
      bg-white border border-gray-300
      rounded-xl shadow-lg
      p-4 z-[90]
    "
  >
    <div className="space-y-4">

      {/* ACTIVE SORT INFO */}
      <p className="text-center text-sm font-semibold text-gray-700">
        {getActiveSortDescription()}
      </p>

      {/* SORT BY DATE */}
      <div>
        <p className="text-sm font-semibold mb-2 text-gray-700">
          Sort by Date
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setSortByDate('newest');
              setSortField('');
            }}
            className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
              ${
                sortByDate === 'newest'
                  ? 'border-amber-500 text-amber-600 font-semibold'
                  : 'border-gray-300 text-gray-600 hover:border-gray-400'
              }
            `}
          >
            Newest
          </button>

          <button
            onClick={() => {
              setSortByDate('oldest');
              setSortField('');
            }}
            className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
              ${
                sortByDate === 'oldest'
                  ? 'border-amber-500 text-amber-600 font-semibold'
                  : 'border-gray-300 text-gray-600 hover:border-gray-400'
              }
            `}
          >
            Oldest
          </button>
        </div>
      </div>

      {/* SORT BY WEIGHT */}
      <div>
        <p className="text-sm font-semibold mb-2 text-gray-700">
          Sort by Weight
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setSortField('weight');
              setSortOrder('desc');
              setSortByDate('');
            }}
            className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
              ${
                sortField === 'weight' && sortOrder === 'desc'
                  ? 'border-amber-500 text-amber-600 font-semibold'
                  : 'border-gray-300 text-gray-600 hover:border-gray-400'
              }
            `}
          >
            High → Low
          </button>

          <button
            onClick={() => {
              setSortField('weight');
              setSortOrder('asc');
              setSortByDate('');
            }}
            className={`flex-1 text-sm px-3 py-2 rounded-lg border smooth-transition
              ${
                sortField === 'weight' && sortOrder === 'asc'
                  ? 'border-amber-500 text-amber-600 font-semibold'
                  : 'border-gray-300 text-gray-600 hover:border-gray-400'
              }
            `}
          >
            Low → High
          </button>
        </div>
      </div>

      {/* RESET */}
      <button
        onClick={clearAllSorts}
        className="
          w-full text-sm py-2 rounded-lg
          border border-gray-300
          text-gray-600
          hover:border-gray-400
          smooth-transition
        "
      >
        Reset Sort
      </button>

    </div>
  </div>
)}

      </div>

      {/* SEARCH */}
      <button
        onClick={() => {
          setShowSearch(!showSearch);
          setShowFilterPanel(false);
          setShowSortPanel(false);
        }}
        className="px-3 py-1.5 rounded-full border text-sm"
      >
        🔍
      </button>

      {/* GRID */}
<button
  onClick={cycleGrid}
  className="
    flex items-center justify-center
    px-3 py-2
    rounded-full
    bg-white
    border border-amber-500
    text-amber-600
    text-sm
    hover:border-amber-600
    smooth-transition
    transition-transform duration-200
    active:rotate-90 active:scale-95
  "
>
  {getGridIcon()}
</button>


    </div>

    {/* ================= SEARCH DROPDOWN (OLD STYLE) ================= */}
    {showSearch && (
      <div className="absolute left-0 right-0 top-full mt-3 z-[90] fade-in">
        <div className="w-full max-w-3xl mx-auto px-3">
          <div className="relative bg-white rounded-2xl shadow-xl border">
            <input
              type="text"
              placeholder="Search jewellery by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-12 py-3 border-0 rounded-2xl focus:outline-none"
            />
            <span className="absolute left-4 top-1/2 -translate-y-1/2">🔍</span>
          </div>
        </div>
      </div>
    )}
  </div>
</div>

{/* ================= BACKDROP ================= */}
{(showFilterPanel || showSortPanel || showSearch) && (
  <div
    className="fixed inset-0 z-[70] bg-black/20"
    onClick={() => {
      setShowFilterPanel(false);
      setShowSortPanel(false);
      setShowSearch(false);
    }}
  />
)}






      <div className="pt-4">

        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="text-center fade-in">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-t-transparent mx-auto mb-4" style={{ borderColor: '#efb20c', borderTopColor: 'transparent' }}></div>
              <p className="text-lg font-semibold" style={{ color: '#7f1a2b' }}>Loading jewellery...</p>
            </div>
          </div>
        )}

        


        <div className={`gap-4 sm:gap-5 lg:gap-6 px-4 sm:px-6 pb-8 max-w-7xl mx-auto ${getGridClasses()}`}>
          {!loading && jewellery.length === 0 ? (
            <div className="col-span-full text-center py-20 fade-in">
              <div className="text-6xl sm:text-8xl mb-6">💎</div>
              <p className="text-xl sm:text-2xl font-bold text-gray-600 mb-2">No jewellery items found.</p>
              <button
                onClick={clearAllFilters}
                className="gradient-gold mt-6 px-8 py-3.5 text-white font-bold rounded-xl hover:shadow-lg smooth-transition hover-lift"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            jewellery.map((item, index) => {
              const mainImage = getMainImage(item);
              const textSizes = getTextSizeClasses();

              return (
  <div
    key={item._id}
    onClick={() => handleItemClick(item, index)}
    className="
      bg-white
      p-2.5 sm:p-3
      smooth-transition
      cursor-pointer
      group
    "
  >
    {mainImage && (
  <div className="relative mb-3">
    {/* Fixed-size image container with proper aspect ratio */}
    <div className="w-full aspect-square overflow-hidden rounded-lg bg-gradient-to-br from-gray-100 via-gray-50 to-gray-100 flex items-center justify-center shadow-sm">
      <img
        src={mainImage}
        alt={item.name}
        loading="eager"
        className="w-full h-full object-contain smooth-transition group-hover:scale-105"
      />
    </div>

    {/* Design ownership label */}
    <span
      className="absolute bottom-2 left-2 text-xs font-semibold tracking-wide text-white rounded"
      style={{
        background: item.isOurDesign === false
          ? "rgba(127, 26, 43, 0.85)"   // maroon for Others
          : "rgba(0, 0, 0, 0.6)",      // black for In House
        padding: "4px 8px",
      }}
    >
      {item.isOurDesign === false ? "Others" : "In House"}
    </span>
  </div>
)}




                  <div className="space-y-1.5">
                    <h2 className={`font-bold truncate ${textSizes.title}`} style={{ color: '#2e2e2e' }}>
                      {item.name}
                    </h2>
                    <div className={`flex items-center justify-between text-gray-600 ${textSizes.details}`}>
                      <span className="font-bold" style={{ color: '#efb20c' }}>{item.weight}g</span>
                      <span className="font-semibold truncate ml-1">{item.category?.main}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {isDataFetched && totalItems > 0 && (
  <div className="px-4 sm:px-6 mb-4 fade-in">
    <div className="flex flex-col sm:flex-row justify-between items-center gap-2 text-xs sm:text-sm text-gray-600 max-w-7xl mx-auto">
      <span className="font-medium">
        {jewellery.length} of {totalItems} items
      </span>
      
      {totalPages > 1 && (
        <span className="font-medium">
          Page {currentPage} / {totalPages}
        </span>
      )}
    </div>
  </div>
)}
        {isDataFetched && totalPages > 1 && jewellery.length > 0 && (
          <div className="px-4 sm:px-6 pb-8 mt-6 max-w-7xl mx-auto">
            <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold smooth-transition ${
                      currentPage === 1 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-[#7f1a2b] text-white hover:bg-[#a52438]'
                    }`}
                  >
                    ← Prev
                  </button>

                  <div className="flex items-center gap-1">
                    {getPaginationRange().map((page, index) => (
                      page === 'left-ellipsis' || page === 'right-ellipsis' ? (
                        <span key={`${page}-${index}`} className="text-gray-500 px-1">...</span>
                      ) : (
                        <button
                          key={page}
                          onClick={() => goToPage(page)}
                          className={`w-9 h-9 rounded-lg text-sm font-semibold smooth-transition ${
                            page === currentPage ? 'text-white shadow-sm' : 'bg-white text-gray-700 border border-gray-300 hover:border-[#efb20c]'
                          }`}
                          style={page === currentPage ? { backgroundColor: '#efb20c' } : {}}
                        >
                          {page}
                        </button>
                      )
                    ))}
                  </div>

                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold smooth-transition ${
                      currentPage === totalPages ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-[#7f1a2b] text-white hover:bg-[#a52438]'
                    }`}
                  >
                    Next →
                  </button>
            </div>
          </div>
        )}
      </div>

      {/* --- 1. MAIN PRODUCT DETAIL MODAL --- */}
{selectedItem && (
  <div
    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[95] flex items-center justify-center p-4 fade-in"
    onClick={closeSelectedItemModal}
    onTouchStart={onTouchStart}
    onTouchMove={onTouchMove}
    onTouchEnd={onTouchEnd}
    style={{ overscrollBehavior: 'none' }}
  >
    <div
      className="bg-white rounded-2xl max-w-6xl w-full max-h-[88vh] overflow-hidden shadow-[0_12px_35px_rgba(0,0,0,0.22)] flex flex-col relative"
      onClick={(e) => e.stopPropagation()}
    >

      {/* ================= HEADER ================= */}
      <div className="bg-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigateToItem('prev')}
            className="px-2 py-1 rounded hover:bg-gray-100 transition"
          >
            ◀
          </button>

          <h2 className="text-base font-semibold truncate max-w-md text-[#2e2e2e]">
            {selectedItem.name}
          </h2>

          <button
            onClick={() => navigateToItem('next')}
            className="px-2 py-1 rounded hover:bg-gray-100 transition"
          >
            ▶
          </button>
        </div>

        <button
          onClick={closeSelectedItemModal}
          className="px-2 py-1 rounded hover:bg-gray-100 transition text-gray-800 font-bold"
        >
          ✕
        </button>
      </div>

      {/* ================= BODY ================= */}
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">

        {/* ========== LEFT : IMAGE ========== */}
        <div className="lg:w-3/5 bg-gray-50 px-4 py-6 flex flex-col items-center justify-center">
          {(() => {
            const itemMedia = getItemMedia(selectedItem);
            const mainImage = getMainImage(selectedItem);
            if (!mainImage) return null;

            return (
              <>
                <div className="relative group w-full flex justify-center items-center flex-1">
                  <img
                    src={mainImage}
                    alt={selectedItem.name}
                    onClick={() => openMediaModal(itemMedia, 0)}
                    className="max-h-[350px] w-auto object-contain rounded-xl bg-white shadow-sm cursor-zoom-in hover:opacity-95 transition-all duration-300"
                  />

                  <div className="absolute bottom-4 bg-black/70 text-white text-xs px-3 py-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                    Tap to expand 🔍
                  </div>
                </div>

                {/* THUMBNAILS */}
                {itemMedia.length > 1 && (
                  <div className="mt-6 flex gap-3 flex-wrap justify-center">
                    {itemMedia.slice(1, 6).map((media, index) => (
                      <div
                        key={index}
                        onClick={() => openMediaModal(itemMedia, index + 1)}
                        className="w-14 h-14 rounded-lg overflow-hidden cursor-pointer hover:scale-105 transition-all shadow-sm bg-white"
                      >
                        {media.type === 'image' ? (
                          <img
                            src={media.src}
                            alt="thumbnail"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-black text-white text-xs">
                            ▶
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
        </div>

        {/* ========== RIGHT : DETAILS ========== */}
        <div className="lg:w-2/5 px-6 py-6 overflow-y-auto bg-[#fff8e6] flex flex-col">

          <div className="bg-white rounded-xl px-4 py-4 shadow-sm">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2">
                <div className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">
                  Product ID
                </div>
                <div className="text-lg font-bold text-[#7f1a2b]">
                  {selectedItem.id}
                </div>
              </div>

              {[
                ['Category', `${selectedItem.category?.main}${selectedItem.category?.sub ? ` - ${selectedItem.category.sub}` : ''}`],
                ['Type', selectedItem.type],
                ['Gender', selectedItem.gender],
                ['Purity', selectedItem.carat || 'N/A'],
                ['Weight', `${selectedItem.weight}g`],
                ['Stone Weight', `${selectedItem.stoneWeight || 'N/A'}g`],
                ['Design', selectedItem.isOurDesign === false ? 'Others' : 'In House'],
              ].map(([label, value], i) => (
                <div key={i}>
                  <div className="text-[10px] uppercase tracking-wide text-gray-500 font-semibold">
                    {label}
                  </div>
                  <div className="text-sm font-bold text-[#7f1a2b] mt-0.5">
                    {value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ===== MOBILE ACTIONS (NO FOOTER) ===== */}
          <div className="mt-6 flex gap-3 lg:hidden">
            <button
              onClick={downloadImage}
              className="flex-1 px-4 py-3 rounded-xl text-white font-semibold flex items-center justify-center gap-2 active:scale-95"
              style={{ backgroundColor: '#efb20c' }}
            >
              ⬇️ Download
            </button>

            <button
              onClick={enquireOnWhatsApp}
              className="flex-1 px-4 py-3 rounded-xl text-white font-semibold flex items-center justify-center gap-2 active:scale-95"
              style={{ backgroundColor: '#7f1a2b' }}
            >
              💬 Enquire
            </button>

            <button
              onClick={shareOnWhatsApp}
              className="flex-1 px-4 py-3 rounded-xl text-white font-semibold flex items-center justify-center gap-2 active:scale-95"
              style={{ backgroundColor: '#7f1a2b' }}
            >
              🔗 Share
            </button>
          </div>
        </div>
      </div>

      {/* ================= DESKTOP FOOTER ONLY ================= */}
      <div className="hidden lg:flex bg-white px-4 py-3 justify-end gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.08)]">
        <button
          onClick={downloadImage}
          className="px-6 py-2.5 rounded-xl text-white font-semibold flex items-center gap-2 active:scale-95"
          style={{ backgroundColor: '#efb20c' }}
        >
          ⬇️ Download
        </button>

        <button
          onClick={enquireOnWhatsApp}
          className="px-6 py-2.5 rounded-xl text-white font-semibold flex items-center gap-2 active:scale-95"
          style={{ backgroundColor: '#7f1a2b' }}
        >
          💬 Enquire
        </button>

        <button
          onClick={shareOnWhatsApp}
          className="px-6 py-2.5 rounded-xl text-white font-semibold flex items-center gap-2 active:scale-95"
          style={{ backgroundColor: '#7f1a2b' }}
        >
          🔗 Share
        </button>
      </div>

    </div>
  </div>
)}


{/* LIGHTBOX MEDIA VIEWER – BORDERLESS */}
{modalMedia.length > 0 && (
  <div
    className="fixed inset-0 bg-black/95 z-[999] flex items-center justify-center backdrop-blur-md animate-fade-in"
    onClick={closeMediaModal}
    style={{ overscrollBehavior: 'none' }}
  >
    <div
      className="relative w-full h-full flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >

      {/* CLOSE */}
      <button
        onClick={closeMediaModal}
        className="absolute top-6 right-6 z-50 text-white bg-white/10 hover:bg-white/20 rounded-full p-3 backdrop-blur-sm transition-all hover:scale-110"
      >
        ✕
      </button>

      {/* NAVIGATION */}
      {modalMedia.length > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); navigateMedia('prev'); }}
            className="absolute left-6 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/20 rounded-full p-4 transition hover:scale-110"
          >
            ◀
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); navigateMedia('next'); }}
            className="absolute right-6 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/20 rounded-full p-4 transition hover:scale-110"
          >
            ▶
          </button>
        </>
      )}

      {/* MEDIA */}
      <div className="w-full h-full flex items-center justify-center">
        {modalMedia[currentMediaIndex].type === 'image' ? (
          <img
            src={modalMedia[currentMediaIndex].src}
            alt=""
            className="max-w-full max-h-[85vh] object-contain"
          />
        ) : (
          <video
            src={modalMedia[currentMediaIndex].src}
            controls
            autoPlay
            className="max-w-full max-h-[85vh] object-contain"
          />
        )}
      </div>

      {/* COUNTER */}
      {modalMedia.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/10 text-white px-6 py-2 rounded-full text-sm">
          {currentMediaIndex + 1} / {modalMedia.length}
        </div>
      )}
    </div>
  </div>
)}

    </div>
  );
}

export default UserCatalogue;