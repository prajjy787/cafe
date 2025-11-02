import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useCart } from '../context/CartContext';
import './MenuPage.css';

const MenuPage = () => {
  const { addToCart } = useCart();
  const [menuItems, setMenuItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [addingItem, setAddingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const q = query(collection(db, 'menuItems'), orderBy('name'));
        const snapshot = await getDocs(q);
        const items = snapshot.docs.map(doc => ({ 
          id: doc.id, 
          ...doc.data(),
          featured: doc.data().featured || false,
          available: doc.data().available !== false,
          prepTime: doc.data().prepTime || '15-20'
        }));
        setMenuItems(items);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching menu:', error);
        setLoading(false);
      }
    };

    fetchMenu();
  }, []);

  const categories = [
    { id: 'all', name: 'All Items', icon: '🍽️', color: '#6366f1' },
    { id: 'burger', name: 'Burgers', icon: '🍔', color: '#f97316' },
    { id: 'pizza', name: 'Pizza', icon: '🍕', color: '#dc2626' },
    { id: 'drink', name: 'Drinks', icon: '🥤', color: '#3b82f6' },
    { id: 'fries', name: 'Fries', icon: '🍟', color: '#eab308' },
    { id: 'dessert', name: 'Desserts', icon: '🍰', color: '#a855f7' },
    { id: 'special', name: 'Special', icon: '⭐', color: '#f59e0b' }
  ];

  // Filter and sort items
  const filteredItems = menuItems
    .filter(item => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           item.description.toLowerCase().includes(searchTerm.toLowerCase());
      const isAvailable = item.available !== false;
      return matchesCategory && matchesSearch && isAvailable;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'featured':
          return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const handleAddToCart = async (item) => {
    if (!item.available) {
      alert('This item is currently unavailable');
      return;
    }

    setAddingItem(item.id);
    addToCart(item);
    
    // Show success feedback
    setTimeout(() => {
      setAddingItem(null);
    }, 1000);
  };

  const getCategoryColor = (categoryId) => {
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.color : '#6366f1';
  };

  // if (loading) {
  //   return (
  //     <div className="menu-loading">
  //       <div className="loading-container">
  //         <div className="loading-spinner"></div>
  //         <p>Loading delicious menu...</p>
  //       </div>
  //     </div>
  //   );
  // }

  return (
    <div className="menu-page">
      {/* Hero Section */}
      <div className="menu-hero">
        <div className="hero-background"></div>
        <div className="hero-content">
          <h1 className="menu-page-title">
            <span className="title-gradient">Savor the Flavor</span>
          </h1>
          <p className="menu-subtitle">Handcrafted with passion, served with love</p>
          <div className="hero-stats">
             {/* Sort Options */}
          <div className="sort-section">
            <select 
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Sort by Name</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="featured">Featured First</option>
            </select>
          </div>
            {/* <div className="stat">
              <span className="stat-number">{menuItems.filter(item => item.available !== false).length}</span>
              <span className="stat-label">Menu Items</span>
            </div> */}
            {/* <div className="stat">
              <span className="stat-number">{menuItems.filter(item => item.featured).length}</span>
              <span className="stat-label">Featured</span>
            </div> */}
            {/* <div className="stat">
              <span className="stat-number">{categories.length}</span>
              <span className="stat-label">Categories</span>
            </div> */}
          </div>
        </div>
        <div className="hero-decoration">
          <div className="floating-food floating-burger">🍔</div>
          <div className="floating-food floating-pizza">🍕</div>
          <div className="floating-food floating-fries">🍟</div>
          <div className="floating-food floating-drink">🥤</div>
          {/* <div className="floating-food floating-icecream">🍦</div> */}
        </div>
      </div>

      {/* Controls Section */}
      <div className="menu-controls">
        <div className="controls-container">
          {/* Search Bar */}
          <div className="search-section">
            <div className="search-box">
              <input
                type="text"
                placeholder="Search menu items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <span className="search-icon">🔍</span>
            </div>
          </div>


          {/* Category Filters */}
          <div className="category-section">
            <div className="category-filters">
              {categories.map(category => (
                <button
                  key={category.id}
                  className={`category-btn ${selectedCategory === category.id ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(category.id)}
                  style={{
                    '--category-color': category.color
                  }}
                >
                  <span className="category-icon">{category.icon}</span>
                  <span className="category-name">{category.name}</span>
                </button>
              ))}
            </div>
          </div>

         
        </div>
      </div>

      {/* Menu Grid */}
      <div className="menu-grid-container">
        {filteredItems.length > 0 && (
          <div className="results-info">
            <p>
              Showing {filteredItems.length} item{filteredItems.length !== 1 ? 's' : ''}
              {selectedCategory !== 'all' && ` in ${categories.find(cat => cat.id === selectedCategory)?.name}`}
              {searchTerm && ` for "${searchTerm}"`}
            </p>
          </div>
        )}

        <div className="menu-grid">
          {filteredItems.map(item => (
            <div key={item.id} className="menu-card">
              <div className="card-image-container">
                <img src={item.image} alt={item.name} className="menu-card-image" />
                
                {/* Badges */}
                <div className="card-badges">
                  {item.featured && (
                    <span className="badge featured-badge">
                      ⭐ Featured
                    </span>
                  )}
                  {!item.available && (
                    <span className="badge unavailable-badge">
                      🔴 Unavailable
                    </span>
                  )}
                  <span 
                    className="badge category-badge"
                    style={{ backgroundColor: getCategoryColor(item.category) + '20', color: getCategoryColor(item.category) }}
                  >
                    {categories.find(cat => cat.id === item.category)?.icon} {item.category}
                  </span>
                </div>

                {/* Overlay with Add to Cart */}
                <div className="card-overlay">
                  <div className="overlay-content">
                    <button 
                      className={`add-to-cart-btn ${addingItem === item.id ? 'adding' : ''} ${!item.available ? 'disabled' : ''}`}
                      onClick={() => handleAddToCart(item)}
                      disabled={addingItem === item.id || !item.available}
                    >
                      {addingItem === item.id ? (
                        <div className="loading-dots">
                          <span></span>
                          <span></span>
                          <span></span>
                        </div>
                      ) : !item.available ? (
                        'Unavailable'
                      ) : (
                        <>
                          <span className="cart-icon">🛒</span>
                          Add to Cart
                        </>
                      )}
                    </button>
                    
                    {item.prepTime && (
                      <div className="prep-time-info">
                        <span className="prep-icon">⏱️</span>
                        <span>{item.prepTime}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="menu-card-content">
                <div className="card-header">
                  <h3 className="item-name">{item.name}</h3>
                  <div className="price-section">
                    <span className="menu-price">${item.price}</span>
                    {item.featured && <span className="featured-indicator">⭐</span>}
                  </div>
                </div>
                <p className="menu-description">{item.description}</p>
                
                <div className="card-footer">
                  <div className="item-meta">
                    <span 
                      className="category-tag"
                      style={{ 
                        backgroundColor: getCategoryColor(item.category) + '20',
                        color: getCategoryColor(item.category)
                      }}
                    >
                      {item.category}
                    </span>
                    {item.prepTime && (
                      <span className="prep-time-tag">
                        ⏱️ {item.prepTime}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {filteredItems.length === 0 && (
          <div className="empty-menu">
            <div className="empty-icon">🍽️</div>
            <h3>No items found</h3>
            <p>
              {searchTerm 
                ? `No menu items found for "${searchTerm}"`
                : selectedCategory !== 'all'
                ? `No items found in ${categories.find(cat => cat.id === selectedCategory)?.name} category`
                : 'No menu items available'
              }
            </p>
            {(searchTerm || selectedCategory !== 'all') && (
              <button 
                className="clear-filters-btn"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('all');
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quick Cart Summary */}
      {filteredItems.length > 0 && (
        <div className="quick-actions">
          <div className="quick-actions-container">
            <p>Found something you like? Add items to cart and proceed to checkout!</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MenuPage;