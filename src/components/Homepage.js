import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import './Homepage.css';

const Homepage = () => {
  const navigate = useNavigate();
  const [specialDish, setSpecialDish] = useState(null);
  const [featuredItems, setFeaturedItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPopup, setShowPopup] = useState(true);
  const [currentPopupIndex, setCurrentPopupIndex] = useState(0);
  const [isPopupTransitioning, setIsPopupTransitioning] = useState(false);

  // Popup data
  const popupItems = [
    { 
      name: 'Burger',
      image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&h=500&fit=crop', 
      color: '#FF6B35',
      gradient: 'linear-gradient(135deg, #FF6B35 0%, #FF8E53 100%)'
    },
    { 
      name: 'Drinks', 
      image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=500&h=500&fit=crop', 
      color: '#4ECDC4',
      gradient: 'linear-gradient(135deg, #4ECDC4 0%, #6EDBD6 100%)'
    },
    { 
      name: 'Fries', 
      image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&h=500&fit=crop', 
      color: '#FFE66D',
      gradient: 'linear-gradient(135deg, #FFE66D 0%, #FFF3B8 100%)'
    },
    { 
      name: 'Desserts', 
      image: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=500&h=500&fit=crop', 
      color: '#95E1D3',
      gradient: 'linear-gradient(135deg, #95E1D3 0%, #B4F0E4 100%)'
    },
  ];

  // Popup auto-slide effect
  useEffect(() => {
    if (!showPopup) return;
    
    const interval = setInterval(() => {
      setIsPopupTransitioning(true);
      setTimeout(() => {
        setCurrentPopupIndex((prevIndex) => (prevIndex + 1) % popupItems.length);
        setIsPopupTransitioning(false);
      }, 500);
    }, 4000);

    return () => clearInterval(interval);
  }, [showPopup, popupItems.length]);

  const handlePopupIndicatorClick = (index) => {
    setIsPopupTransitioning(true);
    setTimeout(() => {
      setCurrentPopupIndex(index);
      setIsPopupTransitioning(false);
    }, 500);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);

        // Fetch special dishes
        const specialSnapshot = await getDocs(collection(db, 'specialDishes'));
        if (!specialSnapshot.empty) {
          const dishes = specialSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setSpecialDish(dishes[0]);
        }

        // Fetch featured menu items
        const featuredQuery = query(collection(db, 'menuItems'), where('featured', '==', true));
        const featuredSnapshot = await getDocs(featuredQuery);

        if (!featuredSnapshot.empty) {
          const items = featuredSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setFeaturedItems(items.slice(0, 3));
        } else {
          // fallback to regular menu items
          const menuSnapshot = await getDocs(collection(db, 'menuItems'));
          if (!menuSnapshot.empty) {
            const items = menuSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setFeaturedItems(items.slice(0, 3));
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const renderPopup = () => {
    if (!showPopup) return null;

    return (
      <div className="popup-overlay">
        <div className="popup-content">
          <button className="close-btn" onClick={() => setShowPopup(false)}>
            <span>✕</span>
          </button>
          
          <div className="popup-header">
            <h2 className="popup-title">Welcome to BurgerRoad</h2>
            <p className="popup-subtitle">Discover our delicious {popupItems[currentPopupIndex].name}</p>
          </div>

          <div className="popup-image-container">
            <div 
              className="image-background"
              style={{ background: popupItems[currentPopupIndex].gradient }}
            ></div>
            <img 
              src={popupItems[currentPopupIndex].image} 
              alt={popupItems[currentPopupIndex].name}
              className={`popup-image ${isPopupTransitioning ? 'fade-out' : 'fade-in'}`}
            />
            <div className="image-indicators">
              {popupItems.map((item, index) => (
                <button
                  key={index}
                  className={`indicator ${index === currentPopupIndex ? 'active' : ''}`}
                  style={{ backgroundColor: item.color }}
                  onClick={() => handlePopupIndicatorClick(index)}
                  aria-label={`Show ${item.name}`}
                />
              ))}
            </div>
          </div>

          <div className="popup-footer">
            <button className="cta-button" onClick={() => setShowPopup(false)}>
              Explore Menu
            </button>
            <p className="popup-description">
              Fresh ingredients, amazing flavors, unforgettable experiences
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="homepage">
      {renderPopup()}

      {/* Floating elements */}
      <div className="floating-elements">
        <div className="floating-element el-1"></div>
        <div className="floating-element el-2"></div>
        <div className="floating-element el-3"></div>
      </div>

      <div className="homepage-container">
        {/* Hero Section */}
        <div className="hero-section">
          <h1 className="hero-title">
            Taste the <span className="gradient-text">Difference</span>
          </h1>
          <p className="hero-subtitle">Crafted with passion, served with love</p>
        </div>

        {/* Main Content Grid */}
        <div className="content-grid">
          {/* Special Dish Section */}
          <div className="special-dish-section">
            <div className="section-header">
              <h2 className="section-title">Today's Special</h2>
              <div className="section-badge">🔥 Hot Pick</div>
            </div>

            <div className="special-dish-card">
              <div className="special-dish-image-container">
                {specialDish ? (
                  <>
                    <img src={specialDish.image} alt={specialDish.name} className="special-dish-image" />
                    <div className="image-overlay"></div>
                    <div className="special-badge">⭐ Today's Special</div>
                  </>
                ) : (
                  <div className="placeholder-image">
                    <div className="placeholder-icon">🍽️</div>
                    <p>Special Dish Coming Soon</p>
                  </div>
                )}
              </div>

              {specialDish && (
                <div className="special-dish-content">
                  <div className="dish-header">
                    <h3 className="dish-name">{specialDish.name}</h3>
                    <span className="price-tag">${specialDish.price}</span>
                  </div>
                  <p className="dish-description">{specialDish.description}</p>
                  <div className="dish-meta">
                    <span className="meta-item">⭐ Chef's Choice</span>
                    <span className="meta-item">⏱️ {specialDish.prepTime || '15-20'} min</span>
                    <span className="meta-item category-tag">{specialDish.category}</span>
                  </div>
                  <button className="order-special-btn" onClick={() => navigate('/menu')}>
                    Order Now 🚀
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Featured Items Section */}
          <div className="menu-items-section">
            <div className="section-header">
              <h2 className="section-title">
                {featuredItems.length > 0 ? '🔥 Popular Menu' : '🍽️ Our Popular Menu'}
              </h2>
              <button className="view-all-btn" onClick={() => navigate('/menu')}>
                View All →
              </button>
            </div>

            <div className="menu-items-grid">
              {featuredItems.map((item, index) => (
                <div key={item.id} className="menu-item-card" onClick={() => navigate('/menu')}>
                  <div className="card-badge">#{index + 1}</div>
                  {item.featured && <div className="featured-badge">⭐ Featured</div>}
                  <div className="menu-item-image-wrapper">
                    <img src={item.image} alt={item.name} className="menu-item-image" />
                    <div className="item-overlay">
                      <span>View Details</span>
                    </div>
                  </div>
                  <div className="menu-item-content">
                    <h4 className="item-name">{item.name}</h4>
                    <p className="item-description">{item.description}</p>
                    <div className="item-footer">
                      <div className="price-info">
                        <span className="price">${item.price}</span>
                        {item.prepTime && <span className="prep-time">⏱️ {item.prepTime}</span>}
                      </div>
                      <button
                        className="quick-add-btn"
                        onClick={e => {
                          e.stopPropagation();
                          navigate('/menu');
                        }}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {featuredItems.length === 0 && (
                <div className="empty-state">
                  <div className="empty-icon">🍴</div>
                  <h3>No menu items yet</h3>
                  <p>Check back soon for delicious options!</p>
                  <button className="view-all-btn" onClick={() => navigate('/menu')}>
                    Explore Menu
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <button className="start-order-btn" onClick={() => navigate('/menu')}>
        <span className="btn-text">Start Order</span>
        <span className="btn-icon">🎯</span>
      </button>
    </div>
  );
};

export default Homepage;
